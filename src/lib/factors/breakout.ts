import { OHLCV } from '../types/market';
import { FactorResult } from './trend';

export function calculateBreakoutFactor(candles: OHLCV[], index: number): FactorResult {
  if (index < 20) {
    return {
      score: 50,
      details: 'Insufficient history for 20-session resistance identification.',
      metrics: { resistance: 0, closingStrength: 0 },
    };
  }

  // Previous 20 sessions high (resistance) excluding current candle
  const pastCandles = candles.slice(index - 20, index);
  const resistance = Math.max(...pastCandles.map(c => c.high));

  const current = candles[index];
  const candleRange = current.high - current.low;
  const closingStrength = candleRange === 0 ? 0.5 : (current.close - current.low) / candleRange;

  const isBreakout = current.close > resistance;
  const breakoutDist = isBreakout ? ((current.close - resistance) / resistance) * 100 : 0;

  let score = 50;
  const conditions = [];

  if (isBreakout) {
    score += 30;
    conditions.push(`Clean breakout above 20-session resistance (${resistance}) (+30)`);
    if (breakoutDist <= 2.5) {
      score += 10;
      conditions.push(`Optimal breakout distance (${breakoutDist.toFixed(2)}%) (+10)`);
    } else {
      score -= 5;
      conditions.push(`Extended breakout distance (${breakoutDist.toFixed(2)}%) (-5)`);
    }
  } else {
    score -= 20;
    conditions.push(`Trading below 20-session resistance (${resistance}) (-20)`);
  }

  // Closing strength scoring
  if (closingStrength >= 0.75) {
    score += 20;
    conditions.push(`Strong candle close near high (${(closingStrength * 100).toFixed(1)}%) (+20)`);
  } else if (closingStrength <= 0.35) {
    score -= 15;
    conditions.push(`Weak candle close near low (${(closingStrength * 100).toFixed(1)}%) (-15)`);
  } else {
    conditions.push(`Moderate candle close (${(closingStrength * 100).toFixed(1)}%) (0)`);
  }

  const clampedScore = Math.max(0, Math.min(100, score));

  return {
    score: clampedScore,
    details: `Breakout quality analysis: ${conditions.join(', ')}.`,
    metrics: {
      resistanceLevel: resistance,
      isBreakout: isBreakout ? 'YES' : 'NO',
      breakoutDistancePct: Math.round(breakoutDist * 100) / 100,
      closingStrength: Math.round(closingStrength * 100) / 100,
    },
  };
}
