import { OHLCV } from '../types/market';
import { calculateATR } from '../market/indicators';
import { FactorResult } from './trend';

export function calculateVolatilityFactor(candles: OHLCV[], index: number): FactorResult {
  if (index < 14) {
    return {
      score: 50,
      details: 'Insufficient history for ATR calculation.',
      metrics: { atr: 0, atrPct: 0 },
    };
  }

  const atrs = calculateATR(candles.slice(0, index + 1), 14);
  const atr = atrs[atrs.length - 1];
  const close = candles[index].close;
  const atrPct = (atr / close) * 100;

  let score = 50;
  const conditions = [];

  // Moderate volatility (ATR% between 1.5% and 4%) is ideal for trend following breakout trading.
  // Extremely low volatility (< 1%) lacks momentum. Extremely high volatility (> 6%) indicates high risk.
  if (atrPct >= 1.5 && atrPct <= 3.5) {
    score += 30;
    conditions.push(`Optimal volatility ATR% (${atrPct.toFixed(2)}%) (+30)`);
  } else if (atrPct > 3.5 && atrPct <= 6.0) {
    score += 10;
    conditions.push(`Elevated volatility ATR% (${atrPct.toFixed(2)}%) (+10)`);
  } else if (atrPct > 6.0) {
    score -= 30;
    conditions.push(`Excessive volatility ATR% (${atrPct.toFixed(2)}%) (-30)`);
  } else {
    score -= 15;
    conditions.push(`Low volatility ATR% (${atrPct.toFixed(2)}%) (-15)`);
  }

  const clampedScore = Math.max(0, Math.min(100, score));

  return {
    score: clampedScore,
    details: `Volatility & risk assessment: ${conditions.join(', ')}.`,
    metrics: {
      atr: Math.round(atr * 100) / 100,
      atrPercentage: Math.round(atrPct * 100) / 100,
    },
  };
}
