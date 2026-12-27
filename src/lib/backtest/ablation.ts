import { OHLCV } from '../types/market';
import { FactorWeights, DEFAULT_WEIGHTS, normalizeWeights } from '../trading/scoring';
import { runBacktestSimulation, BacktestSummary } from './engine';
import { RiskConfig, DEFAULT_RISK_CONFIG } from '../trading/risk';

export interface AblationExperimentResult {
  experimentName: string;
  weights: FactorWeights;
  summary: BacktestSummary;
}

export function runAblationExperiments(
  candles: OHLCV[],
  riskConfig: RiskConfig = DEFAULT_RISK_CONFIG
): AblationExperimentResult[] {
  const experiments: Array<{ name: string; weights: FactorWeights }> = [
    { name: 'Full 5-Factor Strategy', weights: DEFAULT_WEIGHTS },
    { name: 'Without Trend Strength', weights: normalizeWeights({ trend: 0, momentum: 0.25, volume: 0.25, volatility: 0.20, breakout: 0.30 }) },
    { name: 'Without Momentum', weights: normalizeWeights({ trend: 0.30, momentum: 0, volume: 0.25, volatility: 0.20, breakout: 0.25 }) },
    { name: 'Without Volume Confirmation', weights: normalizeWeights({ trend: 0.30, momentum: 0.25, volume: 0, volatility: 0.20, breakout: 0.25 }) },
    { name: 'Without Volatility & Risk', weights: normalizeWeights({ trend: 0.30, momentum: 0.25, volume: 0.25, volatility: 0, breakout: 0.20 }) },
    { name: 'Without Breakout Quality', weights: normalizeWeights({ trend: 0.35, momentum: 0.25, volume: 0.25, volatility: 0.15, breakout: 0 }) },
  ];

  return experiments.map(exp => ({
    experimentName: exp.name,
    weights: exp.weights,
    summary: runBacktestSimulation(candles, exp.weights, riskConfig),
  }));
}
