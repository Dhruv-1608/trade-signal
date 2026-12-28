import { OHLCV } from '../types/market';
import { calculateTrendFactor } from '../factors/trend';
import { calculateMomentumFactor } from '../factors/momentum';
import { calculateVolumeFactor } from '../factors/volume';
import { calculateVolatilityFactor } from '../factors/volatility';
import { calculateBreakoutFactor } from '../factors/breakout';
import { calculateCompositeScore, DEFAULT_WEIGHTS, FactorWeights } from './scoring';
import { evaluateDecision, DecisionResult, PortfolioState } from './decisions';
import { evaluateRisk, DEFAULT_RISK_CONFIG, resolveRiskConfig, RiskConfig, RiskStatus } from './risk';
import { calculateStrategyPlan, StrategyPlan } from './strategy';
import { FactorResult } from '../factors/trend';

export interface FactorBreakdown {
  trend: FactorResult;
  momentum: FactorResult;
  volume: FactorResult;
  volatility: FactorResult;
  breakout: FactorResult;
}

export interface AnalysisSnapshot {
  index: number;
  latestDate: string;
  latestClose: number;
  previousClose: number;
  dailyChangePct: number;
  factors: FactorBreakdown;
  compositeScore: number;
  decision: DecisionResult;
  riskStatus: RiskStatus;
  strategyPlan: StrategyPlan;
}

/**
 * Computes the full deterministic snapshot for a candle series at `index`.
 * Shared by the dashboard, the scanner API and tests so every surface agrees.
 */
export function analyzeSeries(
  candles: OHLCV[],
  index: number = candles.length - 1,
  weights: FactorWeights = DEFAULT_WEIGHTS,
  riskConfig: RiskConfig = DEFAULT_RISK_CONFIG,
  state: PortfolioState = 'FLAT'
): AnalysisSnapshot {
  const safeIndex = Math.max(0, Math.min(index, candles.length - 1));
  const config = resolveRiskConfig(riskConfig);
  const latest = candles[safeIndex];
  const previous = candles[Math.max(0, safeIndex - 1)];

  const factors: FactorBreakdown = {
    trend: calculateTrendFactor(candles, safeIndex),
    momentum: calculateMomentumFactor(candles, safeIndex),
    volume: calculateVolumeFactor(candles, safeIndex),
    volatility: calculateVolatilityFactor(candles, safeIndex),
    breakout: calculateBreakoutFactor(candles, safeIndex),
  };

  const compositeScore = calculateCompositeScore(
    {
      trend: factors.trend.score,
      momentum: factors.momentum.score,
      volume: factors.volume.score,
      volatility: factors.volatility.score,
      breakout: factors.breakout.score,
    },
    weights
  );

  const plan = calculateStrategyPlan(candles, safeIndex, config);

  const riskStatus = evaluateRisk(
    config.initialCapital,
    config.initialCapital,
    latest.close,
    plan.stopLoss,
    config
  );

  const decision = evaluateDecision(state, compositeScore, riskStatus.allowedToTrade, {
    buyThreshold: config.buyThreshold,
    exitThreshold: config.exitThreshold,
  });

  const dailyChangePct =
    previous && previous.close > 0 ? ((latest.close - previous.close) / previous.close) * 100 : 0;

  return {
    index: safeIndex,
    latestDate: latest.date,
    latestClose: latest.close,
    previousClose: previous?.close ?? latest.close,
    dailyChangePct: Math.round(dailyChangePct * 100) / 100,
    factors,
    compositeScore,
    decision,
    riskStatus,
    strategyPlan: plan,
  };
}

/** Compact scan row returned by `/api/scan`. */
export interface ScanRow {
  symbol: string;
  name: string;
  sector: string;
  isIndex: boolean;
  date: string;
  close: number;
  dailyChangePct: number;
  compositeScore: number;
  decision: string;
  state: string;
  riskAllowed: boolean;
  factors: Record<string, number>;
  isLive: boolean;
}

export function buildScanRow(
  symbol: string,
  name: string,
  sector: string,
  isIndex: boolean,
  candles: OHLCV[],
  isLive: boolean
): ScanRow {
  const snapshot = analyzeSeries(candles);
  return {
    symbol,
    name,
    sector,
    isIndex,
    date: snapshot.latestDate,
    close: snapshot.latestClose,
    dailyChangePct: snapshot.dailyChangePct,
    compositeScore: snapshot.compositeScore,
    decision: snapshot.decision.decision,
    state: snapshot.decision.state,
    riskAllowed: snapshot.riskStatus.allowedToTrade,
    factors: {
      trend: snapshot.factors.trend.score,
      momentum: snapshot.factors.momentum.score,
      volume: snapshot.factors.volume.score,
      volatility: snapshot.factors.volatility.score,
      breakout: snapshot.factors.breakout.score,
    },
    isLive,
  };
}
