import { describe, it, expect } from 'vitest';
import { generateSyntheticCandles, mulberry32, hashString } from '../lib/market/synthetic';
import { parseYahooChart } from '../lib/market/yahoo';
import { getUniverse, getUniverseEntry, isSupportedSymbol } from '../lib/market/universe';
import { validateDataset } from '../lib/market/validation';
import { buildSyntheticDataset } from '../lib/market/fallback';

describe('Deterministic synthetic candles', () => {
  it('produces identical series for the same symbol', () => {
    const a = generateSyntheticCandles('RELIANCE', { basePrice: 2400, sessions: 120 });
    const b = generateSyntheticCandles('RELIANCE', { basePrice: 2400, sessions: 120 });
    expect(a).toEqual(b);
  });

  it('produces different series for different symbols', () => {
    const a = generateSyntheticCandles('RELIANCE', { basePrice: 2400, sessions: 120 });
    const b = generateSyntheticCandles('TCS', { basePrice: 2400, sessions: 120 });
    expect(a.map((c) => c.close)).not.toEqual(b.map((c) => c.close));
  });

  it('skips weekends and keeps candles internally consistent', () => {
    const candles = generateSyntheticCandles('INFY', { basePrice: 1500, sessions: 60 });
    for (const c of candles) {
      const day = new Date(`${c.date}T00:00:00Z`).getUTCDay();
      expect(day).not.toBe(0);
      expect(day).not.toBe(6);
      expect(c.high).toBeGreaterThanOrEqual(Math.max(c.open, c.close));
      expect(c.low).toBeLessThanOrEqual(Math.min(c.open, c.close));
      expect(c.volume).toBeGreaterThan(0);
    }
  });

  it('mulberry32 is deterministic', () => {
    const a = mulberry32(42);
    const b = mulberry32(42);
    const seqA = Array.from({ length: 10 }, () => a());
    const seqB = Array.from({ length: 10 }, () => b());
    expect(seqA).toEqual(seqB);
  });

  it('hashString is stable', () => {
    expect(hashString('RELIANCE')).toBe(hashString('RELIANCE'));
    expect(hashString('RELIANCE')).not.toBe(hashString('TCS'));
  });
});

describe('Yahoo chart parsing', () => {
  const basePayload = {
    chart: {
      result: [
        {
          meta: {
            symbol: 'RELIANCE.NS',
            currency: 'INR',
            exchangeName: 'NSI',
            regularMarketPrice: 2500,
            previousClose: 2480,
          },
          timestamp: [1704067200, 1704153600],
          indicators: {
            quote: [
              {
                open: [100, 102],
                high: [105, 106],
                low: [98, 100],
                close: [103, 104],
                volume: [1000000, 1200000],
              },
            ],
            adjclose: [{ adjclose: [102, 103.5] }],
          },
        },
      ],
      error: null,
    },
  };

  it('parses valid candles', () => {
    const parsed = parseYahooChart(basePayload);
    expect(parsed).not.toBeNull();
    expect(parsed!.candles).toHaveLength(2);
    expect(parsed!.currency).toBe('INR');
    expect(parsed!.candles[0].date).toBe('2024-01-01');
    expect(parsed!.candles[0].close).toBe(103);
    expect(parsed!.candles[0].adjustedClose).toBe(102);
  });

  it('drops rows with null prices', () => {
    const payload = {
      chart: {
        result: [
          {
            ...basePayload.chart.result[0],
            indicators: {
              quote: [
                {
                  open: [100, null],
                  high: [105, null],
                  low: [98, null],
                  close: [103, null],
                  volume: [1000000, 0],
                },
              ],
              adjclose: [{ adjclose: [102, null] }],
            },
          },
        ],
      },
    };
    const parsed = parseYahooChart(payload);
    expect(parsed!.candles).toHaveLength(1);
  });

  it('returns null for an empty or malformed payload', () => {
    expect(parseYahooChart({})).toBeNull();
    expect(parseYahooChart({ chart: { result: [] } })).toBeNull();
  });

  it('sorts candles chronologically', () => {
    const payload = {
      chart: {
        result: [
          {
            ...basePayload.chart.result[0],
            timestamp: [1704153600, 1704067200],
            indicators: {
              quote: [
                {
                  open: [102, 100],
                  high: [106, 105],
                  low: [100, 98],
                  close: [104, 103],
                  volume: [1200000, 1000000],
                },
              ],
            },
          },
        ],
      },
    };
    const parsed = parseYahooChart(payload);
    expect(parsed!.candles[0].date).toBe('2024-01-01');
    expect(parsed!.candles[1].date).toBe('2024-01-02');
  });
});

describe('Universe & validation', () => {
  it('includes the core symbols', () => {
    const symbols = getUniverse().map((u) => u.symbol);
    expect(symbols).toContain('RELIANCE');
    expect(symbols).toContain('TCS');
    expect(symbols).toContain('INFY');
    expect(symbols).toContain('HDFCBANK');
    expect(symbols).toContain('NIFTY50');
  });

  it('marks NIFTY50 as an index', () => {
    expect(getUniverseEntry('NIFTY50')?.sector).toBe('Index');
  });

  it('knows supported symbols', () => {
    expect(isSupportedSymbol('reliance')).toBe(true);
    expect(isSupportedSymbol('DOESNOTEXIST')).toBe(false);
  });

  it('builds a valid dataset for every universe symbol', () => {
    for (const entry of getUniverse()) {
      const dataset = buildSyntheticDataset(entry.symbol);
      expect(() => validateDataset(dataset)).not.toThrow();
    }
  });

  it('rejects candles where high < low', () => {
    const dataset = buildSyntheticDataset('RELIANCE');
    const bad = {
      ...dataset,
      candles: dataset.candles.map((c, i) =>
        i === 0 ? { ...c, high: 1, low: 999999 } : c
      ),
    };
    expect(() => validateDataset(bad)).toThrow();
  });
});
