import { OHLCV } from '../types/market';
import { calculateATR } from '../market/indicators';
import { DEFAULT_RISK_CONFIG, resolveRiskConfig, RiskConfig } from './risk';

export interface StrategyPlan {
  entryPrice: number;
  stopLoss: number;
  takeProfit: number;
  atr: number;
}

export function calculateStrategyPlan(
  candles: OHLCV[],
  index: number,
  riskConfig?: Partial<RiskConfig>
): StrategyPlan {
  const resolved = resolveRiskConfig(riskConfig);
  const stopMult = resolved.stopLossAtrMult ?? DEFAULT_RISK_CONFIG.stopLossAtrMult!;
  const targetMult = resolved.takeProfitAtrMult ?? DEFAULT_RISK_CONFIG.takeProfitAtrMult!;

  const current = candles[index];
  const atrs = calculateATR(candles.slice(0, index + 1), 14);
  const atr = atrs[atrs.length - 1] || (current.high - current.low);

  const entryPrice = current.close;
  const stopLoss = Math.round((entryPrice - stopMult * atr) * 100) / 100;
  const takeProfit = Math.round((entryPrice + targetMult * atr) * 100) / 100;

  return {
    entryPrice,
    stopLoss,
    takeProfit,
    atr: Math.round(atr * 100) / 100,
  };
}
