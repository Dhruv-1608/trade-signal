'use client';

import React, { useMemo } from 'react';
import {
  Activity,
  BarChart3,
  Gauge,
  Layers,
  Sparkles,
  TrendingUp,
  Wifi,
  WifiOff,
  RefreshCw,
} from 'lucide-react';
import { useApp } from '@/lib/context/AppContext';
import { useMarketData } from '@/lib/hooks/useMarketData';
import { useSymbolParam } from '@/lib/hooks/useSymbolParam';
import { analyzeSeries } from '@/lib/trading/analyze';
import { factorContributions, weightPercentages } from '@/lib/trading/scoring';
import { FactorWeightControls } from '@/components/dashboard/FactorWeightControls';
import { Breadcrumbs } from '@/components/layout/Breadcrumbs';
import { SymbolSearch } from '@/components/ui/SymbolSearch';
import {
  Badge,
  Card,
  MetricGrid,
  PageHeader,
  ProgressBar,
  Reveal,
  ScoreRing,
  Skeleton,
  SymbolErrorState,
} from '@/components/ui';
import { cn, formatPct, scoreTone, toneText } from '@/lib/utils';

interface FactorViewModel {
  key: 'trend' | 'momentum' | 'volume' | 'volatility' | 'breakout';
  name: string;
  shortName: string;
  indicators: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  result: { score: number; details: string; metrics: Record<string, number | string> };
}

export default function FactorsPage() {
  const { state, setWeights, resetWeights, toast } = useApp();
  const { symbol, setSymbol } = useSymbolParam();
  const weights = state.weights;
  const { dataset, loading, live, error, refresh } = useMarketData(symbol, '5y');
  const candles = useMemo(() => dataset?.candles ?? [], [dataset]);

  const snapshot = useMemo(() => {
    if (candles.length < 50) return null;
    return analyzeSeries(candles, candles.length - 1, weights, state.riskConfig);
  }, [candles, weights, state.riskConfig]);

  const factors: FactorViewModel[] = useMemo(() => {
    if (!snapshot) return [];
    return [
      {
        key: 'trend',
        name: 'Factor 1 · Trend Strength',
        shortName: 'Trend',
        indicators: 'EMA 20 · EMA 50 · SMA 200',
        description: 'Measures bullish moving-average alignment and price structure.',
        icon: TrendingUp,
        result: snapshot.factors.trend,
      },
      {
        key: 'momentum',
        name: 'Factor 2 · Momentum',
        shortName: 'Momentum',
        indicators: 'RSI 14 · MACD (12, 26, 9)',
        description: 'Combines RSI positioning with MACD histogram direction.',
        icon: Activity,
        result: snapshot.factors.momentum,
      },
      {
        key: 'volume',
        name: 'Factor 3 · Volume Confirmation',
        shortName: 'Volume',
        indicators: '20-session Avg Volume · RVOL',
        description: 'Confirms participation against the 20-session volume baseline.',
        icon: BarChart3,
        result: snapshot.factors.volume,
      },
      {
        key: 'volatility',
        name: 'Factor 4 · Volatility & Risk',
        shortName: 'Volatility',
        indicators: 'ATR 14 · ATR %',
        description: 'Assesses whether volatility is in a constructive regime for entries.',
        icon: Gauge,
        result: snapshot.factors.volatility,
      },
      {
        key: 'breakout',
        name: 'Factor 5 · Breakout Quality',
        shortName: 'Breakout',
        indicators: '20-Session Resistance · Closing Strength',
        description: 'Experimental factor scoring breakout distance and candle closing strength.',
        icon: Sparkles,
        result: snapshot.factors.breakout,
      },
    ];
  }, [snapshot]);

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

  const pct = useMemo(() => weightPercentages(weights), [weights]);

  if (error && !dataset) {
    return (
      <div className="page-shell">
        <Breadcrumbs items={[{ label: 'Factors' }]} />
        <PageHeader
          eyebrow="Factor engine"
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
      <div className="page-shell">
        <Skeleton className="h-28 w-full" />
        <div className="grid gap-5 lg:grid-cols-3">
          <Skeleton className="h-64 lg:col-span-2" />
          <Skeleton className="h-64" />
        </div>
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  const weakest = factors.reduce((a, b) => (a.result.score <= b.result.score ? a : b));
  const strongest = factors.reduce((a, b) => (a.result.score >= b.result.score ? a : b));
  const averageScore = Math.round(
    factors.reduce((sum, f) => sum + f.result.score, 0) / factors.length
  );

  return (
    <div className="page-shell">
      <Breadcrumbs items={[{ label: 'Factors' }]} />

      <PageHeader
        eyebrow="Factor engine"
        title="Factor Analysis & Indicator Deep Dive"
        description={`Normalized 0–100 scores and underlying indicator metrics for ${symbol}. Every score is derived from transparent, deterministic formulas on daily OHLCV candles.`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <SymbolSearch
              value={symbol}
              selectedName={dataset?.name}
              onSelect={(s) => {
                setSymbol(s);
                toast(`Switched to ${s}`, 'info');
              }}
              compact
            />
            <button
              type="button"
              onClick={() => {
                refresh();
                toast('Refreshing data…', 'info');
              }}
              className="btn-secondary px-3 py-2"
              aria-label="Refresh market data"
            >
              <RefreshCw className={cn('h-4 w-4', loading && 'animate-spin')} />
            </button>
          </div>
        }
      />

      {/* Data provenance */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-y border-border py-2.5 text-[11px] text-muted">
        <span className="flex items-center gap-1.5">
          {live ? (
            <Wifi className="h-3.5 w-3.5 text-positive" />
          ) : (
            <WifiOff className="h-3.5 w-3.5 text-warning" />
          )}
          <span className="font-medium text-body">{dataset?.dataSource}</span>
        </span>
        <span>· {candles.length} sessions</span>
        <span>· as of {snapshot.latestDate}</span>
        <span>· close {snapshot.latestClose}</span>
      </div>

      {/* Overview */}
      <div className="stagger grid grid-cols-1 gap-5 lg:grid-cols-3 lg:items-start">
        <Card className="lg:col-span-2">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
            <div className="flex shrink-0 flex-col items-center">
              <ScoreRing
                value={averageScore}
                tone={scoreTone(averageScore)}
                label="avg score"
                size={128}
                strokeWidth={5}
              />
            </div>
            <div className="flex-1 space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="neutral" className="font-mono">
                  {symbol}
                </Badge>
                <Badge tone={snapshot.dailyChangePct >= 0 ? 'positive' : 'negative'}>
                  {formatPct(snapshot.dailyChangePct)} today
                </Badge>
                <span className="text-[11.5px] text-muted">As of {snapshot.latestDate}</span>
              </div>
              <div className="grid grid-cols-1 gap-px overflow-hidden rounded-lg border border-border bg-border text-[13px] sm:grid-cols-2">
                <div className="bg-surface px-3.5 py-3">
                  <span className="block text-[10px] font-medium uppercase tracking-[0.12em] text-muted">
                    Strongest factor
                  </span>
                  <span className="mt-1 flex items-center gap-2 font-medium text-foreground">
                    {strongest.shortName}
                    <span className={cn('data-value font-semibold', toneText[scoreTone(strongest.result.score)])}>
                      {strongest.result.score}
                    </span>
                  </span>
                </div>
                <div className="bg-surface px-3.5 py-3">
                  <span className="block text-[10px] font-medium uppercase tracking-[0.12em] text-muted">
                    Weakest factor
                  </span>
                  <span className="mt-1 flex items-center gap-2 font-medium text-foreground">
                    {weakest.shortName}
                    <span className={cn('data-value font-semibold', toneText[scoreTone(weakest.result.score)])}>
                      {weakest.result.score}
                    </span>
                  </span>
                </div>
              </div>
            </div>
          </div>
        </Card>

        <Card>
          <div className="flex items-center justify-between border-b border-border pb-3">
            <span className="section-title">Score distribution</span>
            <Layers className="h-3.5 w-3.5 text-muted" />
          </div>
          <div className="mt-4 space-y-3.5">
            {factors.map((f) => {
              const tone = scoreTone(f.result.score);
              return (
                <div key={f.key}>
                  <div className="mb-2 flex items-center justify-between text-[12px]">
                    <span className="text-body">{f.shortName}</span>
                    <span className="flex items-center gap-2">
                      {contributions && (
                        <span className="data-value text-[10.5px] text-muted">
                          {contributions[f.key].toFixed(1)} pts
                        </span>
                      )}
                      <span className={cn('data-value font-semibold', toneText[tone])}>
                        {f.result.score}
                      </span>
                    </span>
                  </div>
                  <ProgressBar value={f.result.score} tone={tone} />
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      {/* Weight controls */}
      <FactorWeightControls weights={weights} onChange={setWeights} onReset={resetWeights} />

      {/* Detailed factor cards */}
      <div className="space-y-5">
        {factors.map((factor, i) => {
          const Icon = factor.icon;
          const tone = scoreTone(factor.result.score);
          return (
            <Reveal key={factor.key} delay={i * 60}>
            <Card className="overflow-hidden p-0 transition-colors hover:border-border-strong">
              <div className="grid grid-cols-1 lg:grid-cols-12">
                <div className="flex flex-col justify-between gap-5 border-b border-border p-5 sm:p-6 lg:col-span-4 lg:border-b-0 lg:border-r">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border text-muted">
                        <Icon className="h-4 w-4" />
                      </div>
                      <Badge tone="neutral">Weight {pct[factor.key]}%</Badge>
                    </div>
                    <h3 className="mt-4 text-[17px] font-semibold text-foreground">{factor.name}</h3>
                    <p className="mt-1 text-[11px] text-muted">{factor.indicators}</p>
                    <p className="mt-3 text-[13px] leading-relaxed text-body">
                      {factor.description}
                    </p>
                  </div>

                  <div>
                    <div className="flex items-baseline gap-2">
                      <span className={cn('data-value text-[34px] font-semibold leading-none', toneText[tone])}>
                        {factor.result.score}
                      </span>
                      <span className="text-[11px] text-muted">/ 100</span>
                      {contributions && (
                        <span className="ml-auto text-[11px] text-muted">
                          contributes {contributions[factor.key].toFixed(1)} pts
                        </span>
                      )}
                    </div>
                    <ProgressBar value={factor.result.score} tone={tone} className="mt-3" />
                  </div>
                </div>

                <div className="flex flex-col justify-between gap-5 p-5 sm:p-6 lg:col-span-8">
                  <div>
                    <span className="section-title">Engine explanation</span>
                    <p className="mt-2 text-[13px] leading-relaxed text-body">
                      {factor.result.details}
                    </p>
                  </div>

                  <div>
                    <span className="section-title mb-2 block">Calculated metrics</span>
                    <MetricGrid metrics={factor.result.metrics} />
                  </div>
                </div>
              </div>
            </Card>
            </Reveal>
          );
        })}
      </div>
    </div>
  );
}
