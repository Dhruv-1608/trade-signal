export interface FactorScores {
  trend: number;      // 0-100 (Weight 25%)
  momentum: number;   // 0-100 (Weight 20%)
  volume: number;     // 0-100 (Weight 20%)
  volatility: number; // 0-100 (Weight 15%)
  breakout: number;   // 0-100 (Weight 20%)
}

export interface FactorWeights {
  trend: number;
  momentum: number;
  volume: number;
  volatility: number;
  breakout: number;
}

export const DEFAULT_WEIGHTS: FactorWeights = {
  trend: 0.25,
  momentum: 0.20,
  volume: 0.20,
  volatility: 0.15,
  breakout: 0.20,
};

export function normalizeWeights(weights: FactorWeights): FactorWeights {
  const total = weights.trend + weights.momentum + weights.volume + weights.volatility + weights.breakout;
  if (total <= 0) return DEFAULT_WEIGHTS;
  return {
    trend: weights.trend / total,
    momentum: weights.momentum / total,
    volume: weights.volume / total,
    volatility: weights.volatility / total,
    breakout: weights.breakout / total,
  };
}

export function calculateCompositeScore(scores: FactorScores, weights: FactorWeights = DEFAULT_WEIGHTS): number {
  const norm = normalizeWeights(weights);
  const composite =
    scores.trend * norm.trend +
    scores.momentum * norm.momentum +
    scores.volume * norm.volume +
    scores.volatility * norm.volatility +
    scores.breakout * norm.breakout;

  return Math.round(composite * 100) / 100;
}
