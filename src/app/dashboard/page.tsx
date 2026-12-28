'use client';

import React, { useMemo } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  CircleDot,
  Gauge,
  Layers,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { useApp } from '@/lib/context/AppContext';
import { useMarketData } from '@/lib/hooks/useMarketData';
import { useSymbolParam } from '@/lib/hooks/useSymbolParam';
import { useScan } from '@/lib/hooks/useScan';
import { useCompositeHistory } from '@/lib/hooks/useCompositeHistory';
import { getUniverse, getUniverseEntry } from '@/lib/market/universe';
import { analyzeSeries } from '@/lib/trading/analyze';
import { runBacktestSimulation } from '@/lib/backtest/engine';
import { factorContributions } from '@/lib/trading/scoring';
import { TradeChart } from '@/components/charts/TradeChart';
import { Sparkline } from '@/components/charts/Sparkline';
import { ScanTable } from '@/components/dashboard/ScanTable';
import { FactorWeightControls } from '@/components/dashboard/FactorWeightControls';
import { Watchlist } from '@/components/dashboard/Watchlist';
import { Breadcrumbs } from '@/components/layout/Breadcrumbs';
import { SymbolSearch } from '@/components/ui/SymbolSearch';
import {
  Badge,
  Card,
  PageHeader,
  ProgressBar,
  ScoreRing,
  SectionHeading,
  StatCard,
  Skeleton,
  SymbolErrorState,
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
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { key: 'trend', name: 'Trend Strength', icon: TrendingUp },
  { key: 'momentum', name: 'Momentum', icon: Activity },
  { key: 'volume', name: 'Volume Confirmation', icon: BarChart3 },
  { key: 'volatility', name: 'Volatility & Risk', icon: Gauge },
  { key: 'breakout', name: 'Breakout Quality', icon: Sparkles },
];

const DECISION_ACCENT: Record<Tone, string> = {
  positive: 'border-positive/30 bg-positive/[0.07]',
  negative: 'border-negative/30 bg-negative/[0.07]',
  warning: 'border-warning/30 bg-warning/[0.07]',
  neutral: 'border-border bg-white/[0.02]',
  primary: 'border-primary/30 bg-primary/[0.07]',
  accent: 'border-accent/30 bg-accent/[0.07]',
};

export default function DashboardPage() {
  const { state, setWeights, resetWeights, toast } = useApp();
  const { symbol, setSymbol } = useSymbolParam();
  const weights = state.weights;

  const entry = getUniverseEntry(symbol);

  const { dataset, loading, live, cached, fetchedAt, refresh, error } = useMarketData(symbol, '5y');
  const scan = useScan(false);

  const candles = dataset?.candles ?? [];

  const snapshot = useMemo(() => {
    if (candles.length < 50) return null;
    return analyzeSeries(candles, candles.length - 1, weights, state.riskConfig);
  }, [candles, weights, state.riskConfig]);

  const backtest = useMemo(() => {
    if (candles.length < 220) return null;
    return runBacktestSimulation(candles, weights, state.riskConfig);
  }, [candles, weights, state.riskConfig]);

  const history = useCompositeHistory(candles, weights, 60);

  const contributions = useMemo(() => {
    if (!snapshot) return null;
    return factorContributions(
      {
        trend: snapshot.factors.trend.score,
        momentum: snapshot.factors.momentum.score,
        volume: snapshot.factors.volume.score,
        volatility: snapshot.factors.volatility.score,
        breakout: snapshot.factors.breakout.score,
      },
      weights
    );
  }, [snapshot, weights]);

  const handleSelectSymbol = (next: string) => {
    setSymbol(next);
    toast(`Switched to ${next}`, 'info');
  };

  const handleRefresh = () => {
    refresh();
    scan.refresh();
    toast('Refreshing market data…', 'info');
  };

  if (error && !dataset) {
    return (
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        <Breadcrumbs items={[{ label: 'Dashboard' }]} />
        <PageHeader
          eyebrow="Decision console"
          title={symbol}
          description="Could not resolve this symbol."
          actions={
            <SymbolSearch
              value={symbol}
              onSelect={(s) => {
                setSymbol(s);
                toast(`Switched to ${s}`, 'info');
              }}
              compact
            />
          }
        />
        <SymbolErrorState symbol={symbol} message={error} onRetry={refresh} />
      </div>
    );
  }

  if (!snapshot) {
    return (
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        <Skeleton className="h-28 w-full" />
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <Skeleton className="h-72 lg:col-span-4" />
          <Skeleton className="h-72 lg:col-span-8" />
        </div>
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  const compositeTone: Tone = scoreTone(snapshot.compositeScore);
  const decisionTone: Tone =
    snapshot.decision.decision === 'BUY'
      ? 'positive'
      : snapshot.decision.decision === 'SELL'
      ? 'negative'
      : snapshot.decision.decision === 'HOLD'
      ? 'primary'
      : 'warning';

  const historyValues = history.map((h) => h.score);
  const scoreDelta =
    historyValues.length >= 2
      ? historyValues[historyValues.length - 1] - historyValues[0]
      : 0;

  return (
    <div className="mx-auto max-w-7xl space-y-7 px-4 py-8 sm:px-6 lg:px-8">
      <Breadcrumbs items={[{ label: 'Dashboard' }]} />

      {/* Header */}
      <PageHeader
        eyebrow="Decision console"
        title={
          <span className="flex flex-wrap items-center gap-3">
            {dataset?.name ?? symbol}
            <Badge tone="primary" className="text-[11px]">
              NSE: {symbol}
            </Badge>
            {live ? (
              <Badge tone="positive" dot>
                Live data
              </Badge>
            ) : (
              <Badge tone="warning" dot>
                Simulated fallback
              </Badge>
            )}
          </span>
        }
        description={`Snapshot as of ${snapshot.latestDate} · ${candles.length} sessions loaded${entry ? ` · ${entry.sector}` : ''}. All scores are computed deterministically from daily OHLCV candles.`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <SymbolSearch
              value={symbol}
              selectedName={dataset?.name}
              onSelect={handleSelectSymbol}
              compact
            />
            <button
              type="button"
              onClick={handleRefresh}
              className="btn-secondary px-3 py-2"
              aria-label="Refresh market data"
            >
              <RefreshCw className={cn('h-4 w-4', loading && 'animate-spin')} />
            </button>
          </div>
        }
      />

      <Watchlist />

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-warning/25 bg-warning/10 px-4 py-3 text-xs text-warning">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          Live data unavailable ({error}). Showing the deterministic simulated dataset instead —
          numbers are illustrative, not real market data.
        </div>
      )}

      {/* Data provenance strip */}
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 rounded-xl border border-border bg-surface/60 px-4 py-3 text-[11px] text-muted">
        <span className="flex items-center gap-1.5">
          {live ? (
            <Wifi className="h-3.5 w-3.5 text-positive" />
          ) : (
            <WifiOff className="h-3.5 w-3.5 text-warning" />
          )}
          <span className="font-medium text-body">{dataset?.dataSource}</span>
        </span>
        {cached && <span>· served from cache</span>}
        <span>· {dataset?.adjustmentMethodology}</span>
        {fetchedAt && <span>· fetched {new Date(fetchedAt).toLocaleTimeString()}</span>}
      </div>

      {/* Top overview row */}
      <div className="stagger grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Composite score */}
        <Card className="lg:col-span-4">
          <div className="flex items-center justify-between">
            <span className="section-title">Composite Score</span>
            <Badge tone={compositeTone} dot>
              {snapshot.compositeScore >= 70
                ? 'Buy zone'
                : snapshot.compositeScore >= 45
                ? 'Neutral zone'
                : 'Exit zone'}
            </Badge>
          </div>

          <div className="mt-5 flex flex-col items-center">
            <ScoreRing
              value={snapshot.compositeScore}
              tone={compositeTone}
              label="of 100"
              size={148}
            />

            {/* Score history sparkline */}
            {historyValues.length > 1 && (
              <div className="mt-5 w-full rounded-xl border border-border bg-surface px-3.5 py-3">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-muted">
                    60-session score trend
                  </span>
                  <span
                    className={cn(
                      'data-value text-[11px] font-semibold',
                      scoreDelta >= 0 ? 'text-positive' : 'text-negative'
                    )}
                  >
                    {scoreDelta >= 0 ? '+' : ''}
                    {scoreDelta.toFixed(1)}
                  </span>
                </div>
                <div className="mt-2">
                  <Sparkline
                    values={historyValues}
                    width={220}
                    height={40}
                    tone={scoreDelta >= 0 ? 'positive' : 'negative'}
                    className="w-full"
                    ariaLabel="Composite score over the last 60 sessions"
                  />
                </div>
              </div>
            )}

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
              DECISION_ACCENT[decisionTone]
            )}
          >
            <div className="flex items-center justify-between">
              <span className="section-title">Trading Decision</span>
              <CircleDot className={cn('h-4 w-4', toneText[decisionTone])} />
            </div>
            {/* Announce decision changes to screen readers. */}
            <span className="sr-only" role="status" aria-live="polite" aria-atomic="true">
              {`${symbol} decision: ${snapshot.decision.decision}, composite score ${snapshot.compositeScore} of 100, portfolio state ${snapshot.decision.state}.`}
            </span>
            <div className="mt-4">
              <div
                className={cn(
                  'text-4xl font-extrabold tracking-tight sm:text-5xl',
                  toneText[decisionTone]
                )}
              >
                {snapshot.decision.decision}
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-muted">
                <span className="rounded-md border border-border bg-background/60 px-2 py-1">
                  State: <span className="font-semibold text-foreground">{snapshot.decision.state}</span>
                </span>
                <span className="rounded-md border border-border bg-background/60 px-2 py-1">
                  Score:{' '}
                  <span className="data-value font-semibold text-foreground">
                    {snapshot.compositeScore}
                  </span>
                </span>
              </div>
            </div>
            <p className="mt-4 border-t border-border/70 pt-4 text-xs leading-relaxed text-body">
              {snapshot.decision.explanation}
            </p>
          </div>

          {/* Risk status + price snapshot */}
          <div className="flex flex-col gap-5">
            <Card className="flex-1">
              <div className="flex items-center justify-between">
                <span className="section-title">Risk Gate</span>
                {snapshot.riskStatus.allowedToTrade ? (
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
                    snapshot.riskStatus.allowedToTrade
                      ? 'border-positive/25 bg-positive/10 text-positive'
                      : 'border-negative/25 bg-negative/10 text-negative'
                  )}
                >
                  {snapshot.riskStatus.allowedToTrade ? (
                    <ShieldCheck className="h-5 w-5" />
                  ) : (
                    <AlertTriangle className="h-5 w-5" />
                  )}
                </div>
                <div>
                  <div className="text-sm font-bold text-foreground">
                    {snapshot.riskStatus.allowedToTrade
                      ? 'Risk checks passed'
                      : 'Risk limit active'}
                  </div>
                  <p className="mt-0.5 text-xs text-muted">{snapshot.riskStatus.reason}</p>
                </div>
              </div>
              {snapshot.riskStatus.allowedToTrade && (
                <div className="mt-4 grid grid-cols-3 gap-px overflow-hidden rounded-xl border border-border bg-border text-center">
                  <div className="bg-surface px-2 py-2.5">
                    <span className="block text-[10px] uppercase tracking-wider text-muted">
                      Shares
                    </span>
                    <span className="data-value mt-0.5 block text-sm font-bold text-foreground">
                      {snapshot.riskStatus.positionSize}
                    </span>
                  </div>
                  <div className="bg-surface px-2 py-2.5">
                    <span className="block text-[10px] uppercase tracking-wider text-muted">
                      Stop
                    </span>
                    <span className="data-value mt-0.5 block text-sm font-bold text-negative">
                      {formatINR(snapshot.strategyPlan.stopLoss, 2)}
                    </span>
                  </div>
                  <div className="bg-surface px-2 py-2.5">
                    <span className="block text-[10px] uppercase tracking-wider text-muted">
                      Target
                    </span>
                    <span className="data-value mt-0.5 block text-sm font-bold text-positive">
                      {formatINR(snapshot.strategyPlan.takeProfit, 2)}
                    </span>
                  </div>
                </div>
              )}
            </Card>

            <Card>
              <div className="flex items-center justify-between">
                <span className="section-title">Latest Close</span>
                <Badge tone={pnlTone(snapshot.dailyChangePct)}>
                  {snapshot.dailyChangePct >= 0 ? (
                    <ArrowUpRight className="h-3 w-3" />
                  ) : (
                    <ArrowDownRight className="h-3 w-3" />
                  )}
                  {formatPct(snapshot.dailyChangePct)}
                </Badge>
              </div>
              <div className="mt-2.5 flex items-baseline justify-between gap-3">
                <span className="data-value text-2xl font-extrabold text-foreground">
                  {formatINR(snapshot.latestClose, 2)}
                </span>
                <span className="text-[11px] text-muted">
                  ATR {snapshot.strategyPlan.atr}
                </span>
              </div>
            </Card>
          </div>
        </div>
      </div>

      {/* Chart */}
      <TradeChart candles={candles} trades={backtest?.trades ?? []} />

      {/* Five factor breakdown */}
      <section className="space-y-4">
        <SectionHeading
          eyebrow="Normalized 0–100 scoring"
          title="Five Factor Breakdown"
          description="Each factor is scored independently, then combined using your configured weights."
          icon={<Layers className="h-5 w-5 text-primary-light" />}
        />
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-4">
          <div className="stagger grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-3 lg:grid-cols-2 xl:grid-cols-5">
            {FACTOR_META.map((factor) => {
              const result = snapshot.factors[factor.key];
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
                      {contributions && (
                        <span
                          className="rounded-md bg-background px-1.5 py-0.5 text-[10px] font-semibold text-muted"
                          title="Contribution to composite score"
                        >
                          +{contributions[factor.key].toFixed(1)} pts
                        </span>
                      )}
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

          {/* Weight controls */}
          <FactorWeightControls
            weights={weights}
            onChange={setWeights}
            onReset={resetWeights}
            className="lg:col-span-1"
          />
        </div>
      </section>

      {/* Backtest snapshot */}
      {backtest && (
        <section className="space-y-4">
          <SectionHeading
            eyebrow="Historical simulation"
            title="Backtest Snapshot"
            description={`Event-driven simulation over ${candles.length} sessions with realistic NSE costs.`}
            icon={<BarChart3 className="h-5 w-5 text-primary-light" />}
          />
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <StatCard
              label="Net Return"
              value={formatPct(backtest.netReturnPct)}
              tone={pnlTone(backtest.netReturnPct)}
              sub={`vs benchmark ${formatPct(backtest.benchmarkReturnPct)}`}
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
              label="Sharpe Ratio"
              value={backtest.sharpeRatio}
              tone={backtest.sharpeRatio >= 1 ? 'positive' : 'warning'}
              sub={`Sortino ${backtest.sortinoRatio}`}
              icon={<Gauge className="h-5 w-5" />}
            />
          </div>
        </section>
      )}

      {/* Universe scan */}
      <ScanTable
        rows={scan.rows}
        loading={scan.loading}
        error={scan.error}
        selectedSymbol={symbol}
        onSelect={handleSelectSymbol}
        onRefresh={scan.refresh}
        scannedAt={scan.scannedAt}
        liveCount={scan.liveCount}
        total={scan.total}
      />
    </div>
  );
}
