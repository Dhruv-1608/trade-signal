import { OHLCV } from '../types/market';
import { computeFactorSeries } from '../factors/series';
import { calculateCompositeScore, FactorWeights, DEFAULT_WEIGHTS } from '../trading/scoring';
import { evaluateDecision, PortfolioState, EXIT_THRESHOLD } from '../trading/decisions';
import { evaluateRisk, DEFAULT_RISK_CONFIG, resolveRiskConfig, RiskConfig } from '../trading/risk';
import { calculateATR } from '../market/indicators';
import { calculateTransactionCosts } from '../trading/costs';
import {
  beta as computeBeta,
  calmarRatio,
  sharpeRatio,
  sortinoRatio,
  toReturns,
} from './metrics';

export interface TradeRecord {
  id: number;
  entryDate: string;
  exitDate: string;
  entryPrice: number;
  exitPrice: number;
  shares: number;
  pnl: number;
  netReturnPct: number;
  exitReason: string;
  transactionCosts: number;
  /** Composite score at entry / exit, for attribution. */
  entryScore?: number;
  exitScore?: number;
  /** Volatility regime at entry. */
  regime?: string;
  /** Holding period in trading sessions. */
  holdingDays?: number;
  /** Realised reward-to-risk multiple based on the initial stop distance. */
  rMultiple?: number;
}

export interface EquityCurvePoint {
  date: string;
  equity: number;
  benchmarkEquity: number;
  drawdownPct: number;
}

export interface BacktestOptions {
  /** Benchmark candles (e.g. NIFTY 50). Falls back to buy-and-hold of the stock. */
  benchmarkCandles?: OHLCV[];
  /** Scales transaction costs: 0 = frictionless, 1 = realistic, 2 = stressed. */
  costMultiplier?: number;
}

export interface BacktestSummary {
  initialCapital: number;
  finalCapital: number;
  netReturnPct: number;
  annualizedReturnPct: number;
  benchmarkReturnPct: number;
  alphaPct: number;
  beta: number;
  winRate: number;
  totalTrades: number;
  profitFactor: number;
  maxDrawdownPct: number;
  sharpeRatio: number;
  sortinoRatio: number;
  calmarRatio: number;
  expectancy: number;
  avgWin: number;
  avgLoss: number;
  avgHoldingDays: number;
  totalCosts: number;
  /** Percentage of sessions with an open position (market exposure). */
  exposurePct: number;
  /** Average realised R-multiple across closed trades. */
  avgRMultiple: number;
  /** Longest run of consecutive losing trades. */
  maxConsecutiveLosses: number;
  /** Best single-trade P&L. */
  largestWin: number;
  /** Worst single-trade P&L. */
  largestLoss: number;
  trades: TradeRecord[];
  equityCurve: EquityCurvePoint[];
  monthlyReturns: Record<string, number>;
  regimePerformance: Record<string, { trades: number; winRate: number; totalPnl: number }>;
}

function classifyRegime(atrPct: number): string {
  if (atrPct > 3.5) return 'High volatility';
  if (atrPct < 1.5) return 'Low volatility';
  return 'Normal volatility';
}

export function runBacktestSimulation(
  candles: OHLCV[],
  weights: FactorWeights = DEFAULT_WEIGHTS,
  riskConfig: RiskConfig = DEFAULT_RISK_CONFIG,
  options: BacktestOptions = {}
): BacktestSummary {
  const config = resolveRiskConfig(riskConfig);
  const costMultiplier = options.costMultiplier ?? 1;
  const slippage = (config.slippageBps ?? 0) / 10_000;
  const stopMult = config.stopLossAtrMult ?? 2;
  const targetMult = config.takeProfitAtrMult ?? 3;
  const buyThreshold = config.buyThreshold ?? 70;
  const exitThreshold = config.exitThreshold ?? 45;

  const initialCapital = config.initialCapital;
  let capital = initialCapital;
  let peakCapital = initialCapital;
  let maxDrawdown = 0;

  let state: PortfolioState = 'FLAT';
  let activePosition: {
    entryDate: string;
    entryPrice: number;
    shares: number;
    initialStop: number;
    stopLoss: number;
    takeProfit: number;
    buyCost: number;
    entryScore: number;
    peakPrice: number;
    entryDateIndex: number;
    /** Volatility regime recorded at entry. */
    regime?: string;
  } | null = null;

  /**
   * Signals are computed at a session's close and filled at the NEXT session's
   * open. This queue carries the pending order from one bar to the next so the
   * engine never trades on information it could not have had.
   */
  let pendingBuy: { score: number; atr: number; atrPct: number } | null = null;
  let pendingSell: { reason: string; score: number } | null = null;

  const exitConfirmDays = Math.max(1, config.exitConfirmDays ?? 1);
  const minHoldingDays = Math.max(0, config.minHoldingDays ?? 0);
  /** Consecutive sessions the exit condition has been true. */
  let sellSignalDays = 0;

  const trades: TradeRecord[] = [];
  const equityCurve: EquityCurvePoint[] = [];
  let investedSessions = 0;
  let sessionsProcessed = 0;
  const monthlyReturns: Record<string, number> = {};
  const monthlyEquityTracker: Record<string, { start: number; end: number }> = {};

  let tradeIdCounter = 1;

  /**
   * Books an exit: credits net sale proceeds to cash, records the trade and
   * flattens the portfolio. `capital` is the CASH balance, so we credit the
   * proceeds (not the P&L) — the entry already debited the full cost basis.
   */
  const closePosition = (
    exitPrice: number,
    exitReason: string,
    barIndex: number,
    exitDate: string,
    scoreAtExit: number,
    regimeAtEntry: string
  ) => {
    if (!activePosition) return;
    const grossProceeds = activePosition.shares * exitPrice;
    const sellCosts = calculateTransactionCosts(grossProceeds, true, costMultiplier);
    const netProceeds = grossProceeds - sellCosts.totalCost;
    const totalInvested =
      activePosition.shares * activePosition.entryPrice + activePosition.buyCost;
    const pnl = netProceeds - totalInvested;
    const netReturnPct = totalInvested > 0 ? (pnl / totalInvested) * 100 : 0;
    const initialRiskPerShare = Math.max(
      0.0001,
      activePosition.entryPrice - activePosition.initialStop
    );
    const rMultiple = pnl / (initialRiskPerShare * activePosition.shares || 1);

    capital += netProceeds;

    trades.push({
      id: tradeIdCounter++,
      entryDate: activePosition.entryDate,
      exitDate,
      entryPrice: Math.round(activePosition.entryPrice * 100) / 100,
      exitPrice: Math.round(exitPrice * 100) / 100,
      shares: activePosition.shares,
      pnl: Math.round(pnl * 100) / 100,
      netReturnPct: Math.round(netReturnPct * 100) / 100,
      exitReason,
      transactionCosts: Math.round((activePosition.buyCost + sellCosts.totalCost) * 100) / 100,
      entryScore: activePosition.entryScore,
      exitScore: scoreAtExit,
      regime: regimeAtEntry,
      holdingDays: barIndex - activePosition.entryDateIndex,
      rMultiple: Math.round(rMultiple * 100) / 100,
    });

    state = 'FLAT';
    activePosition = null;
  };

  // Pre-compute ATR and every factor score once, in a single linear pass.
  // Recomputing indicators inside the bar loop was O(n^2) per backtest, which
  // made the Research page (13 backtests) very slow.
  const atrSeries = calculateATR(candles, 14);
  const factorSeries = computeFactorSeries(candles);

  // Benchmark: use supplied benchmark candles when available, otherwise
  // compare against a passive buy-and-hold of the same instrument.
  const benchmarkByDate = new Map<string, number>();
  if (options.benchmarkCandles && options.benchmarkCandles.length > 0) {
    options.benchmarkCandles.forEach((c) => benchmarkByDate.set(c.date, c.close));
  }

  const startIndex = Math.max(200, Math.floor(candles.length * 0.2));
  let benchmarkInitialPrice = candles[startIndex]?.close ?? candles[0]?.close ?? 1;

  // If a benchmark series exists, use its first aligned close instead.
  if (benchmarkByDate.size > 0) {
    for (let i = startIndex; i < candles.length; i++) {
      const v = benchmarkByDate.get(candles[i].date);
      if (v && v > 0) {
        benchmarkInitialPrice = v;
        break;
      }
    }
  }

  for (let i = startIndex; i < candles.length; i++) {
    const candle = candles[i];
    const dateStr = candle.date;
    const monthKey = dateStr.substring(0, 7);

    if (!monthlyEquityTracker[monthKey]) {
      monthlyEquityTracker[monthKey] = { start: capital, end: capital };
    }

    // 1. Factor scores & composite (precomputed linear-time series)
    const compositeScore = calculateCompositeScore(
      {
        trend: factorSeries.trend[i],
        momentum: factorSeries.momentum[i],
        volume: factorSeries.volume[i],
        volatility: factorSeries.volatility[i],
        breakout: factorSeries.breakout[i],
      },
      weights
    );

    const atr = Number.isFinite(atrSeries[i]) ? atrSeries[i] : Math.max(0, candle.high - candle.low);
    const atrPct = candle.close > 0 ? (atr / candle.close) * 100 : 0;

    // 2. Risk gate
    const riskStatus = evaluateRisk(capital, peakCapital, candle.close, candle.close * 0.95, config);

    // 3. Decision
    const decision = evaluateDecision(state, compositeScore, riskStatus.allowedToTrade, {
      buyThreshold,
      exitThreshold,
    });

    const regimeAtBar = classifyRegime(atrPct);

    // 4. Execute orders queued at the previous session's close, at this
    //    session's OPEN — no lookahead.
    if (pendingSell && state === 'LONG' && activePosition) {
      closePosition(
        candle.open * (1 - slippage),
        pendingSell.reason,
        i,
        dateStr,
        compositeScore,
        activePosition.regime ?? regimeAtBar
      );
      pendingSell = null;
    }

    if (pendingBuy && state === 'FLAT') {
      const entryPrice = candle.open * (1 + slippage);
      const stopLoss = Math.round((entryPrice - stopMult * pendingBuy.atr) * 100) / 100;
      const takeProfit = Math.round((entryPrice + targetMult * pendingBuy.atr) * 100) / 100;

      const sizing = evaluateRisk(capital, peakCapital, entryPrice, stopLoss, config);

      if (sizing.allowedToTrade && sizing.positionSize > 0) {
        const grossValue = sizing.positionSize * entryPrice;
        const buyCosts = calculateTransactionCosts(grossValue, false, costMultiplier);
        const totalCostBasis = grossValue + buyCosts.totalCost;

        if (capital >= totalCostBasis) {
          capital -= totalCostBasis;
          state = 'LONG';
          activePosition = {
            entryDate: dateStr,
            entryPrice,
            shares: sizing.positionSize,
            initialStop: stopLoss,
            stopLoss,
            takeProfit,
            buyCost: buyCosts.totalCost,
            entryScore: pendingBuy.score,
            peakPrice: candle.high,
            entryDateIndex: i,
            regime: regimeAtBar,
          };
        }
      }
      pendingBuy = null;
    }

    // 5. Intrabar protective exits for an open position.
    if (state === 'LONG' && activePosition) {
      // Optional trailing stop ratchets up with the highest price seen.
      if (config.trailingStop) {
        activePosition.peakPrice = Math.max(activePosition.peakPrice, candle.high);
        const trailed = activePosition.peakPrice - stopMult * atr;
        if (trailed > activePosition.stopLoss) {
          activePosition.stopLoss = Math.round(trailed * 100) / 100;
        }
      }

      if (candle.low <= activePosition.stopLoss) {
        closePosition(
          activePosition.stopLoss * (1 - slippage),
          'Stop Loss Hit',
          i,
          dateStr,
          compositeScore,
          activePosition.regime ?? regimeAtBar
        );
      } else if (candle.high >= activePosition.takeProfit) {
        closePosition(
          activePosition.takeProfit * (1 - slippage),
          'Take Profit Hit',
          i,
          dateStr,
          compositeScore,
          activePosition.regime ?? regimeAtBar
        );
      }
    }

    // 6. Queue the next order based on THIS session's close, to be filled at
    //    the next session's open.
    if (state === 'LONG' && activePosition) {
      const heldDays = i - activePosition.entryDateIndex;
      const exitCondition = compositeScore < exitThreshold;
      sellSignalDays = exitCondition ? sellSignalDays + 1 : 0;

      const confirmed = sellSignalDays >= exitConfirmDays;
      const matured = heldDays >= minHoldingDays;

      if (confirmed && matured && !pendingSell) {
        pendingSell = { reason: 'Signal Exit (Score Drop)', score: compositeScore };
      }
    } else {
      sellSignalDays = 0;
    }

    if (state === 'FLAT' && decision.decision === 'BUY' && riskStatus.allowedToTrade) {
      if (!pendingBuy) pendingBuy = { score: compositeScore, atr, atrPct };
    }

    // Mark equity to market
    let currentPortfolioValue = capital;
    if (state === 'LONG' && activePosition) {
      currentPortfolioValue = capital + activePosition.shares * candle.close;
      investedSessions += 1;
    }

    if (currentPortfolioValue > peakCapital) peakCapital = currentPortfolioValue;
    const drawdown = peakCapital > 0 ? ((peakCapital - currentPortfolioValue) / peakCapital) * 100 : 0;
    if (drawdown > maxDrawdown) maxDrawdown = drawdown;

    monthlyEquityTracker[monthKey].end = currentPortfolioValue;

    // Benchmark mark-to-market
    const benchmarkClose = benchmarkByDate.get(dateStr);
    const benchmarkVal =
      benchmarkClose && benchmarkInitialPrice > 0
        ? initialCapital * (benchmarkClose / benchmarkInitialPrice)
        : initialCapital * (candle.close / benchmarkInitialPrice);

    equityCurve.push({
      date: dateStr,
      equity: Math.round(currentPortfolioValue * 100) / 100,
      benchmarkEquity: Math.round(benchmarkVal * 100) / 100,
      drawdownPct: Math.round(drawdown * 100) / 100,
    });
    sessionsProcessed += 1;
  }

  // Monthly returns
  for (const [mKey, val] of Object.entries(monthlyEquityTracker)) {
    monthlyReturns[mKey] =
      val.start > 0 ? Math.round(((val.end - val.start) / val.start) * 100 * 100) / 100 : 0;
  }

  const finalCapital =
    equityCurve.length > 0 ? equityCurve[equityCurve.length - 1].equity : initialCapital;
  const netReturnPct = ((finalCapital - initialCapital) / initialCapital) * 100;
  const benchmarkReturnPct =
    equityCurve.length > 0
      ? ((equityCurve[equityCurve.length - 1].benchmarkEquity - initialCapital) / initialCapital) *
        100
      : 0;

  const wins = trades.filter((t) => t.pnl > 0);
  const losses = trades.filter((t) => t.pnl < 0);
  const winRate = trades.length > 0 ? (wins.length / trades.length) * 100 : 0;
  const grossProfit = wins.reduce((a, b) => a + b.pnl, 0);
  const grossLoss = Math.abs(losses.reduce((a, b) => a + b.pnl, 0));
  const profitFactor = grossLoss === 0 ? (grossProfit > 0 ? grossProfit : 0) : grossProfit / grossLoss;

  const years = Math.max(0.5, candles.length / 252);
  const annualizedReturnPct =
    finalCapital > 0 && initialCapital > 0
      ? (Math.pow(finalCapital / initialCapital, 1 / years) - 1) * 100
      : -100;

  // Trade-shape statistics: exposure, R-multiples and streaks.
  const exposurePct =
    sessionsProcessed > 0 ? (investedSessions / sessionsProcessed) * 100 : 0;
  const avgRMultiple =
    trades.length > 0
      ? trades.reduce((a, t) => a + (t.rMultiple ?? 0), 0) / trades.length
      : 0;
  let maxConsecutiveLosses = 0;
  let currentLossStreak = 0;
  for (const t of trades) {
    if (t.pnl < 0) {
      currentLossStreak += 1;
      if (currentLossStreak > maxConsecutiveLosses) maxConsecutiveLosses = currentLossStreak;
    } else {
      currentLossStreak = 0;
    }
  }
  const largestWin = wins.length > 0 ? Math.max(...wins.map((t) => t.pnl)) : 0;
  const largestLoss = losses.length > 0 ? Math.min(...losses.map((t) => t.pnl)) : 0;

  // Risk-adjusted metrics from the actual equity curve
  const equityValues = equityCurve.map((p) => p.equity);
  const returns = toReturns(equityValues);
  const benchmarkValues = equityCurve.map((p) => p.benchmarkEquity);
  const benchmarkReturns = toReturns(benchmarkValues);

  const avgWin = wins.length > 0 ? grossProfit / wins.length : 0;
  const avgLoss = losses.length > 0 ? grossLoss / losses.length : 0;
  const expectancy = trades.length > 0 ? (grossProfit - grossLoss) / trades.length : 0;
  const avgHoldingDays =
    trades.length > 0
      ? trades.reduce((a, t) => a + (t.holdingDays ?? 0), 0) / trades.length
      : 0;
  const totalCosts = trades.reduce((a, t) => a + t.transactionCosts, 0);

  // Performance grouped by volatility regime
  const regimePerformance: BacktestSummary['regimePerformance'] = {};
  for (const t of trades) {
    const key = t.regime ?? 'Unknown';
    if (!regimePerformance[key]) {
      regimePerformance[key] = { trades: 0, winRate: 0, totalPnl: 0 };
    }
    regimePerformance[key].trades += 1;
    regimePerformance[key].totalPnl += t.pnl;
    if (t.pnl > 0) regimePerformance[key].winRate += 1;
  }
  for (const key of Object.keys(regimePerformance)) {
    const r = regimePerformance[key];
    r.winRate = Math.round((r.winRate / r.trades) * 100 * 100) / 100;
    r.totalPnl = Math.round(r.totalPnl * 100) / 100;
  }

  return {
    initialCapital,
    finalCapital: Math.round(finalCapital * 100) / 100,
    netReturnPct: Math.round(netReturnPct * 100) / 100,
    annualizedReturnPct: Math.round(annualizedReturnPct * 100) / 100,
    benchmarkReturnPct: Math.round(benchmarkReturnPct * 100) / 100,
    alphaPct: Math.round((netReturnPct - benchmarkReturnPct) * 100) / 100,
    beta: computeBeta(returns, benchmarkReturns),
    winRate: Math.round(winRate * 100) / 100,
    totalTrades: trades.length,
    profitFactor: Math.round(profitFactor * 100) / 100,
    maxDrawdownPct: Math.round(maxDrawdown * 100) / 100,
    sharpeRatio: sharpeRatio(returns),
    sortinoRatio: sortinoRatio(returns),
    calmarRatio: calmarRatio(annualizedReturnPct, maxDrawdown),
    expectancy: Math.round(expectancy * 100) / 100,
    avgWin: Math.round(avgWin * 100) / 100,
    avgLoss: Math.round(avgLoss * 100) / 100,
    avgHoldingDays: Math.round(avgHoldingDays * 100) / 100,
    totalCosts: Math.round(totalCosts * 100) / 100,
    exposurePct: Math.round(Math.min(100, Math.max(0, exposurePct)) * 100) / 100,
    avgRMultiple: Math.round(avgRMultiple * 100) / 100,
    maxConsecutiveLosses,
    largestWin: Math.round(largestWin * 100) / 100,
    largestLoss: Math.round(largestLoss * 100) / 100,
    trades,
    equityCurve,
    monthlyReturns,
    regimePerformance,
  };
}
