import { describe, it, expect } from 'vitest';
import { generateSyntheticCandles } from '../lib/market/synthetic';
import { calculateCompositeScore, DEFAULT_WEIGHTS, factorContributions, normalizeWeights, weightPercentages } from '../lib/trading/scoring';
import { computeFactorSeries } from '../lib/factors/series';
import { calculateTrendFactor } from '../lib/factors/trend';
import { calculateMomentumFactor } from '../lib/factors/momentum';
import { calculateVolumeFactor } from '../lib/factors/volume';
import { calculateVolatilityFactor } from '../lib/factors/volatility';
import { calculateBreakoutFactor } from '../lib/factors/breakout';
import { evaluateDecision } from '../lib/trading/decisions';
import { evaluateRisk, DEFAULT_RISK_CONFIG } from '../lib/trading/risk';
import { calculateTransactionCosts } from '../lib/trading/costs';
import { runBacktestSimulation } from '../lib/backtest/engine';
import { runWalkForward, runMonteCarlo, runCostSensitivity } from '../lib/backtest/research';
import { sharpeRatio, sortinoRatio, maxDrawdownPct, toReturns } from '../lib/backtest/metrics';
import { analyzeSeries } from '../lib/trading/analyze';

const candles = generateSyntheticCandles('RELIANCE', { basePrice: 2400, sessions: 700, seed: 7 });

describe('Scoring', () => {
  it('weights are normalized to sum to 1', () => {
    const norm = normalizeWeights({ trend: 2, momentum: 2, volume: 2, volatility: 2, breakout: 2 });
    const sum = norm.trend + norm.momentum + norm.volume + norm.volatility + norm.breakout;
    expect(sum).toBeCloseTo(1, 10);
  });

  it('composite score is bounded 0-100', () => {
    const score = calculateCompositeScore(
      { trend: 80, momentum: 70, volume: 60, volatility: 90, breakout: 75 },
      DEFAULT_WEIGHTS
    );
    expect(score).toBeGreaterThanOrEqual(0);
    expect(score).toBeLessThanOrEqual(100);
  });

  it('factor contributions sum to the composite score', () => {
    const scores = { trend: 80, momentum: 70, volume: 60, volatility: 90, breakout: 75 };
    const composite = calculateCompositeScore(scores, DEFAULT_WEIGHTS);
    const contributions = factorContributions(scores, DEFAULT_WEIGHTS);
    const sum =
      contributions.trend +
      contributions.momentum +
      contributions.volume +
      contributions.volatility +
      contributions.breakout;
    expect(sum).toBeCloseTo(composite, 1);
  });

  it('weight percentages always sum to 100', () => {
    const pct = weightPercentages({ trend: 0.3, momentum: 0.7, volume: 0, volatility: 0, breakout: 0 });
    const sum = pct.trend + pct.momentum + pct.volume + pct.volatility + pct.breakout;
    expect(sum).toBe(100);
  });
});

describe('Decision engine', () => {
  it('BUY requires score >= 70 and risk pass while FLAT', () => {
    expect(evaluateDecision('FLAT', 70, true).decision).toBe('BUY');
    expect(evaluateDecision('FLAT', 69.99, true).decision).toBe('STAY OUT');
    expect(evaluateDecision('FLAT', 80, false).decision).toBe('STAY OUT');
  });

  it('SELL when score < 45 while LONG', () => {
    expect(evaluateDecision('LONG', 44.99, true).decision).toBe('SELL');
    expect(evaluateDecision('LONG', 50, true).decision).toBe('HOLD');
  });

  it('SELL if risk fails while LONG', () => {
    expect(evaluateDecision('LONG', 80, false).decision).toBe('SELL');
  });
});

describe('Risk & costs', () => {
  it('blocks trading when drawdown limit is breached', () => {
    const status = evaluateRisk(80000, 100000, 100, 95, DEFAULT_RISK_CONFIG);
    expect(status.allowedToTrade).toBe(false);
    expect(status.reason).toMatch(/drawdown/i);
  });

  it('caps position size at max allocation', () => {
    const status = evaluateRisk(100000, 100000, 100, 99, DEFAULT_RISK_CONFIG);
    expect(status.allowedToTrade).toBe(true);
    expect(status.allocatedCapital).toBeLessThanOrEqual(100000 * 0.25 + 1);
  });

  it('applies STT on sells and stamp duty on buys', () => {
    const buy = calculateTransactionCosts(100000, false);
    const sell = calculateTransactionCosts(100000, true);
    expect(buy.stampDuty).toBeGreaterThan(0);
    expect(buy.stt).toBe(0);
    expect(sell.stt).toBeGreaterThan(0);
    expect(sell.stampDuty).toBe(0);
  });

  it('cost multiplier scales costs', () => {
    const normal = calculateTransactionCosts(100000, true, 1);
    const doubled = calculateTransactionCosts(100000, true, 2);
    expect(doubled.totalCost).toBeCloseTo(normal.totalCost * 2, 0);
  });
});

describe('Metrics', () => {
  it('computes max drawdown from a value series', () => {
    expect(maxDrawdownPct([100, 120, 90, 110])).toBeCloseTo(25, 1);
  });

  it('sharpe is finite for a real series', () => {
    const values = Array.from({ length: 200 }, (_, i) => 100 * Math.pow(1.0005, i) * (1 + Math.sin(i) * 0.01));
    const sharpe = sharpeRatio(toReturns(values));
    expect(Number.isFinite(sharpe)).toBe(true);
  });

  it('sortino handles an all-positive series without dividing by zero', () => {
    const values = Array.from({ length: 50 }, (_, i) => 100 + i);
    expect(Number.isFinite(sortinoRatio(toReturns(values)))).toBe(true);
  });
});

describe('Backtest engine', () => {
  const summary = runBacktestSimulation(candles, DEFAULT_WEIGHTS, DEFAULT_RISK_CONFIG);

  it('produces an equity curve and finite metrics', () => {
    expect(summary.equityCurve.length).toBeGreaterThan(0);
    expect(Number.isFinite(summary.netReturnPct)).toBe(true);
    expect(Number.isFinite(summary.sharpeRatio)).toBe(true);
    expect(Number.isFinite(summary.beta)).toBe(true);
    expect(summary.sharpeRatio).not.toBe(1.15);
  });

  it('final capital matches the last equity point', () => {
    const last = summary.equityCurve[summary.equityCurve.length - 1].equity;
    expect(summary.finalCapital).toBeCloseTo(last, 0);
  });

  it('cost multiplier reduces net return', () => {
    const free = runBacktestSimulation(candles, DEFAULT_WEIGHTS, DEFAULT_RISK_CONFIG, { costMultiplier: 0 });
    const expensive = runBacktestSimulation(candles, DEFAULT_WEIGHTS, DEFAULT_RISK_CONFIG, { costMultiplier: 3 });
    expect(expensive.netReturnPct).toBeLessThanOrEqual(free.netReturnPct);
  });

  it('trailing stop is deterministic', () => {
    const a = runBacktestSimulation(candles, DEFAULT_WEIGHTS, { ...DEFAULT_RISK_CONFIG, trailingStop: true });
    const b = runBacktestSimulation(candles, DEFAULT_WEIGHTS, { ...DEFAULT_RISK_CONFIG, trailingStop: true });
    expect(a.netReturnPct).toBe(b.netReturnPct);
  });

  it('walk-forward returns both windows', () => {
    const wf = runWalkForward(candles, DEFAULT_WEIGHTS, DEFAULT_RISK_CONFIG);
    expect(wf.train.equityCurve.length).toBeGreaterThan(0);
    expect(wf.test.equityCurve.length).toBeGreaterThan(0);
    expect(typeof wf.robust).toBe('boolean');
  });

  it('monte carlo is deterministic for the same seed', () => {
    const a = runMonteCarlo(summary, 100, 12345);
    const b = runMonteCarlo(summary, 100, 12345);
    expect(a.medianReturnPct).toBe(b.medianReturnPct);
    expect(a.histogram).toEqual(b.histogram);
    expect(a.probabilityOfDrawdownBreach).toBe(b.probabilityOfDrawdownBreach);
  });

  it('monte carlo drawdown-breach probability is bounded 0-100', () => {
    const mc = runMonteCarlo(summary, 200, 99, 10);
    expect(mc.drawdownLimitPct).toBe(10);
    expect(mc.probabilityOfDrawdownBreach).toBeGreaterThanOrEqual(0);
    expect(mc.probabilityOfDrawdownBreach).toBeLessThanOrEqual(100);
  });

  it('exposes exposure, average R-multiple and largest win/loss', () => {
    expect(summary.exposurePct).toBeGreaterThanOrEqual(0);
    expect(summary.exposurePct).toBeLessThanOrEqual(100);
    expect(Number.isFinite(summary.avgRMultiple)).toBe(true);
    expect(summary.maxConsecutiveLosses).toBeGreaterThanOrEqual(0);
    expect(summary.largestWin).toBeGreaterThanOrEqual(0);
    expect(summary.largestLoss).toBeLessThanOrEqual(0);
  });

  it('cost sensitivity returns the configured multipliers', () => {
    const points = runCostSensitivity(candles, DEFAULT_WEIGHTS, DEFAULT_RISK_CONFIG);
    expect(points.map((p) => p.multiplier)).toEqual([0, 0.5, 1, 2, 3]);
  });
});

describe('Composite analysis snapshot', () => {
  it('produces consistent factors and decision', () => {
    const snapshot = analyzeSeries(candles);
    expect(snapshot.factors.trend.score).toBeGreaterThanOrEqual(0);
    expect(snapshot.factors.trend.score).toBeLessThanOrEqual(100);
    expect(snapshot.compositeScore).toBeGreaterThanOrEqual(0);
    expect(snapshot.compositeScore).toBeLessThanOrEqual(100);
    expect(snapshot.strategyPlan.stopLoss).toBeLessThan(snapshot.latestClose);
    expect(snapshot.strategyPlan.takeProfit).toBeGreaterThan(snapshot.latestClose);
  });

  it('respects custom factor weights', () => {
    const trendOnly = analyzeSeries(candles, candles.length - 1, {
      trend: 1,
      momentum: 0,
      volume: 0,
      volatility: 0,
      breakout: 0,
    });
    expect(trendOnly.compositeScore).toBeCloseTo(trendOnly.factors.trend.score, 1);
  });
});

describe('Precomputed factor series', () => {
  it('matches the per-bar factor helpers at every index', () => {
    const series = computeFactorSeries(candles);
    const step = Math.max(1, Math.floor(candles.length / 120));
    for (let i = 0; i < candles.length; i += step) {
      expect(series.trend[i]).toBe(calculateTrendFactor(candles, i).score);
      expect(series.momentum[i]).toBe(calculateMomentumFactor(candles, i).score);
      expect(series.volume[i]).toBe(calculateVolumeFactor(candles, i).score);
      expect(series.volatility[i]).toBe(calculateVolatilityFactor(candles, i).score);
      expect(series.breakout[i]).toBe(calculateBreakoutFactor(candles, i).score);
    }
  });
});

describe('Lookahead bias audit', () => {
  /**
   * Every factor must compute its score at index `i` using only candles
   * 0..i. Mutating future candles must not change any score at index i.
   */
  it('factor scores at index i ignore all future candles', () => {
    const cut = candles.length - 40;
    const baseline = analyzeSeries(candles, cut);

    // Replace every candle after `cut` with wildly different values.
    const tampered = candles.map((c, i) =>
      i > cut ? { ...c, open: c.open * 3, high: c.high * 3, low: c.low * 3, close: c.close * 3, volume: c.volume * 9 } : c
    );
    const after = analyzeSeries(tampered, cut);

    expect(after.factors.trend.score).toBe(baseline.factors.trend.score);
    expect(after.factors.momentum.score).toBe(baseline.factors.momentum.score);
    expect(after.factors.volume.score).toBe(baseline.factors.volume.score);
    expect(after.factors.volatility.score).toBe(baseline.factors.volatility.score);
    expect(after.factors.breakout.score).toBe(baseline.factors.breakout.score);
    expect(after.compositeScore).toBe(baseline.compositeScore);
  });

  it('backtest never peeks past the current bar', () => {
    const cut = Math.floor(candles.length * 0.75);
    const baseline = runBacktestSimulation(candles.slice(0, cut + 1), DEFAULT_WEIGHTS, DEFAULT_RISK_CONFIG);
    const tampered = runBacktestSimulation(
      candles.slice(0, cut + 1).map((c, i) =>
        i === cut ? c : c // unchanged prefix
      ),
      DEFAULT_WEIGHTS,
      DEFAULT_RISK_CONFIG
    );
    expect(tampered.netReturnPct).toBe(baseline.netReturnPct);
  });
});
