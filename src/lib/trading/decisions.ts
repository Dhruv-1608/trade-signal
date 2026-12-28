export type PortfolioState = 'FLAT' | 'LONG';
export type DecisionType = 'BUY' | 'SELL' | 'STAY OUT' | 'HOLD';

/** Default composite score at or above which a FLAT portfolio may enter. */
export const BUY_THRESHOLD = 70;
/** Default composite score below which an open position becomes eligible to exit. */
export const EXIT_THRESHOLD = 45;

export interface DecisionOptions {
  /** Override the BUY threshold (default 70). */
  buyThreshold?: number;
  /** Override the EXIT threshold (default 45). */
  exitThreshold?: number;
}

export interface DecisionResult {
  state: PortfolioState;
  decision: DecisionType;
  compositeScore: number;
  explanation: string;
  riskChecksPassed: boolean;
  timestamp: string;
  /** Thresholds actually used for this evaluation, for the audit trail. */
  buyThreshold: number;
  exitThreshold: number;
}

export function evaluateDecision(
  currentState: PortfolioState,
  compositeScore: number,
  riskChecksPassed: boolean,
  options: DecisionOptions = {}
): DecisionResult {
  const timestamp = new Date().toISOString();
  const buyThreshold = options.buyThreshold ?? BUY_THRESHOLD;
  const exitThreshold = options.exitThreshold ?? EXIT_THRESHOLD;

  if (currentState === 'LONG') {
    if (compositeScore < exitThreshold || !riskChecksPassed) {
      return {
        state: 'FLAT',
        decision: 'SELL',
        compositeScore,
        explanation: `Composite score (${compositeScore}) dropped below exit threshold (${exitThreshold}) or risk limit breached. Exiting position.`,
        riskChecksPassed,
        timestamp,
        buyThreshold,
        exitThreshold,
      };
    }
    return {
      state: 'LONG',
      decision: 'HOLD',
      compositeScore,
      explanation: `Composite score (${compositeScore}) remains above exit threshold (${exitThreshold}) and risk checks passed. Maintaining LONG position.`,
      riskChecksPassed,
      timestamp,
      buyThreshold,
      exitThreshold,
    };
  }

  // FLAT state
  if (compositeScore >= buyThreshold && riskChecksPassed) {
    return {
      state: 'LONG',
      decision: 'BUY',
      compositeScore,
      explanation: `Composite score (${compositeScore}) meets BUY threshold (>=${buyThreshold}) with strong factor confirmation and risk clearance.`,
      riskChecksPassed,
      timestamp,
      buyThreshold,
      exitThreshold,
    };
  }
  return {
    state: 'FLAT',
    decision: 'STAY OUT',
    compositeScore,
    explanation: `Composite score (${compositeScore}) is below BUY threshold (${buyThreshold}) or risk checks not satisfied.`,
    riskChecksPassed,
    timestamp,
    buyThreshold,
    exitThreshold,
  };
}
