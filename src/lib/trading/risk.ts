export interface RiskConfig {
  initialCapital: number;
  riskPerTradePct: number; // e.g. 1%
  maxAllocationPct: number; // e.g. 25%
  maxDrawdownLimitPct: number; // e.g. 10%
  monthlyProfitTargetPct: number; // e.g. 2%
}

export const DEFAULT_RISK_CONFIG: RiskConfig = {
  initialCapital: 100000,
  riskPerTradePct: 1.0,
  maxAllocationPct: 25.0,
  maxDrawdownLimitPct: 10.0,
  monthlyProfitTargetPct: 2.0,
};

export interface RiskStatus {
  allowedToTrade: boolean;
  positionSize: number;
  allocatedCapital: number;
  reason: string;
}

export function evaluateRisk(
  capital: number,
  peakCapital: number,
  currentPrice: number,
  stopLossPrice: number,
  config: RiskConfig = DEFAULT_RISK_CONFIG
): RiskStatus {
  // Check drawdown limit
  const currentDrawdownPct = ((peakCapital - capital) / peakCapital) * 100;
  if (currentDrawdownPct >= config.maxDrawdownLimitPct) {
    return {
      allowedToTrade: false,
      positionSize: 0,
      allocatedCapital: 0,
      reason: `Maximum drawdown limit breached (${currentDrawdownPct.toFixed(2)}% >= ${config.maxDrawdownLimitPct}%). Trading blocked.`,
    };
  }

  // Risk-based position sizing
  const riskAmount = capital * (config.riskPerTradePct / 100);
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
  const maxAllowedAllocation = capital * (config.maxAllocationPct / 100);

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
