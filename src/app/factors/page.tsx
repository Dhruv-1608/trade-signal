'use client';

import React, { useMemo, useState } from 'react';
import {
  Activity,
  BarChart3,
  Gauge,
  Layers,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { getSupportedSymbols, loadStockDataset } from '@/lib/market/loader';
import { calculateTrendFactor } from '@/lib/factors/trend';
import { calculateMomentumFactor } from '@/lib/factors/momentum';
import { calculateVolumeFactor } from '@/lib/factors/volume';
import { calculateVolatilityFactor } from '@/lib/factors/volatility';
import { calculateBreakoutFactor } from '@/lib/factors/breakout';
import {
  Badge,
  Card,
  MetricGrid,
  PageHeader,
  ProgressBar,
  ScoreRing,
  SymbolSelect,
} from '@/components/ui';
import { cn, formatPct, scoreTone, toneText } from '@/lib/utils';

interface FactorViewModel {
  key: string;
  name: string;
  shortName: string;
  weight: number;
  indicators: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  result: { score: number; details: string; metrics: Record<string, number | string> };
}

export default function FactorsPage() {
  const symbols = getSupportedSymbols();
  const [selectedSymbol, setSelectedSymbol] = useState(symbols[0]);
  const dataset = useMemo(() => loadStockDataset(selectedSymbol), [selectedSymbol]);
  const latestIndex = dataset.candles.length - 1;
  const latestCandle = dataset.candles[latestIndex];

  const trend = useMemo(() => calculateTrendFactor(dataset.candles, latestIndex), [dataset, latestIndex]);
  const momentum = useMemo(() => calculateMomentumFactor(dataset.candles, latestIndex), [dataset, latestIndex]);
  const volume = useMemo(() => calculateVolumeFactor(dataset.candles, latestIndex), [dataset, latestIndex]);
  const volatility = useMemo(() => calculateVolatilityFactor(dataset.candles, latestIndex), [dataset, latestIndex]);
  const breakout = useMemo(() => calculateBreakoutFactor(dataset.candles, latestIndex), [dataset, latestIndex]);

  const factors: FactorViewModel[] = [
    {
      key: 'trend',
      name: 'Factor 1 · Trend Strength',
      shortName: 'Trend',
      weight: 25,
      indicators: 'EMA 20 · EMA 50 · SMA 200',
      description: 'Measures the degree of bullish moving-average alignment and price structure.',
      icon: TrendingUp,
      result: trend,
    },
    {
      key: 'momentum',
      name: 'Factor 2 · Momentum',
      shortName: 'Momentum',
      weight: 20,
      indicators: 'RSI 14 · MACD (12, 26, 9)',
      description: 'Combines RSI positioning with MACD histogram direction for momentum confirmation.',
      icon: Activity,
      result: momentum,
    },
    {
      key: 'volume',
      name: 'Factor 3 · Volume Confirmation',
      shortName: 'Volume',
      weight: 20,
      indicators: '20-session Avg Volume · RVOL',
      description: 'Confirms participation by comparing current volume against its 20-session baseline.',
      icon: BarChart3,
      result: volume,
    },
    {
      key: 'volatility',
      name: 'Factor 4 · Volatility & Risk',
      shortName: 'Volatility',
      weight: 15,
      indicators: 'ATR 14 · ATR %',
      description: 'Assesses whether volatility is in a constructive regime for risk-adjusted entries.',
      icon: Gauge,
      result: volatility,
    },
    {
      key: 'breakout',
      name: 'Factor 5 · Breakout Quality',
      shortName: 'Breakout',
      weight: 20,
      indicators: '20-Session Resistance · Closing Strength',
      description: 'Experimental factor scoring breakout distance above resistance and candle close strength.',
      icon: Sparkles,
      result: breakout,
    },
  ];

  const weakest = factors.reduce((a, b) => (a.result.score <= b.result.score ? a : b));
  const strongest = factors.reduce((a, b) => (a.result.score >= b.result.score ? a : b));
  const averageScore = Math.round(
    factors.reduce((sum, f) => sum + f.result.score, 0) / factors.length
  );

  const prevCandle = dataset.candles[Math.max(0, latestIndex - 1)];
  const dailyChangePct =
    prevCandle && prevCandle.close > 0
      ? ((latestCandle.close - prevCandle.close) / prevCandle.close) * 100
      : 0;

  return (
    <div className="mx-auto max-w-7xl space-y-7 px-4 py-8 sm:px-6 lg:px-8">
      <PageHeader
        eyebrow="Factor engine"
        title="Factor Analysis & Indicator Deep Dive"
        description={`Examine normalized 0–100 scores and the underlying indicator metrics for ${selectedSymbol}. Every score is derived from transparent, deterministic formulas.`}
        actions={<SymbolSelect symbols={symbols} value={selectedSymbol} onChange={setSelectedSymbol} />}
      />

      {/* Overview strip */}
      <div className="stagger grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
            <div className="flex flex-col items-center">
              <ScoreRing value={averageScore} tone={scoreTone(averageScore)} label="avg score" size={132} />
            </div>
            <div className="flex-1 space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="primary" dot>
                  {selectedSymbol}
                </Badge>
                <Badge tone={dailyChangePct >= 0 ? 'positive' : 'negative'}>
                  {formatPct(dailyChangePct)} today
                </Badge>
                <span className="text-xs text-muted">As of {latestCandle.date}</span>
              </div>
              <div className="grid grid-cols-1 gap-2.5 text-sm sm:grid-cols-2">
                <div className="rounded-xl border border-border bg-surface px-3.5 py-2.5">
                  <span className="block text-[10px] font-semibold uppercase tracking-wider text-muted">
                    Strongest factor
                  </span>
                  <span className="mt-0.5 flex items-center gap-2 font-semibold text-white">
                    <strong className="text-white">{strongest.shortName}</strong>
                    <span className={cn('data-value', toneText[scoreTone(strongest.result.score)])}>
                      {strongest.result.score}
                    </span>
                  </span>
                </div>
                <div className="rounded-xl border border-border bg-surface px-3.5 py-2.5">
                  <span className="block text-[10px] font-semibold uppercase tracking-wider text-muted">
                    Weakest factor
                  </span>
                  <span className="mt-0.5 flex items-center gap-2 font-semibold text-white">
                    <strong className="text-white">{weakest.shortName}</strong>
                    <span className={cn('data-value', toneText[scoreTone(weakest.result.score)])}>
                      {weakest.result.score}
                    </span>
                  </span>
                </div>
              </div>
            </div>
          </div>
        </Card>

        {/* Score distribution */}
        <Card>
          <div className="flex items-center justify-between">
            <span className="section-title">Score Distribution</span>
            <Layers className="h-4 w-4 text-muted" />
          </div>
          <div className="mt-4 space-y-3">
            {factors.map((f) => {
              const tone = scoreTone(f.result.score);
              return (
                <div key={f.key}>
                  <div className="mb-1.5 flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-300">{f.shortName}</span>
                    <span className={cn('data-value font-bold', toneText[tone])}>
                      {f.result.score}
                    </span>
                  </div>
                  <ProgressBar value={f.result.score} tone={tone} />
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      {/* Detailed factor cards */}
      <div className="space-y-5">
        {factors.map((factor) => {
          const Icon = factor.icon;
          const tone = scoreTone(factor.result.score);
          return (
            <Card key={factor.key} className="overflow-hidden p-0">
              <div className="grid grid-cols-1 lg:grid-cols-12">
                {/* Left: score + identity */}
                <div className="flex flex-col justify-between gap-5 border-b border-border p-6 lg:col-span-4 lg:border-b-0 lg:border-r">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-surface text-primary-light">
                        <Icon className="h-5 w-5" />
                      </div>
                      <Badge tone="primary">Weight {factor.weight}%</Badge>
                    </div>
                    <h3 className="mt-4 text-lg font-bold text-white">{factor.name}</h3>
                    <p className="mt-1 text-xs font-medium text-muted">{factor.indicators}</p>
                    <p className="mt-3 text-sm leading-relaxed text-slate-400">{factor.description}</p>
                  </div>

                  <div>
                    <div className="flex items-baseline gap-2">
                      <span className={cn('data-value text-4xl font-extrabold', toneText[tone])}>
                        {factor.result.score}
                      </span>
                      <span className="text-xs text-muted">/ 100</span>
                    </div>
                    <ProgressBar value={factor.result.score} tone={tone} className="mt-3" />
                  </div>
                </div>

                {/* Right: details + metrics */}
                <div className="flex flex-col justify-between gap-5 p-6 lg:col-span-8">
                  <div>
                    <span className="section-title">Engine Explanation</span>
                    <p className="mt-2 text-sm leading-relaxed text-slate-300">
                      {factor.result.details}
                    </p>
                  </div>

                  <div>
                    <span className="section-title mb-2 block">Calculated Metrics</span>
                    <MetricGrid metrics={factor.result.metrics} />
                  </div>
                </div>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
