import { OHLCV } from '../types/market';
import { calculateTrendFactor } from '../factors/trend';
import { calculateMomentumFactor } from '../factors/momentum';
import { calculateVolumeFactor } from '../factors/volume';
import { calculateVolatilityFactor } from '../factors/volatility';
import { calculateBreakoutFactor } from '../factors/breakout';
import { calculateCompositeScore, FactorWeights, DEFAULT_WEIGHTS } from '../trading/scoring';
import { evaluateDecision, PortfolioState } from '../trading/decisions';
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
  } | null = null;

  const trades: TradeRecord[] = [];
  const equityCurve: EquityCurvePoint[] = [];
  const monthlyReturns: Record<string, number> = {};
  const monthlyEquityTracker: Record<string, { start: number; end: number }> = {};

  let tradeIdCounter = 1;

  // Pre-compute ATR once; recalculating inside the bar loop is O(n^2).
  const atrSeries = calculateATR(candles, 14);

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

    // 1. Factor scores & composite
    const trend = calculateTrendFactor(candles, i);
    const momentum = calculateMomentumFactor(candles, i);
    const volume = calculateVolumeFactor(candles, i);
    const volatility = calculateVolatilityFactor(candles, i);
    const breakout = calculateBreakoutFactor(candles, i);

    const compositeScore = calculateCompositeScore(
      {
        trend: trend.score,
        momentum: momentum.score,
        volume: volume.score,
        volatility: volatility.score,
        breakout: breakout.score,
      },
      weights
    );

    const atr = Number.isFinite(atrSeries[i]) ? atrSeries[i] : Math.max(0, candle.high - candle.low);
    const atrPct = candle.close > 0 ? (atr / candle.close) * 100 : 0;

    // 2. Risk gate
    const riskStatus = evaluateRisk(capital, peakCapital, candle.close, candle.close * 0.95, config);

    // 3. Decision
    const decision = evaluateDecision(state, compositeScore, riskStatus.allowedToTrade);

    // 4. Position management
    if (state === 'LONG' && activePosition) {
      // Optional trailing stop ratchets up with the highest close seen.
      if (config.trailingStop) {
        activePosition.peakPrice = Math.max(activePosition.peakPrice, candle.high);
        const trailed = activePosition.peakPrice - stopMult * atr;
        if (trailed > activePosition.stopLoss) {
          activePosition.stopLoss = Math.round(trailed * 100) / 100;
        }
      }

      let exitPrice = 0;
      let exitReason = '';

      if (candle.low <= activePosition.stopLoss) {
        exitPrice = activePosition.stopLoss * (1 - slippage);
        exitReason = 'Stop Loss Hit';
      } else if (candle.high >= activePosition.takeProfit) {
        exitPrice = activePosition.takeProfit * (1 - slippage);
        exitReason = 'Take Profit Hit';
      } else if (decision.decision === 'SELL') {
        exitPrice = candle.open * (1 - slippage);
        exitReason = 'Signal Exit (Score Drop)';
      }

      if (exitReason) {
        const grossProceeds = activePosition.shares * exitPrice;
        const sellCosts = calculateTransactionCosts(grossProceeds, true, costMultiplier);
        const netProceeds = grossProceeds - sellCosts.totalCost;
        const totalInvested = activePosition.shares * activePosition.entryPrice + activePosition.buyCost;
        const pnl = netProceeds - totalInvested;
        const netReturnPct = totalInvested > 0 ? (pnl / totalInvested) * 100 : 0;

        const initialRiskPerShare = Math.max(
          0.0001,
          activePosition.entryPrice - activePosition.initialStop
        );
        const rMultiple = pnl / (initialRiskPerShare * activePosition.shares || 1);

        capital += pnl;

        trades.push({
          id: tradeIdCounter++,
          entryDate: activePosition.entryDate,
          exitDate: dateStr,
          entryPrice: Math.round(activePosition.entryPrice * 100) / 100,
          exitPrice: Math.round(exitPrice * 100) / 100,
          shares: activePosition.shares,
          pnl: Math.round(pnl * 100) / 100,
          netReturnPct: Math.round(netReturnPct * 100) / 100,
          exitReason,
          transactionCosts:
            Math.round((activePosition.buyCost + sellCosts.totalCost) * 100) / 100,
          entryScore: activePosition.entryScore,
          exitScore: compositeScore,
          regime: classifyRegime(atrPct),
          holdingDays: i - activePosition.entryDateIndex,
          rMultiple: Math.round(rMultiple * 100) / 100,
        });

        state = 'FLAT';
        activePosition = null;
      }
    } else if (state === 'FLAT' && decision.decision === 'BUY' && riskStatus.allowedToTrade) {
      const entryPrice = candle.open * (1 + slippage);
      const stopLoss = Math.round((entryPrice - stopMult * atr) * 100) / 100;
      const takeProfit = Math.round((entryPrice + targetMult * atr) * 100) / 100;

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
            entryScore: compositeScore,
            peakPrice: candle.high,
            entryDateIndex: i,
          };
        }
      }
    }

    // Mark equity to market
    let currentPortfolioValue = capital;
    if (state === 'LONG' && activePosition) {
      currentPortfolioValue = capital + activePosition.shares * candle.close;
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
    trades,
    equityCurve,
    monthlyReturns,
    regimePerformance,
  };
}
