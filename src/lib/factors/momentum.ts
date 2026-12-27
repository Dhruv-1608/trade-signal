import { OHLCV } from '../types/market';
import { calculateRSI, calculateMACD } from '../market/indicators';
import { FactorResult } from './trend';

export function calculateMomentumFactor(candles: OHLCV[], index: number): FactorResult {
  if (index < 35) {
    return {
      score: 50,
      details: 'Insufficient history for RSI and MACD warm-up.',
      metrics: { rsi: 50, macdHist: 0 },
    };
  }

  const closes = candles.slice(0, index + 1).map(c => c.close);
  const rsiArr = calculateRSI(closes, 14);
  const macd = calculateMACD(closes, 12, 26, 9);

  const rsi = rsiArr[rsiArr.length - 1];
  const macdHist = macd.histogram[macd.histogram.length - 1];

  let score = 50;
  const conditions = [];

  // RSI scoring (Bullish between 50 and 70, overbought > 70, oversold < 30)
  if (rsi >= 55 && rsi <= 75) {
    score += 25;
    conditions.push(`RSI (${Math.round(rsi)}) in bullish momentum zone (+25)`);
  } else if (rsi > 75) {
    score += 10;
    conditions.push(`RSI (${Math.round(rsi)}) overbought (+10)`);
  } else if (rsi < 45) {
    score -= 25;
    conditions.push(`RSI (${Math.round(rsi)}) bearish (-25)`);
  } else {
    conditions.push(`RSI (${Math.round(rsi)}) neutral (0)`);
  }

  // MACD Histogram scoring
  if (macdHist > 0) {
    score += 25;
    conditions.push('MACD histogram positive (+25)');
  } else {
    score -= 25;
    conditions.push('MACD histogram negative (-25)');
  }

  const clampedScore = Math.max(0, Math.min(100, score));

  return {
    score: clampedScore,
    details: `Momentum analysis: ${conditions.join(', ')}.`,
    metrics: {
      rsi: Math.round(rsi * 100) / 100,
      macdHistogram: Math.round(macdHist * 100) / 100,
    },
  };
}
