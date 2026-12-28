'use client';

import { useMemo } from 'react';
import { OHLCV } from '@/lib/types/market';
import { FactorWeights, DEFAULT_WEIGHTS, calculateCompositeScore } from '@/lib/trading/scoring';
import { calculateTrendFactor } from '@/lib/factors/trend';
import { calculateMomentumFactor } from '@/lib/factors/momentum';
import { calculateVolumeFactor } from '@/lib/factors/volume';
import { calculateVolatilityFactor } from '@/lib/factors/volatility';
import { calculateBreakoutFactor } from '@/lib/factors/breakout';

export interface CompositeHistoryPoint {
  date: string;
  score: number;
}

/**
 * Computes the composite score for the last `sessions` bars so the dashboard
 * can show the signal's own momentum. Bounded to keep the calculation cheap.
 */
export function useCompositeHistory(
  candles: OHLCV[],
  weights: FactorWeights = DEFAULT_WEIGHTS,
  sessions = 60
): CompositeHistoryPoint[] {
  return useMemo(() => {
    if (candles.length < 210) return [];
    const start = Math.max(209, candles.length - sessions);
    const out: CompositeHistoryPoint[] = [];

    for (let i = start; i < candles.length; i++) {
      const trend = calculateTrendFactor(candles, i).score;
      const momentum = calculateMomentumFactor(candles, i).score;
      const volume = calculateVolumeFactor(candles, i).score;
      const volatility = calculateVolatilityFactor(candles, i).score;
      const breakout = calculateBreakoutFactor(candles, i).score;

      out.push({
        date: candles[i].date,
        score: calculateCompositeScore(
          { trend, momentum, volume, volatility, breakout },
          weights
        ),
      });
    }
    return out;
  }, [candles, weights, sessions]);
}
