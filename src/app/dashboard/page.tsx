'use client';

import React, { useState, useMemo, useEffect } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  CircleDot,
  Gauge,
  Layers,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { getSupportedSymbols, loadStockDataset } from '@/lib/market/loader';
import { calculateTrendFactor } from '@/lib/factors/trend';
import { calculateMomentumFactor } from '@/lib/factors/momentum';
import { calculateVolumeFactor } from '@/lib/factors/volume';
import { calculateVolatilityFactor } from '@/lib/factors/volatility';
import { calculateBreakoutFactor } from '@/lib/factors/breakout';
import { calculateCompositeScore, DEFAULT_WEIGHTS } from '@/lib/trading/scoring';
import { evaluateDecision } from '@/lib/trading/decisions';
import { evaluateRisk, DEFAULT_RISK_CONFIG } from '@/lib/trading/risk';
import { runBacktestSimulation } from '@/lib/backtest/engine';
import { fetchLiveStockData } from '@/lib/market/api';
import { TradeChart } from '@/components/charts/TradeChart';
import {
  Badge,
  Card,
  PageHeader,
  ProgressBar,
  ScoreRing,
  SectionHeading,
  StatCard,
  SymbolSelect,
} from '@/components/ui';
import {
  cn,
  formatINR,
  formatPct,
  pnlTone,
  scoreTone,
  toneText,
  Tone,
} from '@/lib/utils';

const FACTOR_META: Array<{
  key: 'trend' | 'momentum' | 'volume' | 'volatility' | 'breakout';
  name: string;
  weight: number;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { key: 'trend', name: 'Trend Strength', weight: 25, icon: TrendingUp },
  { key: 'momentum', name: 'Momentum', weight: 20, icon: Activity },
  { key: 'volume', name: 'Volume Confirmation', weight: 20, icon: BarChart3 },
  { key: 'volatility', name: 'Volatility & Risk', weight: 15, icon: Gauge },
  { key: 'breakout', name: 'Breakout Quality', weight: 20, icon: Sparkles },
];

export default function DashboardPage() {
  const symbols = getSupportedSymbols();
  const [selectedSymbol, setSelectedSymbol] = useState(symbols[0]);
  const [liveData, setLiveData] = useState<{ dataSource: string } | null>(null);

  const dataset = useMemo(() => loadStockDataset(selectedSymbol), [selectedSymbol]);

  // Attempt a live quote feed; failure is non-fatal and simply falls back to the
  // bundled historical dataset.
  useEffect(() => {
    let cancelled = false;
    fetchLiveStockData(selectedSymbol)
      .then((res) => {
        if (!cancelled && res?.candles?.length) {
          setLiveData({ dataSource: 'TwelveData (live feed)' });
        }
      })
      .catch(() => {
        if (!cancelled) setLiveData(null);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedSymbol]);

  const latestIndex = dataset.candles.length - 1;
  const latestCandle = dataset.candles[latestIndex];
  const prevCandle = dataset.candles[Math.max(0, latestIndex - 1)];
  const dailyChangePct =
    prevCandle && prevCandle.close > 0
      ? ((latestCandle.close - prevCandle.close) / prevCandle.close) * 100
      : 0;

  const trend = useMemo(() => calculateTrendFactor(dataset.candles, latestIndex), [dataset, latestIndex]);
  const momentum = useMemo(() => calculateMomentumFactor(dataset.candles, latestIndex), [dataset, latestIndex]);
  const volume = useMemo(() => calculateVolumeFactor(dataset.candles, latestIndex), [dataset, latestIndex]);
  const volatility = useMemo(() => calculateVolatilityFactor(dataset.candles, latestIndex), [dataset, latestIndex]);
  const breakout = useMemo(() => calculateBreakoutFactor(dataset.candles, latestIndex), [dataset, latestIndex]);

  const backtest = useMemo(
    () => runBacktestSimulation(dataset.candles, DEFAULT_WEIGHTS, DEFAULT_RISK_CONFIG),
    [dataset]
  );

  const factorResults = useMemo(
    () => ({ trend, momentum, volume, volatility, breakout }),
    [trend, momentum, volume, volatility, breakout]
  );

  const compositeScore = useMemo(
    () =>
      calculateCompositeScore(
        {
          trend: trend.score,
          momentum: momentum.score,
          volume: volume.score,
          volatility: volatility.score,
          breakout: breakout.score,
        },
        DEFAULT_WEIGHTS
      ),
    [trend, momentum, volume, volatility, breakout]
  );

  const riskStatus = useMemo(
    () =>
      evaluateRisk(
        DEFAULT_RISK_CONFIG.initialCapital,
        DEFAULT_RISK_CONFIG.initialCapital,
        latestCandle.close,
        latestCandle.close * 0.95,
        DEFAULT_RISK_CONFIG
      ),
    [latestCandle]
  );

  const decision = useMemo(
    () => evaluateDecision('FLAT', compositeScore, riskStatus.allowedToTrade),
    [compositeScore, riskStatus]
  );

  const compositeTone: Tone = scoreTone(compositeScore);

  const decisionTone: Tone =
    decision.decision === 'BUY'
      ? 'positive'
      : decision.decision === 'SELL'
      ? 'negative'
      : decision.decision === 'HOLD'
      ? 'primary'
      : 'warning';

  const decisionAccent: Record<Tone, string> = {
    positive: 'border-positive/30 bg-positive/[0.07]',
    negative: 'border-negative/30 bg-negative/[0.07]',
    warning: 'border-warning/30 bg-warning/[0.07]',
    neutral: 'border-border bg-white/[0.02]',
    primary: 'border-primary/30 bg-primary/[0.07]',
    accent: 'border-accent/30 bg-accent/[0.07]',
  };

  return (
    <div className="mx-auto max-w-7xl space-y-7 px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <PageHeader
        eyebrow="Decision console"
        title={
          <span className="flex flex-wrap items-center gap-3">
            {dataset.name}
            <Badge tone="primary" className="text-[11px]">
              {dataset.exchange}: {dataset.symbol}
            </Badge>
          </span>
        }
        description={`Snapshot as of ${latestCandle.date}. All scores are computed deterministically from daily OHLCV candles.`}
        actions={<SymbolSelect symbols={symbols} value={selectedSymbol} onChange={setSelectedSymbol} />}
      />

      {/* Top overview row */}
      <div className="stagger grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Composite score ring */}
        <Card className="lg:col-span-4">
          <div className="flex items-center justify-between">
            <span className="section-title">Composite Score</span>
            <Badge tone={compositeTone} dot>
              {compositeScore >= 70 ? 'Buy zone' : compositeScore >= 45 ? 'Neutral zone' : 'Exit zone'}
            </Badge>
          </div>
          <div className="mt-5 flex flex-col items-center">
            <ScoreRing value={compositeScore} tone={compositeTone} label="of 100" size={148} />
            <div className="mt-5 w-full space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted">BUY threshold</span>
                <span className="data-value font-semibold text-positive">≥ 70</span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted">Exit threshold</span>
                <span className="data-value font-semibold text-negative">{'< 45'}</span>
              </div>
            </div>
          </div>
        </Card>

        {/* Decision + risk */}
        <div className="grid gap-5 lg:col-span-8 lg:grid-cols-2">
          {/* Decision */}
          <div
            className={cn(
              'relative overflow-hidden rounded-2xl border p-5 shadow-card sm:p-6',
              decisionAccent[decisionTone]
            )}
          >
            <div className="flex items-center justify-between">
              <span className="section-title">Trading Decision</span>
              <CircleDot className={cn('h-4 w-4', toneText[decisionTone])} />
            </div>
            <div className="mt-4">
              <div
                className={cn(
                  'text-4xl font-extrabold tracking-tight sm:text-5xl',
                  toneText[decisionTone]
                )}
              >
                {decision.decision}
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-muted">
                <span className="rounded-md border border-border bg-background/60 px-2 py-1">
                  Portfolio state:{' '}
                  <span className="font-semibold text-white">{decision.state}</span>
                </span>
                <span className="rounded-md border border-border bg-background/60 px-2 py-1">
                  Score: <span className="data-value font-semibold text-white">{compositeScore}</span>
                </span>
              </div>
            </div>
            <p className="mt-4 border-t border-border/70 pt-4 text-xs leading-relaxed text-slate-300">
              {decision.explanation}
            </p>
          </div>

          {/* Risk status */}
          <div className="flex flex-col gap-5">
            <Card className="flex-1">
              <div className="flex items-center justify-between">
                <span className="section-title">Risk Gate</span>
                {riskStatus.allowedToTrade ? (
                  <Badge tone="positive" dot>
                    Passed
                  </Badge>
                ) : (
                  <Badge tone="negative" dot>
                    Blocked
                  </Badge>
                )}
              </div>
              <div className="mt-4 flex items-center gap-3">
                <div
                  className={cn(
                    'flex h-10 w-10 items-center justify-center rounded-xl border',
                    riskStatus.allowedToTrade
                      ? 'border-positive/25 bg-positive/10 text-positive'
                      : 'border-negative/25 bg-negative/10 text-negative'
                  )}
                >
                  {riskStatus.allowedToTrade ? (
                    <ShieldCheck className="h-5 w-5" />
                  ) : (
                    <AlertTriangle className="h-5 w-5" />
                  )}
                </div>
                <div>
                  <div className="text-sm font-bold text-white">
                    {riskStatus.allowedToTrade ? 'Risk checks passed' : 'Risk limit active'}
                  </div>
                  <p className="mt-0.5 text-xs text-muted">{riskStatus.reason}</p>
                </div>
              </div>
            </Card>

            {/* Price snapshot */}
            <Card>
              <div className="flex items-center justify-between">
                <span className="section-title">Latest Close</span>
                <Badge tone={pnlTone(dailyChangePct)}>
                  {dailyChangePct >= 0 ? (
                    <ArrowUpRight className="h-3 w-3" />
                  ) : (
                    <ArrowDownRight className="h-3 w-3" />
                  )}
                  {formatPct(dailyChangePct)}
                </Badge>
              </div>
              <div className="mt-2.5 flex items-baseline justify-between gap-3">
                <span className="data-value text-2xl font-extrabold text-white">
                  {formatINR(latestCandle.close, 2)}
                </span>
                <span className="text-[11px] text-muted">
                  Vol {latestCandle.volume.toLocaleString('en-IN')}
                </span>
              </div>
              {liveData && (
                <p className="mt-2 flex items-center gap-1.5 text-[11px] text-positive">
                  <span className="h-1.5 w-1.5 animate-pulse-soft rounded-full bg-positive" />
                  {liveData.dataSource}
                </p>
              )}
            </Card>
          </div>
        </div>
      </div>

      {/* Chart */}
      <TradeChart candles={dataset.candles} trades={backtest.trades} />

      {/* Five factor breakdown */}
      <section className="space-y-4">
        <SectionHeading
          eyebrow="Normalized 0–100 scoring"
          title="Five Factor Breakdown"
          description="Each factor is scored independently before being combined using the default weights."
          icon={<Layers className="h-5 w-5 text-primary-light" />}
        />
        <div className="stagger grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {FACTOR_META.map((factor) => {
            const result = factorResults[factor.key];
            const tone = scoreTone(result.score);
            const Icon = factor.icon;
            return (
              <div
                key={factor.key}
                className="card group flex flex-col justify-between p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-border-strong"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface text-primary-light">
                      <Icon className="h-4 w-4" />
                    </div>
                    <span className="rounded-md bg-background px-1.5 py-0.5 text-[10px] font-semibold text-muted">
                      {factor.weight}%
                    </span>
                  </div>
                  <h3 className="mt-3 text-xs font-semibold uppercase tracking-wide text-muted">
                    {factor.name}
                  </h3>
                  <div className={cn('data-value mt-1.5 text-3xl font-extrabold', toneText[tone])}>
                    {result.score}
                  </div>
                </div>
                <div className="mt-4 space-y-2">
                  <ProgressBar value={result.score} tone={tone} />
                  <p className="line-clamp-3 text-[11px] leading-relaxed text-muted">
                    {result.details}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Backtest snapshot */}
      <section className="space-y-4">
        <SectionHeading
          eyebrow="Historical simulation"
          title="Backtest Snapshot"
          description={`Event-driven simulation over ${dataset.candles.length} sessions with realistic NSE costs.`}
          icon={<BarChart3 className="h-5 w-5 text-primary-light" />}
        />
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatCard
            label="Net Return"
            value={formatPct(backtest.netReturnPct)}
            tone={pnlTone(backtest.netReturnPct)}
            sub={`Final capital ${formatINR(backtest.finalCapital)}`}
            icon={<TrendingUp className="h-5 w-5" />}
          />
          <StatCard
            label="Win Rate"
            value={`${backtest.winRate}%`}
            sub={`${backtest.totalTrades} trades executed`}
            tone="primary"
            icon={<Activity className="h-5 w-5" />}
          />
          <StatCard
            label="Max Drawdown"
            value={`${backtest.maxDrawdownPct}%`}
            tone="negative"
            sub="Circuit breaker at 10%"
            icon={<AlertTriangle className="h-5 w-5" />}
          />
          <StatCard
            label="Profit Factor"
            value={backtest.profitFactor}
            tone="positive"
            sub={`Sharpe ${backtest.sharpeRatio}`}
            icon={<Gauge className="h-5 w-5" />}
          />
        </div>
      </section>
    </div>
  );
}
