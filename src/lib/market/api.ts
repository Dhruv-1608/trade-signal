import { OHLCV } from '../types/market';

/**
 * Fetches daily OHLCV data from a reliable source.
 */
export async function fetchLiveStockData(symbol: string): Promise<{ candles: OHLCV[] }> {
  // Use a more robust Yahoo Finance public API endpoint
  const ticker = symbol === 'RELIANCE' ? 'RELIANCE.NS' : 
                 symbol === 'TCS' ? 'TCS.NS' : 
                 symbol === 'INFY' ? 'INFY.NS' : 
                 symbol === 'HDFCBANK' ? 'HDFCBANK.NS' : `${symbol}.NS`;

  // Proxy through a reliable, CORS-friendly free endpoint or standard Yahoo Finance API
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${ticker}?range=2y&interval=1d`;

  try {
    // Adding headers to mimic a browser request to avoid 403 Forbidden
    const res = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
      }
    });
    
    if (!res.ok) {
        throw new Error(`Market data API responded with status ${res.status}`);
    }

    const data = await res.json();
    
    if (!data.chart || !data.chart.result || data.chart.result.length === 0) {
      throw new Error('Invalid market data response format');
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
