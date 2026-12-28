export interface RiskConfig {
  initialCapital: number;
  riskPerTradePct: number; // e.g. 1%
  maxAllocationPct: number; // e.g. 25%
  maxDrawdownLimitPct: number; // e.g. 10%
  monthlyProfitTargetPct: number; // e.g. 2%
  /** ATR multiple used for the protective stop. */
  stopLossAtrMult?: number;
  /** ATR multiple used for the profit target. */
  takeProfitAtrMult?: number;
  /** Slippage applied to every fill, in basis points. */
  slippageBps?: number;
  /** When true, the stop trails the highest price reached since entry. */
  trailingStop?: boolean;
}

export const DEFAULT_RISK_CONFIG: RiskConfig = {
  initialCapital: 100000,
  riskPerTradePct: 1.0,
  maxAllocationPct: 25.0,
  maxDrawdownLimitPct: 10.0,
  monthlyProfitTargetPct: 2.0,
  stopLossAtrMult: 2,
  takeProfitAtrMult: 3,
  slippageBps: 0,
  trailingStop: false,
};

export interface RiskStatus {
  allowedToTrade: boolean;
  positionSize: number;
  allocatedCapital: number;
  reason: string;
}

export function resolveRiskConfig(config?: Partial<RiskConfig>): RiskConfig {
  return {
    ...DEFAULT_RISK_CONFIG,
    ...config,
    stopLossAtrMult: config?.stopLossAtrMult ?? DEFAULT_RISK_CONFIG.stopLossAtrMult,
    takeProfitAtrMult: config?.takeProfitAtrMult ?? DEFAULT_RISK_CONFIG.takeProfitAtrMult,
    slippageBps: config?.slippageBps ?? DEFAULT_RISK_CONFIG.slippageBps,
    trailingStop: config?.trailingStop ?? DEFAULT_RISK_CONFIG.trailingStop,
  };
}

export function evaluateRisk(
  capital: number,
  peakCapital: number,
  currentPrice: number,
  stopLossPrice: number,
  config: RiskConfig = DEFAULT_RISK_CONFIG
): RiskStatus {
  const riskConfig = resolveRiskConfig(config);

  // Check drawdown limit
  const currentDrawdownPct = peakCapital > 0 ? ((peakCapital - capital) / peakCapital) * 100 : 0;
  if (currentDrawdownPct >= riskConfig.maxDrawdownLimitPct) {
    return {
      allowedToTrade: false,
      positionSize: 0,
      allocatedCapital: 0,
      reason: `Maximum drawdown limit breached (${currentDrawdownPct.toFixed(2)}% >= ${riskConfig.maxDrawdownLimitPct}%). Trading blocked.`,
    };
  }

  // Risk-based position sizing
  const riskAmount = capital * (riskConfig.riskPerTradePct / 100);
  const riskPerShare = Math.abs(currentPrice - stopLossPrice);

  if (riskPerShare <= 0) {
    return {
      allowedToTrade: false,
      positionSize: 0,
      allocatedCapital: 0,
      reason: 'Invalid stop loss distance (zero or negative risk per share).',
    };
  }

  let shares = Math.floor(riskAmount / riskPerShare);
  let allocated = shares * currentPrice;
  const maxAllowedAllocation = capital * (riskConfig.maxAllocationPct / 100);

  if (allocated > maxAllowedAllocation) {
    shares = Math.floor(maxAllowedAllocation / currentPrice);
    allocated = shares * currentPrice;
  }

  if (shares <= 0) {
    return {
      allowedToTrade: false,
      positionSize: 0,
      allocatedCapital: 0,
      reason: 'Calculated position size is zero shares based on risk parameters.',
    };
  }

  return {
    allowedToTrade: true,
    positionSize: shares,
    allocatedCapital: allocated,
    reason: 'All risk checks passed successfully.',
  };
}
