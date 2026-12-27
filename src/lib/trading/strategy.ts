import { OHLCV } from '../types/market';
import { calculateATR } from '../market/indicators';

export interface StrategyPlan {
  entryPrice: number;
  stopLoss: number;
  takeProfit: number;
  atr: number;
}

export function calculateStrategyPlan(candles: OHLCV[], index: number): StrategyPlan {
  const current = candles[index];
  const atrs = calculateATR(candles.slice(0, index + 1), 14);
  const atr = atrs[atrs.length - 1] || (current.high - current.low);

  const entryPrice = current.close;
  const stopLoss = Math.round((entryPrice - 2 * atr) * 100) / 100;
  const takeProfit = Math.round((entryPrice + 3 * atr) * 100) / 100;

  return {
    entryPrice,
    stopLoss,
    takeProfit,
    atr: Math.round(atr * 100) / 100,
  };
}
