import { OHLCV, StockDataset } from '../types/market';
import { validateDataset } from './validation';
import { getUniverseEntry, UNIVERSE } from './universe';
import { buildSyntheticDataset } from './fallback';

/* -------------------------------------------------------------------------- */
/*  Configuration                                                             */
/* -------------------------------------------------------------------------- */

const YAHOO_HOSTS = [
  'https://query1.finance.yahoo.com',
  'https://query2.finance.yahoo.com',
];

/** Fetch window. 5y gives enough warm-up for SMA 200 and a long backtest. */
const DEFAULT_RANGE = '5y';

/** Cache lifetime for a successful upstream response. */
const CACHE_TTL_MS = 5 * 60 * 1000;

/** Shorter TTL for failures so a transient outage recovers quickly. */
const FAILURE_TTL_MS = 45 * 1000;

const FETCH_TIMEOUT_MS = 8000;

/* -------------------------------------------------------------------------- */
/*  Module-level cache (survives hot reloads in dev via globalThis)           */
/* -------------------------------------------------------------------------- */

interface CacheEntry {
  dataset: StockDataset;
  expiresAt: number;
}

const globalStore = globalThis as unknown as {
  __tradeSignalMarketCache?: Map<string, CacheEntry>;
};
const cache: Map<string, CacheEntry> =
  globalStore.__tradeSignalMarketCache ?? (globalStore.__tradeSignalMarketCache = new Map());

/** Clears the in-memory dataset cache. Primarily used by tests. */
export function clearMarketCache(): void {
  cache.clear();
}

/* -------------------------------------------------------------------------- */
/*  Errors                                                                    */
/* -------------------------------------------------------------------------- */

export class UnknownSymbolError extends Error {
  constructor(symbol: string) {
    super(`Could not resolve symbol: ${symbol}`);
    this.name = 'UnknownSymbolError';
  }
}

/* -------------------------------------------------------------------------- */
/*  Symbol resolution                                                         */
/* -------------------------------------------------------------------------- */

export interface ResolvedSymbol {
  /** Canonical display symbol, e.g. `RELIANCE` (exchange suffix stripped). */
  symbol: string;
  /** Symbol passed to Yahoo, e.g. `RELIANCE.NS`. */
  yahoo: string;
  name: string;
  exchange: string;
  sector?: string;
  isIndex: boolean;
}

const SYMBOL_PATTERN = /^[\^A-Z0-9][A-Z0-9&._-]{0,19}$/;

/** Validates and normalizes user-supplied ticker input. */
export function normalizeSymbolInput(raw: string): string {
  return raw.trim().toUpperCase().replace(/\s+/g, '');
}

export function isValidSymbolFormat(symbol: string): boolean {
  return SYMBOL_PATTERN.test(symbol);
}

/** Strips `.NS` / `.BO` / `^` decoration for display purposes. */
function displaySymbol(yahooSymbol: string): string {
  return yahooSymbol
    .replace(/\.(NS|BO)$/i, '')
    .replace(/^\^/, '')
    .toUpperCase();
}

function exchangeFromYahoo(yahooSymbol: string, exchangeName?: string): string {
  if (/\.NS$/i.test(yahooSymbol) || exchangeName === 'NSI') return 'NSE';
  if (/\.BO$/i.test(yahooSymbol)) return 'BSE';
  if (/^\^/.test(yahooSymbol)) return 'NSE';
  return exchangeName || 'NSE';
}

/**
 * Turns user input into an ordered list of candidate Yahoo symbols.
 *
 * - Known universe symbols map directly.
 * - Dotted/suffixed input (RELIANCE.NS, ^NSEI, INFY.BO) is used as-is.
 * - Bare tickers try NSE first, then BSE, then the raw input.
 */
export function candidateYahooSymbols(input: string): string[] {
  const normalized = normalizeSymbolInput(input);
  if (!normalized) return [];

  const known = getUniverseEntry(displaySymbol(normalized));
  if (known && !normalized.includes('.')) {
    return [known.yahoo];
  }

  if (normalized.startsWith('^')) {
    return [normalized];
  }

  // Explicit exchange suffix: try the requested listing, then fall back to the
  // other Indian exchange and finally the bare ticker.
  if (normalized.includes('.')) {
    const base = normalized.replace(/\.(NS|BO)$/i, '');
    const suffix = normalized.toUpperCase().endsWith('.BO') ? 'BO' : 'NS';
    const other = suffix === 'BO' ? 'NS' : 'BO';
    return [normalized, `${base}.${other}`, base];
  }

  return [`${normalized}.NS`, `${normalized}.BO`, normalized];
}

/* -------------------------------------------------------------------------- */
/*  Yahoo payload parsing                                                     */
/* -------------------------------------------------------------------------- */

interface YahooChartResponse {
  chart?: {
    result?: Array<{
      meta?: {
        symbol?: string;
        currency?: string;
        exchangeName?: string;
        regularMarketPrice?: number;
        previousClose?: number;
        longName?: string;
        shortName?: string;
      };
      timestamp?: number[];
      indicators?: {
        quote?: Array<{
          open?: Array<number | null>;
          high?: Array<number | null>;
          low?: Array<number | null>;
          close?: Array<number | null>;
          volume?: Array<number | null>;
        }>;
        adjclose?: Array<{ adjclose?: Array<number | null> }>;
      };
    }>;
    error?: { code?: string; description?: string } | null;
  };
}

interface ParsedSeries {
  candles: OHLCV[];
  currency: string;
  longName?: string;
  shortName?: string;
  yahooSymbol?: string;
  exchangeName?: string;
  previousClose?: number;
  regularMarketPrice?: number;
}

/**
 * Converts a raw Yahoo chart response into clean OHLCV candles.
 *
 * Yahoo occasionally returns `null` entries (halts, partial sessions) and
 * mismatched array lengths. We align by timestamp index and drop any row whose
 * OHLC values are not finite positive numbers.
 */
export function parseYahooChart(payload: YahooChartResponse): ParsedSeries | null {
  const result = payload?.chart?.result?.[0];
  if (!result || !Array.isArray(result.timestamp)) return null;

  const quote = result.indicators?.quote?.[0];
  if (!quote) return null;

  const adjClose = result.indicators?.adjclose?.[0]?.adjclose;
  const candles: OHLCV[] = [];
  let previousDate = '';

  for (let i = 0; i < result.timestamp.length; i++) {
    const ts = result.timestamp[i];
    const open = quote.open?.[i];
    const high = quote.high?.[i];
    const low = quote.low?.[i];
    const close = quote.close?.[i];
    const volume = quote.volume?.[i];

    if (typeof ts !== 'number') continue;
    if (
      typeof open !== 'number' ||
      typeof high !== 'number' ||
      typeof low !== 'number' ||
      typeof close !== 'number'
    ) {
      continue;
    }
    if (![open, high, low, close].every((v) => Number.isFinite(v) && v > 0)) continue;

    const date = new Date(ts * 1000).toISOString().slice(0, 10);
    if (date === previousDate) continue; // de-duplicate same-day rows
    previousDate = date;

    const candle: OHLCV = {
      date,
      open: round2(open),
      high: round2(Math.max(high, open, close)),
      low: round2(Math.min(low, open, close)),
      close: round2(close),
      volume:
        typeof volume === 'number' && Number.isFinite(volume) ? Math.max(0, Math.round(volume)) : 0,
    };

    const adj = adjClose?.[i];
    if (typeof adj === 'number' && Number.isFinite(adj) && adj > 0) {
      candle.adjustedClose = round2(adj);
    }

    candles.push(candle);
  }

  if (candles.length === 0) return null;

  // Chronological order is required by the factor and backtest engines.
  candles.sort((a, b) => a.date.localeCompare(b.date));

  return {
    candles,
    currency: result.meta?.currency ?? 'INR',
    longName: result.meta?.longName ?? result.meta?.shortName,
    shortName: result.meta?.shortName,
    yahooSymbol: result.meta?.symbol,
    exchangeName: result.meta?.exchangeName,
    previousClose: result.meta?.previousClose,
    regularMarketPrice: result.meta?.regularMarketPrice,
  };
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

/* -------------------------------------------------------------------------- */
/*  Upstream fetch: host fallback + retry with exponential backoff            */
/* -------------------------------------------------------------------------- */

/** Attempts per host. A single attempt is too brittle for a rate-limited API. */
const ATTEMPTS_PER_HOST = 2;
const BASE_BACKOFF_MS = 350;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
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

/** 429 and 5xx responses are worth retrying; 4xx (except 429) are not. */
function isRetryableStatus(status: number): boolean {
  return status === 429 || status >= 500;
}

async function fetchYahooSeries(yahooSymbol: string, range: string): Promise<ParsedSeries | null> {
  const path = `/v8/finance/chart/${encodeURIComponent(yahooSymbol)}?range=${range}&interval=1d`;

  for (const host of YAHOO_HOSTS) {
    for (let attempt = 0; attempt < ATTEMPTS_PER_HOST; attempt++) {
      try {
        const res = await fetchWithTimeout(`${host}${path}`);

        if (!res.ok) {
          if (isRetryableStatus(res.status) && attempt < ATTEMPTS_PER_HOST - 1) {
            await sleep(BASE_BACKOFF_MS * 2 ** attempt);
            continue;
          }
          break; // move to the next host
        }

        const json = (await res.json()) as YahooChartResponse;
        if (json?.chart?.error) break;

        const parsed = parseYahooChart(json);
        if (parsed && parsed.candles.length >= 50) return parsed;
        break;
      } catch {
        if (attempt < ATTEMPTS_PER_HOST - 1) {
          await sleep(BASE_BACKOFF_MS * 2 ** attempt);
        }
      }
    }
  }

  return null;
}

export { buildSyntheticDataset };

/* -------------------------------------------------------------------------- */
/*  Public API                                                                */
/* -------------------------------------------------------------------------- */

export interface DatasetResult {
  dataset: StockDataset;
  /** True when the candle series came from a live upstream source. */
  live: boolean;
  cached: boolean;
  /** True when we served a previously-cached copy because upstream failed. */
  stale?: boolean;
  /** Resolved exchange metadata (for dynamically searched symbols). */
  resolved: ResolvedSymbol;
}

/**
 * Resolves any supported NSE/BSE ticker and returns a validated dataset.
 *
 * Resolution order:
 *   1. Fresh in-memory cache entry.
 *   2. Known universe mapping.
 *   3. Yahoo candidate probing (`SYMBOL.NS`, `SYMBOL.BO`, raw).
 *   4. Deterministic synthetic fallback so the UI always has something to render.
 */
export async function resolveMarketDataset(
  rawInput: string,
  range: string = DEFAULT_RANGE
): Promise<DatasetResult> {
  const normalized = normalizeSymbolInput(rawInput);
  if (!normalized || !isValidSymbolFormat(normalized)) {
    throw new UnknownSymbolError(rawInput);
  }

  const known = getUniverseEntry(displaySymbol(normalized));
  const candidates = known && !normalized.includes('.') ? [known.yahoo] : candidateYahooSymbols(normalized);

  const cacheKey = `${normalized}:${range}`;
  const now = Date.now();
  const hit = cache.get(cacheKey);
  if (hit && hit.expiresAt > now) {
    return {
      dataset: hit.dataset,
      live: hit.dataset.isLive === true,
      cached: true,
      resolved: datasetToResolved(hit.dataset),
    };
  }

  for (const candidate of candidates) {
    const series = await fetchYahooSeries(candidate, range);
    if (!series) continue;

    const yahooSymbol = series.yahooSymbol || candidate;
    const symbol = displaySymbol(yahooSymbol);
    const exchange = exchangeFromYahoo(yahooSymbol, series.exchangeName);

    try {
      const dataset = validateDataset({
        symbol,
        name: known?.name ?? series.longName ?? series.shortName ?? symbol,
        exchange,
        sector: known?.sector,
        dataSource: 'Yahoo Finance (EOD daily candles)',
        downloadDate: new Date().toISOString().slice(0, 10),
        adjustmentMethodology: 'Split and dividend adjusted close provided by upstream',
        isLive: true,
        currency: series.currency,
        previousClose: series.previousClose,
        candles: series.candles,
      }) as StockDataset;

      cache.set(cacheKey, { dataset, expiresAt: now + CACHE_TTL_MS });
      return {
        dataset,
        live: true,
        cached: false,
        resolved: datasetToResolved(dataset),
      };
    } catch {
      // Validation failed for this candidate; try the next one.
    }
  }

  // Upstream failed for every candidate.
  //
  // 1. If we previously fetched this symbol successfully, serve that copy
  //    (stale-while-error) and extend its TTL briefly — far better UX than a
  //    synthetic series, and still real market data.
  if (hit && hit.dataset.isLive) {
    cache.set(cacheKey, { dataset: hit.dataset, expiresAt: now + FAILURE_TTL_MS });
    return {
      dataset: hit.dataset,
      live: true,
      cached: true,
      stale: true,
      resolved: datasetToResolved(hit.dataset),
    };
  }

  // 2. For a symbol in the curated universe, serve a clearly-labelled
  //    deterministic series so the UI can render offline.
  if (!known) {
    throw new UnknownSymbolError(normalized);
  }

  const fallback = buildSyntheticDataset(displaySymbol(normalized));
  cache.set(cacheKey, { dataset: fallback, expiresAt: now + FAILURE_TTL_MS });
  return {
    dataset: fallback,
    live: false,
    cached: false,
    resolved: datasetToResolved(fallback),
  };
}

function datasetToResolved(dataset: StockDataset): ResolvedSymbol {
  const known = getUniverseEntry(dataset.symbol);
  return {
    symbol: dataset.symbol,
    yahoo: known?.yahoo ?? dataset.symbol,
    name: dataset.name,
    exchange: dataset.exchange,
    sector: dataset.sector,
    isIndex: dataset.sector === 'Index',
  };
}

/** Backwards-compatible wrapper used by the scan route and older call sites. */
export async function getMarketDataset(
  symbol: string,
  range: string = DEFAULT_RANGE
): Promise<DatasetResult> {
  return resolveMarketDataset(symbol, range);
}

/** Lightweight listing of the universe with metadata, for client pickers. */
export function listUniverse() {
  return UNIVERSE.map((u) => ({
    symbol: u.symbol,
    name: u.name,
    sector: u.sector,
    isIndex: u.sector === 'Index',
  }));
}
