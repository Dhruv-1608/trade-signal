import { StockDataset } from '../types/market';
import { getUniverseEntry } from './universe';
import { generateSyntheticCandles } from './synthetic';

const FALLBACK_BASE_PRICES: Record<string, number> = {
  RELIANCE: 2900,
  TCS: 4100,
  INFY: 1500,
  HDFCBANK: 1650,
  ICICIBANK: 1100,
  SBIN: 780,
  BHARTIARTL: 1500,
  ITC: 430,
  LT: 3500,
  AXISBANK: 1100,
  MARUTI: 12500,
  TITAN: 3300,
  ASIANPAINT: 2900,
  SUNPHARMA: 1700,
  BAJFINANCE: 1050,
  NIFTY50: 22000,
};

/**
 * Deterministic synthetic dataset used as an offline fallback so charts always
 * render. Clearly labelled as simulated — never presented as real market data.
 */
export function buildSyntheticDataset(symbol: string): StockDataset {
  const entry = getUniverseEntry(symbol);
  const upper = symbol.toUpperCase();
  const basePrice = FALLBACK_BASE_PRICES[upper] ?? 1000;

  return {
    symbol: upper,
    name: entry?.name ?? upper,
    exchange: 'NSE',
    sector: entry?.sector,
    dataSource: 'Simulated dataset (deterministic seeded generator)',
    downloadDate: new Date().toISOString().slice(0, 10),
    adjustmentMethodology: 'Not applicable — synthetic series',
    isLive: false,
    currency: 'INR',
    candles: generateSyntheticCandles(upper, { basePrice, sessions: 900 }),
  };
}
