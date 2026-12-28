import { OHLCV } from '../types/market';

/* -------------------------------------------------------------------------- */
/*  Deterministic PRNG (mulberry32)                                           */
/* -------------------------------------------------------------------------- */

/**
 * Small, fast, deterministic PRNG. Given the same seed it always produces the
 * same sequence, which keeps the fallback dataset reproducible across server
 * and client renders (unlike Math.random()).
 */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Stable string hash (FNV-1a 32-bit) for seeding from a symbol name. */
export function hashString(input: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export interface SyntheticConfig {
  basePrice: number;
  /** Number of trading sessions to generate (weekends skipped). */
  sessions?: number;
  /** ISO date of the first session. */
  startDate?: string;
  /** Seed override; defaults to hashing the symbol. */
  seed?: number;
}

/**
 * Generates a reproducible OHLCV series for offline/demo use.
 *
 * Designed to be realistic enough that every factor has something meaningful to
 * chew on: a slow trend cycle, a weekly noise component, occasional volatility
 * clusters and volume that reacts to large candles.
 */
export function generateSyntheticCandles(
  symbol: string,
  { basePrice, sessions = 900, startDate = '2021-01-01', seed }: SyntheticConfig
): OHLCV[] {
  const rand = mulberry32(seed ?? hashString(symbol));
  const candles: OHLCV[] = [];

  let price = basePrice;
  const start = new Date(`${startDate}T00:00:00Z`);
  let cursor = 0;

  // Slow regimes so the trend factor sees both bullish and bearish phases.
  const regimeLength = 120;
  let regimeDrift = 0.0006;
  const volatilityBase = 0.012;

  while (candles.length < sessions) {
    const date = new Date(start);
    date.setUTCDate(start.getUTCDate() + cursor);
    cursor += 1;

    const dow = date.getUTCDay();
    if (dow === 0 || dow === 6) continue;

    if (candles.length % regimeLength === 0) {
      // New regime: alternate between mild uptrend, chop and correction.
      const r = rand();
      regimeDrift = r < 0.5 ? 0.0009 : r < 0.75 ? 0.0001 : -0.0008;
    }

    const noise = (rand() - 0.5) * 2 * volatilityBase;
    const weekly = Math.sin(candles.length / 5) * 0.002;
    const change = regimeDrift + noise + weekly;

    const open = round2(price * (1 + (rand() - 0.5) * 0.004));
    const close = round2(Math.max(1, open * (1 + change)));

    const bodyHigh = Math.max(open, close);
    const bodyLow = Math.min(open, close);
    const upperWick = bodyHigh * (0.002 + rand() * 0.009);
    const lowerWick = bodyLow * (0.002 + rand() * 0.009);

    const high = round2(bodyHigh + upperWick);
    const low = round2(Math.max(0.01, bodyLow - lowerWick));

    const moveMagnitude = Math.abs(close - open) / open;
    const volumeBase = 1_200_000 + Math.floor(rand() * 900_000);
    const volume = Math.floor(volumeBase * (1 + moveMagnitude * 18) + rand() * 250_000);

    candles.push({
      date: date.toISOString().slice(0, 10),
      open,
      high,
      low,
      close,
      volume,
    });

    price = close;
  }

  return candles;
}
