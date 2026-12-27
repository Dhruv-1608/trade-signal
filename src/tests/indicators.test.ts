import { describe, it, expect } from 'vitest';
import { calculateSMA, calculateEMA, calculateRSI } from '../lib/market/indicators';
import { calculateCompositeScore, DEFAULT_WEIGHTS } from '../lib/trading/scoring';

describe('Technical Indicators & Scoring', () => {
  it('calculates SMA correctly', () => {
    const data = [10, 20, 30, 40, 50];
    const sma = calculateSMA(data, 3);
    expect(sma[2]).toBe(20);
    expect(sma[4]).toBe(40);
  });

  it('calculates composite score correctly', () => {
    const scores = { trend: 80, momentum: 70, volume: 60, volatility: 90, breakout: 75 };
    const composite = calculateCompositeScore(scores, DEFAULT_WEIGHTS);
    expect(composite).toBeGreaterThan(0);
    expect(composite).toBeLessThanOrEqual(100);
  });
});
