export type PortfolioState = 'FLAT' | 'LONG';
export type DecisionType = 'BUY' | 'SELL' | 'STAY OUT' | 'HOLD';

export interface DecisionResult {
  state: PortfolioState;
  decision: DecisionType;
  compositeScore: number;
  explanation: string;
  riskChecksPassed: boolean;
  timestamp: string;
}

export function evaluateDecision(
  currentState: PortfolioState,
  compositeScore: number,
  riskChecksPassed: boolean
): DecisionResult {
  const timestamp = new Date().toISOString();

  if (currentState === 'LONG') {
    if (compositeScore < 45 || !riskChecksPassed) {
      return {
        state: 'FLAT',
        decision: 'SELL',
        compositeScore,
        explanation: `Composite score (${compositeScore}) dropped below exit threshold (45) or risk limit breached. Exiting position.`,
        riskChecksPassed,
        timestamp,
      };
    }
    return {
      state: 'LONG',
      decision: 'HOLD',
      compositeScore,
      explanation: `Composite score (${compositeScore}) remains above exit threshold and risk checks passed. Maintaining LONG position.`,
      riskChecksPassed,
      timestamp,
    };
  } else {
    // FLAT state
    if (compositeScore >= 70 && riskChecksPassed) {
      return {
        state: 'LONG',
        decision: 'BUY',
        compositeScore,
        explanation: `Composite score (${compositeScore}) meets BUY threshold (>=70) with strong factor confirmation and risk clearance.`,
        riskChecksPassed,
        timestamp,
      };
    }
    return {
      state: 'FLAT',
      decision: 'STAY OUT',
      compositeScore,
      explanation: `Composite score (${compositeScore}) is below BUY threshold (70) or risk checks not satisfied.`,
      riskChecksPassed,
      timestamp,
    };
  }
}
