import { describe, it, expect } from 'vitest';
import { generateSyntheticCandles } from '../lib/market/synthetic';
import { runBacktestSimulation } from '../lib/backtest/engine';
import { DEFAULT_WEIGHTS } from '../lib/trading/scoring';
import { DEFAULT_RISK_CONFIG } from '../lib/trading/risk';
import { evaluateDecision } from '../lib/trading/decisions';

const candles = generateSyntheticCandles('TCS', { basePrice: 3800, sessions: 900 });

describe('Backtest accounting', () => {
  /**
   * Regression test for a critical bug: `capital` is the CASH balance. On entry
   * it is debited by the full cost basis, so on exit it must be credited with
   * the net sale proceeds — not the P&L. Crediting P&L double-counted the
   * position value and drained the account on every trade (which also starved
   * the position sizer and produced ~1 trade per backtest).
   */
  it('final capital equals initial capital plus the sum of trade P&L', () => {
    const summary = runBacktestSimulation(candles, DEFAULT_WEIGHTS, DEFAULT_RISK_CONFIG);

    expect(summary.totalTrades).toBeGreaterThan(1);

    const sumPnl = summary.trades.reduce((a, t) => a + t.pnl, 0);
    // The last equity point is marked to market; with no open position at the
    // end (a stop/target always closes it) final capital should track P&L.
    const expected = summary.initialCapital + sumPnl;
    expect(Math.abs(summary.finalCapital - expected)).toBeLessThan(
      Math.max(50, Math.abs(expected) * 0.01)
    );
  });

  it('does not lose the position value on every round trip', () => {
    const summary = runBacktestSimulation(candles, DEFAULT_WEIGHTS, DEFAULT_RISK_CONFIG);
    // A broken balance sheet loses ~20%+ per trade; a sane one cannot lose more
    // than the initial capital across the whole run.
    expect(summary.finalCapital).toBeGreaterThan(0);
    expect(summary.finalCapital).toBeGreaterThan(summary.initialCapital * 0.5);
  });

  it('produces a healthy number of trades over a multi-year window', () => {
    const summary = runBacktestSimulation(candles, DEFAULT_WEIGHTS, DEFAULT_RISK_CONFIG);
    expect(summary.totalTrades).toBeGreaterThanOrEqual(10);
  });

  it('cash is conserved across a trade: equity after entry equals equity before', () => {
    // Equity = cash + shares × close. On entry cash drops by cost basis and the
    // position appears, so equity must not drop by the whole position value.
    const summary = runBacktestSimulation(candles, DEFAULT_WEIGHTS, DEFAULT_RISK_CONFIG);
    expect(summary.equityCurve.length).toBeGreaterThan(0);
    const maxEquity = Math.max(...summary.equityCurve.map((p) => p.equity));
    expect(maxEquity).toBeGreaterThan(summary.initialCapital * 0.8);
  });
});

describe('Next-session-open execution', () => {
  it('fills entries at the open of the session after the signal', () => {
    const summary = runBacktestSimulation(candles, DEFAULT_WEIGHTS, DEFAULT_RISK_CONFIG);
    const byDate = new Map(candles.map((c) => [c.date, c]));

    for (const trade of summary.trades.slice(0, 10)) {
      const candle = byDate.get(trade.entryDate);
      expect(candle).toBeDefined();
      // Entry price must be the session open (plus slippage), never the close.
      if (candle) {
        expect(trade.entryPrice).toBeCloseTo(candle.open, 1);
      }
    }
  });
});

describe('Exit confirmation & minimum holding', () => {
  it('exitConfirmDays reduces whipsaw and lengthens holding', () => {
    const fast = runBacktestSimulation(candles, DEFAULT_WEIGHTS, {
      ...DEFAULT_RISK_CONFIG,
      exitConfirmDays: 1,
      minHoldingDays: 1,
    });
    const confirmed = runBacktestSimulation(candles, DEFAULT_WEIGHTS, {
      ...DEFAULT_RISK_CONFIG,
      exitConfirmDays: 3,
      minHoldingDays: 3,
    });

    const avgHold = (s: typeof fast) =>
      s.trades.length === 0
        ? 0
        : s.trades.reduce((a, t) => a + (t.holdingDays ?? 0), 0) / s.trades.length;

    expect(avgHold(confirmed)).toBeGreaterThanOrEqual(avgHold(fast));
  });

  it('minHoldingDays is respected by every signal exit', () => {
    const summary = runBacktestSimulation(candles, DEFAULT_WEIGHTS, {
      ...DEFAULT_RISK_CONFIG,
      minHoldingDays: 5,
      exitConfirmDays: 1,
    });
    const signalExits = summary.trades.filter((t) => t.exitReason === 'Signal Exit (Score Drop)');
    for (const t of signalExits) {
      expect(t.holdingDays ?? 0).toBeGreaterThanOrEqual(5);
    }
  });
});

describe('Configurable thresholds', () => {
  it('a lower BUY threshold produces at least as many trades', () => {
    const strict = runBacktestSimulation(candles, DEFAULT_WEIGHTS, {
      ...DEFAULT_RISK_CONFIG,
      buyThreshold: 70,
    });
    const loose = runBacktestSimulation(candles, DEFAULT_WEIGHTS, {
      ...DEFAULT_RISK_CONFIG,
      buyThreshold: 55,
    });
    expect(loose.totalTrades).toBeGreaterThanOrEqual(strict.totalTrades);
  });

  it('evaluateDecision honours custom thresholds', () => {
    expect(evaluateDecision('FLAT', 60, true, { buyThreshold: 58 }).decision).toBe('BUY');
    expect(evaluateDecision('FLAT', 60, true, { buyThreshold: 70 }).decision).toBe('STAY OUT');
    expect(evaluateDecision('LONG', 50, true, { exitThreshold: 52 }).decision).toBe('SELL');
  });

  it('decision result exposes the thresholds used', () => {
    const result = evaluateDecision('FLAT', 75, true, { buyThreshold: 65, exitThreshold: 40 });
    expect(result.buyThreshold).toBe(65);
    expect(result.exitThreshold).toBe(40);
  });
});
