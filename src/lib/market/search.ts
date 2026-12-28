import { UNIVERSE } from './universe';

export interface SearchResult {
  symbol: string;
  yahoo: string;
  name: string;
  exchange: string;
  sector?: string;
  quoteType: string;
  isIndex: boolean;
  /** Where the result came from, useful for debugging and ranking. */
  source: 'universe' | 'yahoo';
}

interface YahooSearchQuote {
  symbol?: string;
  shortname?: string;
  longname?: string;
  exchange?: string;
  exchDisp?: string;
  quoteType?: string;
  typeDisp?: string;
  sector?: string;
  sectorDisp?: string;
}

interface YahooSearchResponse {
  quotes?: YahooSearchQuote[];
}

const YAHOO_HOSTS = ['https://query1.finance.yahoo.com', 'https://query2.finance.yahoo.com'];
const FETCH_TIMEOUT_MS = 6000;

const searchCache = new Map<string, { results: SearchResult[]; expiresAt: number }>();
const SEARCH_TTL_MS = 60 * 1000;

function displaySymbol(yahooSymbol: string): string {
  return yahooSymbol.replace(/\.(NS|BO)$/i, '').replace(/^\^/, '').toUpperCase();
}

function exchangeOf(yahooSymbol: string, exchDisp?: string): string {
  if (/\.NS$/i.test(yahooSymbol) || exchDisp === 'NSE') return 'NSE';
  if (/\.BO$/i.test(yahooSymbol)) return 'BSE';
  if (/^\^/.test(yahooSymbol)) return 'NSE';
  return exchDisp || 'NSE';
}

/** Maps the curated universe into search results so offline search still works. */
export function searchUniverse(query: string): SearchResult[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];

  return UNIVERSE.filter(
    (u) =>
      u.symbol.toLowerCase().includes(q) ||
      u.name.toLowerCase().includes(q) ||
      u.sector.toLowerCase().includes(q)
  ).map((u) => ({
    symbol: u.symbol,
    yahoo: u.yahoo,
    name: u.name,
    exchange: u.exchange,
    sector: u.sector,
    quoteType: u.sector === 'Index' ? 'INDEX' : 'EQUITY',
    isIndex: u.sector === 'Index',
    source: 'universe' as const,
  }));
}

function mapYahooQuote(quote: YahooSearchQuote): SearchResult | null {
  const yahoo = quote.symbol;
  if (!yahoo) return null;

  const quoteType = (quote.quoteType ?? 'EQUITY').toUpperCase();
  const isIndex = quoteType === 'INDEX';
  const exchange = exchangeOf(yahoo, quote.exchDisp);

  // Only keep NSE / BSE listings and indices so results stay relevant to the app.
  const isIndianListing = /\.(NS|BO)$/i.test(yahoo) || yahoo.startsWith('^');
  if (!isIndianListing) return null;

  return {
    symbol: displaySymbol(yahoo),
    yahoo,
    name: quote.longname || quote.shortname || displaySymbol(yahoo),
    exchange,
    sector: quote.sectorDisp || quote.sector,
    quoteType,
    isIndex,
    source: 'yahoo' as const,
  };
}

async function fetchWithTimeout(url: string): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    return await fetch(url, {
      cache: 'no-store',
      signal: controller.signal,
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0 Safari/537.36',
        Accept: 'application/json',
      },
    });
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Searches Yahoo Finance for Indian equities and indices, falling back to the
 * curated universe if upstream is unavailable.
 */
export async function searchSymbols(query: string, limit: number = 8): Promise<SearchResult[]> {
  const q = query.trim();
  if (!q) return [];

  const cacheKey = `${q.toLowerCase()}:${limit}`;
  const now = Date.now();
  const hit = searchCache.get(cacheKey);
  if (hit && hit.expiresAt > now) return hit.results;

  const local = searchUniverse(q);
  const seen = new Set(local.map((r) => r.symbol));
  let remote: SearchResult[] = [];

  const path = `/v1/finance/search?q=${encodeURIComponent(q)}&quotesCount=${Math.min(20, limit * 2)}&newsCount=0`;

  for (const host of YAHOO_HOSTS) {
    try {
      const res = await fetchWithTimeout(`${host}${path}`);
      if (!res.ok) continue;
      const json = (await res.json()) as YahooSearchResponse;
      if (!Array.isArray(json.quotes)) continue;

      remote = json.quotes
        .map(mapYahooQuote)
        .filter((r): r is SearchResult => r !== null);

      if (remote.length > 0) break;
    } catch {
      // Try the next host or fall back to the local universe.
    }
  }

  // Merge local-first, then remote results de-duplicated by display symbol.
  const combined: SearchResult[] = [...local];
  for (const r of remote) {
    if (!seen.has(r.symbol)) {
      seen.add(r.symbol);
      combined.push(r);
    }
  }

  const results = combined.slice(0, limit);
  searchCache.set(cacheKey, { results, expiresAt: now + SEARCH_TTL_MS });
  return results;
}

/** Clears the search cache. Primarily used by tests. */
export function clearSearchCache(): void {
  searchCache.clear();
}
