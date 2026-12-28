import { OHLCV } from '../types/market';
import { FactorWeights, DEFAULT_WEIGHTS } from '../trading/scoring';
import { RiskConfig, DEFAULT_RISK_CONFIG } from '../trading/risk';
import { runBacktestSimulation, BacktestSummary } from './engine';
import { mulberry32, hashString } from '../market/synthetic';

/* -------------------------------------------------------------------------- */
/*  Walk-forward split                                                        */
/* -------------------------------------------------------------------------- */

export interface WalkForwardResult {
  train: BacktestSummary;
  test: BacktestSummary;
  /** Fraction of sessions allocated to the in-sample window. */
  trainFraction: number;
  splitDate: string;
  /** True when out-of-sample return held up relative to in-sample. */
  robust: boolean;
}

/**
 * Splits the candle series into in-sample and out-of-sample windows and runs
 * the strategy on each independently. This guards against reporting on an
 * overfit single backtest.
 */
export function runWalkForward(
  candles: OHLCV[],
  weights: FactorWeights = DEFAULT_WEIGHTS,
  riskConfig: RiskConfig = DEFAULT_RISK_CONFIG,
  trainFraction: number = 0.7
): WalkForwardResult {
  const splitIndex = Math.max(250, Math.floor(candles.length * trainFraction));
  const trainCandles = candles.slice(0, splitIndex);
  const testCandles = candles.slice(Math.max(0, splitIndex - 200)); // warm-up overlap

  const train = runBacktestSimulation(trainCandles, weights, riskConfig);
  const test = runBacktestSimulation(testCandles, weights, riskConfig);

  const robust =
    test.netReturnPct > 0 &&
    (train.netReturnPct <= 0 || test.netReturnPct >= train.netReturnPct * 0.5);

  return {
    train,
    test,
    trainFraction,
    splitDate: candles[splitIndex]?.date ?? candles[candles.length - 1].date,
    robust,
  };
}

/* -------------------------------------------------------------------------- */
/*  Monte Carlo bootstrap over trade ordering                                 */
/* -------------------------------------------------------------------------- */

export interface MonteCarloResult {
  iterations: number;
  /** Distribution of total return percentages. */
  minReturnPct: number;
  p5ReturnPct: number;
  medianReturnPct: number;
  p95ReturnPct: number;
  maxReturnPct: number;
  /** Probability that the resampled return is positive. */
  probabilityOfProfit: number;
  /** Distribution of max drawdowns from the resampled paths. */
  p95DrawdownPct: number;
  /** Probability that a resampled path breaches the configured drawdown limit. */
  probabilityOfDrawdownBreach: number;
  /** Drawdown limit used for the breach probability (percent). */
  drawdownLimitPct: number;
  histogram: Array<{ bucket: number; count: number }>;
}

/**
 * Resamples trade outcomes with replacement to estimate the robustness of the
 * result to trade ordering/luck. Deterministic for a given seed.
 */
export function runMonteCarlo(
  summary: BacktestSummary,
  iterations: number = 500,
  seed: number = hashString('tradesignal'),
  drawdownLimitPct: number = 10
): MonteCarloResult {
  const tradeReturns = summary.trades.map((t) => t.netReturnPct);
  const initial = summary.initialCapital;
  const limit = drawdownLimitPct > 0 ? drawdownLimitPct : 10;

  if (tradeReturns.length === 0) {
    return {
      iterations,
      minReturnPct: 0,
      p5ReturnPct: 0,
      medianReturnPct: 0,
      p95ReturnPct: 0,
      maxReturnPct: 0,
      probabilityOfProfit: 0,
      p95DrawdownPct: 0,
      probabilityOfDrawdownBreach: 0,
      drawdownLimitPct: limit,
      histogram: [],
    };
  }

  const rand = mulberry32(seed);
  const totalReturns: number[] = [];
  const drawdowns: number[] = [];

  for (let it = 0; it < iterations; it++) {
    let equity = initial;
    let peak = initial;
    let maxDd = 0;

    for (let j = 0; j < tradeReturns.length; j++) {
      const pick = Math.floor(rand() * tradeReturns.length);
      const r = tradeReturns[pick] / 100;
      equity = equity * (1 + r);
      if (equity > peak) peak = equity;
      if (peak > 0) maxDd = Math.max(maxDd, ((peak - equity) / peak) * 100);
    }

    totalReturns.push(((equity - initial) / initial) * 100);
    drawdowns.push(maxDd);
  }

  totalReturns.sort((a, b) => a - b);
  drawdowns.sort((a, b) => a - b);

  const pct = (arr: number[], p: number) => arr[Math.min(arr.length - 1, Math.floor(arr.length * p))];

  // Histogram of returns for charting
  const min = Math.min(...totalReturns);
  const max = Math.max(...totalReturns);
  const buckets = 14;
  const width = (max - min) / buckets || 1;
  const histogram = Array.from({ length: buckets }, (_, i) => ({
    bucket: Math.round((min + i * width) * 100) / 100,
    count: 0,
  }));
  for (const r of totalReturns) {
    const idx = Math.min(buckets - 1, Math.floor((r - min) / width));
    histogram[idx].count += 1;
  }

  return {
    iterations,
    minReturnPct: Math.round(min * 100) / 100,
    p5ReturnPct: Math.round(pct(totalReturns, 0.05) * 100) / 100,
    medianReturnPct: Math.round(pct(totalReturns, 0.5) * 100) / 100,
    p95ReturnPct: Math.round(pct(totalReturns, 0.95) * 100) / 100,
    maxReturnPct: Math.round(max * 100) / 100,
    probabilityOfProfit: Math.round(
      (totalReturns.filter((r) => r > 0).length / totalReturns.length) * 100
    ),
    p95DrawdownPct: Math.round(pct(drawdowns, 0.95) * 100) / 100,
    probabilityOfDrawdownBreach: Math.round(
      (drawdowns.filter((d) => d >= limit).length / drawdowns.length) * 100
    ),
    drawdownLimitPct: limit,
    histogram,
  };
}

/* -------------------------------------------------------------------------- */
/*  Transaction cost sensitivity                                              */
/* -------------------------------------------------------------------------- */

export interface CostSensitivityPoint {
  multiplier: number;
  label: string;
  netReturnPct: number;
  totalCosts: number;
  totalTrades: number;
}

export function runCostSensitivity(
  candles: OHLCV[],
  weights: FactorWeights = DEFAULT_WEIGHTS,
  riskConfig: RiskConfig = DEFAULT_RISK_CONFIG
): CostSensitivityPoint[] {
  const multipliers: Array<{ m: number; label: string }> = [
    { m: 0, label: 'Frictionless (0×)' },
    { m: 0.5, label: 'Half costs (0.5×)' },
    { m: 1, label: 'Realistic (1×)' },
    { m: 2, label: 'Stressed (2×)' },
    { m: 3, label: 'Severe (3×)' },
  ];

  return multipliers.map(({ m, label }) => {
    const summary = runBacktestSimulation(candles, weights, riskConfig, { costMultiplier: m });
    return {
      multiplier: m,
      label,
      netReturnPct: summary.netReturnPct,
      totalCosts: summary.totalCosts,
      totalTrades: summary.totalTrades,
    };
  });
}
