import { OHLCV } from '../types/market';
import { calculateSMA } from '../market/indicators';
import { FactorResult } from './trend';

export function calculateVolumeFactor(candles: OHLCV[], index: number): FactorResult {
  if (index < 20) {
    return {
      score: 50,
      details: 'Insufficient history for 20-session average volume calculation.',
      metrics: { rvol: 1.0 },
    };
  }

  const volumes = candles.slice(0, index + 1).map(c => c.volume);
  const avgVolumes = calculateSMA(volumes, 20);
  const currentVol = volumes[volumes.length - 1];
  const avgVol = avgVolumes[avgVolumes.length - 1];
  const rvol = avgVol > 0 ? currentVol / avgVol : 1.0;

  const currentClose = candles[index].close;
  const prevClose = candles[index - 1].close;
  const isUpDay = currentClose > prevClose;

  let score = 50;
  const conditions = [];

  if (rvol >= 1.5 && isUpDay) {
    score += 40;
    conditions.push(`High relative volume (${rvol.toFixed(2)}x) on up day (+40)`);
  } else if (rvol >= 1.2 && isUpDay) {
    score += 25;
    conditions.push(`Above average volume (${rvol.toFixed(2)}x) on up day (+25)`);
  } else if (rvol >= 1.5 && !isUpDay) {
    score -= 30;
    conditions.push(`High relative volume (${rvol.toFixed(2)}x) on down day (-30)`);
  } else if (isUpDay) {
    score += 15;
    conditions.push('Up day with normal volume (+15)');
  } else {
    score -= 10;
    conditions.push('Down day or low volume (-10)');
  }

  const clampedScore = Math.max(0, Math.min(100, score));

  return {
    score: clampedScore,
    details: `Volume confirmation: ${conditions.join(', ')}.`,
    metrics: {
      relativeVolume: Math.round(rvol * 100) / 100,
      currentVolume: currentVol,
      averageVolume: Math.round(avgVol),
      priceDirection: isUpDay ? 'UP' : 'DOWN',
    },
  };
}
