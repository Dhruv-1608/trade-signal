import { OHLCV } from '../types/market';
import { calculateEMA, calculateSMA } from '../market/indicators';

export interface FactorResult {
  score: number; // 0-100
  details: string;
  metrics: Record<string, number | string>;
}

export function calculateTrendFactor(candles: OHLCV[], index: number): FactorResult {
  if (index < 200) {
    return {
      score: 50,
      details: 'Insufficient history for complete 200 SMA calculation. Neutral score assigned.',
      metrics: { ema20: 0, ema50: 0, sma200: 0 },
    };
  }

  const closes = candles.slice(0, index + 1).map(c => c.close);
  const ema20Arr = calculateEMA(closes, 20);
  const ema50Arr = calculateEMA(closes, 50);
  const sma200Arr = calculateSMA(closes, 200);

  const currentClose = closes[closes.length - 1];
  const ema20 = ema20Arr[ema20Arr.length - 1];
  const ema50 = ema50Arr[ema50Arr.length - 1];
  const sma200 = sma200Arr[sma200Arr.length - 1];

  let score = 50;
  const conditions = [];

  // Price above SMA 200
  if (currentClose > sma200) {
    score += 20;
    conditions.push('Price > SMA 200 (+20)');
  } else {
    score -= 20;
    conditions.push('Price < SMA 200 (-20)');
  }

  // EMA 20 above EMA 50
  if (ema20 > ema50) {
    score += 20;
    conditions.push('EMA 20 > EMA 50 (+20)');
  } else {
    score -= 20;
    conditions.push('EMA 20 < EMA 50 (-20)');
  }

  // Price above EMA 20
  if (currentClose > ema20) {
    score += 10;
    conditions.push('Price > EMA 20 (+10)');
  } else {
    score -= 10;
    conditions.push('Price < EMA 20 (-10)');
  }

  const clampedScore = Math.max(0, Math.min(100, score));

  return {
    score: clampedScore,
    details: `Trend conditions: ${conditions.join(', ')}.`,
    metrics: {
      close: currentClose,
      ema20: Math.round(ema20 * 100) / 100,
      ema50: Math.round(ema50 * 100) / 100,
      sma200: Math.round(sma200 * 100) / 100,
    },
  };
}
