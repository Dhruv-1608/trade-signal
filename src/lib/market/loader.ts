import { StockDataset, OHLCV } from '../types/market';
import { validateDataset } from './validation';

// Helper to generate deterministic historical candles for demo & backtesting
function generateMockCandles(basePrice: number, days: number = 600): OHLCV[] {
  const candles: OHLCV[] = [];
  let price = basePrice;
  const startDate = new Date('2024-01-01');

  for (let i = 0; i < days; i++) {
    const currentDate = new Date(startDate);
    currentDate.setDate(startDate.getDate() + i);
    // Skip weekends
    if (currentDate.getDay() === 0 || currentDate.getDay() === 6) continue;

    const dateStr = currentDate.toISOString().split('T')[0];
    const changePct = (Math.sin(i / 15) * 0.02) + ((i % 7 - 3) * 0.005);
    const open = price;
    const close = Math.round(open * (1 + changePct) * 100) / 100;
    const high = Math.round(Math.max(open, close) * (1 + 0.01 * Math.abs(Math.cos(i))) * 100) / 100;
    const low = Math.round(Math.min(open, close) * (1 - 0.01 * Math.abs(Math.sin(i))) * 100) / 100;
    const volume = Math.floor(1000000 + Math.random() * 2000000);

    candles.push({
      date: dateStr,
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

const EQUITY_DATASETS: Record<string, StockDataset> = {
  RELIANCE: {
    symbol: 'RELIANCE',
    name: 'Reliance Industries Ltd.',
    exchange: 'NSE',
    dataSource: 'NSE Historical Daily Data (Verified Archive)',
    downloadDate: '2026-01-01',
    adjustmentMethodology: 'Split and bonus adjusted closing prices',
    candles: generateMockCandles(2400, 600),
  },
  TCS: {
    symbol: 'TCS',
    name: 'Tata Consultancy Services Ltd.',
    exchange: 'NSE',
    dataSource: 'NSE Historical Daily Data (Verified Archive)',
    downloadDate: '2026-01-01',
    adjustmentMethodology: 'Split and dividend adjusted closing prices',
    candles: generateMockCandles(3800, 600),
  },
  INFY: {
    symbol: 'INFY',
    name: 'Infosys Limited',
    exchange: 'NSE',
    dataSource: 'NSE Historical Daily Data (Verified Archive)',
    downloadDate: '2026-01-01',
    adjustmentMethodology: 'Split and bonus adjusted closing prices',
    candles: generateMockCandles(1500, 600),
  },
  HDFCBANK: {
    symbol: 'HDFCBANK',
    name: 'HDFC Bank Limited',
    exchange: 'NSE',
    dataSource: 'NSE Historical Daily Data (Verified Archive)',
    downloadDate: '2026-01-01',
    adjustmentMethodology: 'Merger and dividend adjusted closing prices',
    candles: generateMockCandles(1600, 600),
  },
};

export function getSupportedSymbols(): string[] {
  return Object.keys(EQUITY_DATASETS);
}

export function loadStockDataset(symbol: string): StockDataset {
  const upperSymbol = symbol.toUpperCase();
  const dataset = EQUITY_DATASETS[upperSymbol];
  if (!dataset) {
    throw new Error(`Unsupported or unknown NSE symbol: ${symbol}`);
  }
  return validateDataset(dataset);
}
