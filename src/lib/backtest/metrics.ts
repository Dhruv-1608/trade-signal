/**
 * Pure performance-metric helpers used by the backtest engine and the research
 * tools. Kept dependency-free so they can be unit tested in isolation.
 */

const TRADING_DAYS_PER_YEAR = 252;

/** Simple period-over-period returns from a value series. */
export function toReturns(values: number[]): number[] {
  const out: number[] = [];
  for (let i = 1; i < values.length; i++) {
    const prev = values[i - 1];
    if (prev > 0) out.push(values[i] / prev - 1);
  }
  return out;
}

export function mean(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((a, b) => a + b, 0) / values.length;
}

export function stdDev(values: number[]): number {
  if (values.length < 2) return 0;
  const m = mean(values);
  const variance = values.reduce((acc, v) => acc + (v - m) ** 2, 0) / (values.length - 1);
  return Math.sqrt(variance);
}

/**
 * Annualized Sharpe ratio (risk-free rate assumed 0 for a hackathon-friendly
 * model). Returns 0 when there is not enough volatility to measure.
 */
export function sharpeRatio(returns: number[], riskFreeRate = 0): number {
  if (returns.length < 2) return 0;
  const excess = returns.map((r) => r - riskFreeRate / TRADING_DAYS_PER_YEAR);
  const sd = stdDev(excess);
  if (sd === 0) return 0;
  const annualized = mean(excess) / sd * Math.sqrt(TRADING_DAYS_PER_YEAR);
  return Math.round(annualized * 100) / 100;
}

/** Annualized Sortino ratio using downside deviation. */
export function sortinoRatio(returns: number[], riskFreeRate = 0): number {
  if (returns.length < 2) return 0;
  const excess = returns.map((r) => r - riskFreeRate / TRADING_DAYS_PER_YEAR);
  const downside = excess.filter((r) => r < 0);
  if (downside.length === 0) return 0;
  const downsideDev = Math.sqrt(
    downside.reduce((acc, r) => acc + r * r, 0) / excess.length
  );
  if (downsideDev === 0) return 0;
  const annualized = (mean(excess) / downsideDev) * Math.sqrt(TRADING_DAYS_PER_YEAR);
  return Math.round(annualized * 100) / 100;
}

/** Calmar ratio: annualized return divided by max drawdown. */
export function calmarRatio(annualizedReturnPct: number, maxDrawdownPct: number): number {
  if (maxDrawdownPct <= 0) return 0;
  return Math.round((annualizedReturnPct / maxDrawdownPct) * 100) / 100;
}

/**
 * Beta of strategy returns against benchmark returns. Requires equal-length
 * series (align upstream).
 */
export function beta(returns: number[], benchmarkReturns: number[]): number {
  const n = Math.min(returns.length, benchmarkReturns.length);
  if (n < 2) return 0;
  const r = returns.slice(-n);
  const b = benchmarkReturns.slice(-n);
  const mr = mean(r);
  const mb = mean(b);
  let cov = 0;
  let varB = 0;
  for (let i = 0; i < n; i++) {
    cov += (r[i] - mr) * (b[i] - mb);
    varB += (b[i] - mb) ** 2;
  }
  if (varB === 0) return 0;
  return Math.round((cov / varB) * 100) / 100;
}

/** Max peak-to-trough drawdown as a positive percentage. */
export function maxDrawdownPct(values: number[]): number {
  let peak = values[0] ?? 0;
  let maxDd = 0;
  for (const v of values) {
    if (v > peak) peak = v;
    if (peak > 0) {
      const dd = ((peak - v) / peak) * 100;
      if (dd > maxDd) maxDd = dd;
    }
  }
  return Math.round(maxDd * 100) / 100;
}
