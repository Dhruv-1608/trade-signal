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

export const FACTOR_LABELS: Record<keyof FactorWeights, string> = {
  trend: 'Trend Strength',
  momentum: 'Momentum',
  volume: 'Volume Confirmation',
  volatility: 'Volatility & Risk',
  breakout: 'Breakout Quality',
};

export const FACTOR_KEYS: Array<keyof FactorWeights> = [
  'trend',
  'momentum',
  'volume',
  'volatility',
  'breakout',
];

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

/**
 * Returns the contribution of each factor to the composite score, in points.
 * Useful for explaining "where did the 68 come from?".
 */
export function factorContributions(
  scores: FactorScores,
  weights: FactorWeights = DEFAULT_WEIGHTS
): Record<keyof FactorWeights, number> {
  const norm = normalizeWeights(weights);
  return {
    trend: Math.round(scores.trend * norm.trend * 100) / 100,
    momentum: Math.round(scores.momentum * norm.momentum * 100) / 100,
    volume: Math.round(scores.volume * norm.volume * 100) / 100,
    volatility: Math.round(scores.volatility * norm.volatility * 100) / 100,
    breakout: Math.round(scores.breakout * norm.breakout * 100) / 100,
  };
}

/** Converts a weight map into whole-percentage display strings that sum to 100. */
export function weightPercentages(weights: FactorWeights): Record<keyof FactorWeights, number> {
  const norm = normalizeWeights(weights);
  const raw = FACTOR_KEYS.map((k) => norm[k] * 100);
  const floored = raw.map((v) => Math.floor(v));
  let remainder = 100 - floored.reduce((a, b) => a + b, 0);

  // Distribute the rounding remainder to the largest fractional parts.
  const order = raw
    .map((v, i) => ({ i, frac: v - Math.floor(v) }))
    .sort((a, b) => b.frac - a.frac);

  const result = [...floored];
  for (const { i } of order) {
    if (remainder <= 0) break;
    result[i] += 1;
    remainder -= 1;
  }

  return FACTOR_KEYS.reduce((acc, key, i) => {
    acc[key] = result[i];
    return acc;
  }, {} as Record<keyof FactorWeights, number>);
}
