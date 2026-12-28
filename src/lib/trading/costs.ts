export interface TransactionCosts {
  brokerage: number;
  stt: number;
  exchangeTxn: number;
  gst: number;
  stampDuty: number;
  totalCost: number;
}

/**
 * Approximate Indian NSE delivery equity transaction costs.
 *
 * `costMultiplier` lets the UI run cost-sensitivity experiments (0x = frictionless,
 * 1x = realistic, 2x = stressed) without changing the underlying model.
 */
export function calculateTransactionCosts(
  tradeValue: number,
  isSell: boolean = false,
  costMultiplier: number = 1
): TransactionCosts {
  const m = Math.max(0, costMultiplier);
  const brokerage = Math.min(20, tradeValue * 0.0003) * m; // 0.03% or max Rs 20
  const stt = (isSell ? tradeValue * 0.001 : 0) * m; // 0.1% on sell side for delivery
  const exchangeTxn = tradeValue * 0.0000325 * m; // NSE turnover charge
  const gst = (brokerage + exchangeTxn) * 0.18; // 18% GST on brokerage + txn
  const stampDuty = (isSell ? 0 : tradeValue * 0.00015) * m; // 0.015% on buy side

  const totalCost = brokerage + stt + exchangeTxn + gst + stampDuty;

  return {
    brokerage: Math.round(brokerage * 100) / 100,
    stt: Math.round(stt * 100) / 100,
    exchangeTxn: Math.round(exchangeTxn * 100) / 100,
    gst: Math.round(gst * 100) / 100,
    stampDuty: Math.round(stampDuty * 100) / 100,
    totalCost: Math.round(totalCost * 100) / 100,
  };
}
