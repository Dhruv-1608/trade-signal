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
    super(`Unsupported symbol: ${symbol}`);
    this.name = 'UnknownSymbolError';
  }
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
      volume: typeof volume === 'number' && Number.isFinite(volume) ? Math.max(0, Math.round(volume)) : 0,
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
    previousClose: result.meta?.previousClose,
    regularMarketPrice: result.meta?.regularMarketPrice,
  };
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

/* -------------------------------------------------------------------------- */
/*  Upstream fetch with host fallback                                         */
/* -------------------------------------------------------------------------- */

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

async function fetchYahooSeries(yahooSymbol: string, range: string): Promise<ParsedSeries | null> {
  const path = `/v8/finance/chart/${encodeURIComponent(yahooSymbol)}?range=${range}&interval=1d`;

  for (const host of YAHOO_HOSTS) {
    try {
      const res = await fetchWithTimeout(`${host}${path}`);
      if (!res.ok) continue;
      const json = (await res.json()) as YahooChartResponse;
      if (json?.chart?.error) continue;
      const parsed = parseYahooChart(json);
      if (parsed && parsed.candles.length >= 50) return parsed;
    } catch {
      // Try the next host; the caller falls back to synthetic data.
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
}

/**
 * Returns a validated dataset for the requested symbol.
 *
 * Order of preference:
 *   1. Fresh in-memory cache entry.
 *   2. Yahoo Finance daily candles (5y, validated with Zod).
 *   3. Deterministic synthetic candles so the UI always has something to render.
 */
export async function getMarketDataset(
  symbol: string,
  range: string = DEFAULT_RANGE
): Promise<DatasetResult> {
  const upper = symbol.toUpperCase();
  const entry = getUniverseEntry(upper);
  if (!entry) throw new UnknownSymbolError(upper);

  const key = `${upper}:${range}`;
  const now = Date.now();
  const hit = cache.get(key);
  if (hit && hit.expiresAt > now) {
    return { dataset: hit.dataset, live: hit.dataset.isLive === true, cached: true };
  }

  const series = await fetchYahooSeries(entry.yahoo, range);

  if (series) {
    try {
      const dataset = validateDataset({
        symbol: upper,
        name: entry.name,
        exchange: 'NSE',
        sector: entry.sector,
        dataSource: 'Yahoo Finance (EOD daily candles)',
        downloadDate: new Date().toISOString().slice(0, 10),
        adjustmentMethodology: 'Split and dividend adjusted close provided by upstream',
        isLive: true,
        currency: series.currency,
        previousClose: series.previousClose,
        candles: series.candles,
      }) as StockDataset;

      cache.set(key, { dataset, expiresAt: now + CACHE_TTL_MS });
      return { dataset, live: true, cached: false };
    } catch {
      // Validation failed — fall through to the synthetic fallback.
    }
  }

  const fallback = buildSyntheticDataset(upper);
  cache.set(key, { dataset: fallback, expiresAt: now + FAILURE_TTL_MS });
  return { dataset: fallback, live: false, cached: false };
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
