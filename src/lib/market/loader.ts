import { StockDataset } from '../types/market';
import { validateDataset } from './validation';
import { getSupportedSymbols as universeSymbols, getUniverseEntry } from './universe';
import { buildSyntheticDataset } from './fallback';

/**
 * Backwards-compatible synchronous loader.
 *
 * Live data is now fetched asynchronously through `/api/market` (see
 * `useMarketData` and `getMarketDataset`). This synchronous helper returns the
 * deterministic synthetic dataset and exists so legacy call sites and tests
 * keep working during the migration.
 */
export function loadStockDataset(symbol: string): StockDataset {
  const upper = symbol.toUpperCase();
  const entry = getUniverseEntry(upper);
  if (!entry) {
    throw new Error(`Unsupported or unknown NSE symbol: ${symbol}`);
  }
  return validateDataset(buildSyntheticDataset(upper)) as StockDataset;
}

export function getSupportedSymbols(): string[] {
  return universeSymbols();
}
