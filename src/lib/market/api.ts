import { OHLCV } from '../types/market';

/**
 * Fetches daily OHLCV data from a free public API endpoint (e.g., Yahoo Finance proxy).
 * Note: Since we need to keep this a single-project Vercel deployment, we'll use a reliable,
 * open CORS-friendly endpoint for demonstration.
 */
export async function fetchLiveStockData(symbol: string): Promise<{ candles: OHLCV[] }> {
  // Yahoo Finance ticker suffix for NSE is .NS (e.g., RELIANCE.NS)
  const ticker = symbol === 'RELIANCE' ? 'RELIANCE.NS' : 
                 symbol === 'TCS' ? 'TCS.NS' : 
                 symbol === 'INFY' ? 'INFY.NS' : 
                 symbol === 'HDFCBANK' ? 'HDFCBANK.NS' : `${symbol}.NS`;

  // Use a reliable free finance proxy/api (e.g., Yahoo Finance API)
  // For production, use a dedicated, reliable market data provider API key.
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${ticker}?range=2y&interval=1d`;

  try {
    const res = await fetch(url);
    const data = await res.json();
    
    if (!data.chart || !data.chart.result || data.chart.result.length === 0) {
      throw new Error('Invalid market data response');
    }

    const result = data.chart.result[0];
    const timestamps = result.timestamp;
    const quotes = result.indicators.quote[0];

    const candles: OHLCV[] = timestamps.map((ts: number, i: number) => ({
      date: new Date(ts * 1000).toISOString().split('T')[0],
      open: quotes.open[i] || 0,
      high: quotes.high[i] || 0,
      low: quotes.low[i] || 0,
      close: quotes.close[i] || 0,
      volume: quotes.volume[i] || 0,
    })).filter((c: OHLCV) => c.close > 0);

    return { candles };
  } catch (error) {
    console.error(`Failed to fetch live data for ${symbol}:`, error);
    throw error;
  }
}
