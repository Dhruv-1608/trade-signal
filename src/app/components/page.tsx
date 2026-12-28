'use client';

import React, { useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  BarChart3,
  CheckCircle2,
  TrendingUp,
} from 'lucide-react';
import { Breadcrumbs } from '@/components/layout/Breadcrumbs';
import { ThemeToggle } from '@/components/layout/ThemeToggle';
import { Sparkline } from '@/components/charts/Sparkline';
import { SymbolSearch } from '@/components/ui/SymbolSearch';
import {
  Badge,
  Card,
  EmptyState,
  MetricGrid,
  PageHeader,
  ProgressBar,
  ScoreRing,
  SectionHeading,
  Skeleton,
  StatCard,
} from '@/components/ui';
import { cn } from '@/lib/utils';

const SPARK_VALUES = [42, 48, 45, 52, 58, 55, 62, 68, 64, 71, 75, 72, 78];

export default function ComponentsPage() {
  const [progress, setProgress] = useState(68);
  const [symbol, setSymbol] = useState('RELIANCE');

  return (
    <div className="mx-auto max-w-7xl space-y-10 px-4 py-8 sm:px-6 lg:px-8">
      <Breadcrumbs items={[{ label: 'Component showcase' }]} />

      <PageHeader
        eyebrow="Design system"
        title="Component Showcase"
        description="Living documentation for the TradeSignal design system. Every component here reads from the same theme tokens, so switching the theme updates the whole page."
        actions={<ThemeToggle />}
      />

      {/* ---------------------------------------------------------------- */}
      {/* Colour tokens                                                     */}
      {/* ---------------------------------------------------------------- */}
      <section className="space-y-4">
        <SectionHeading eyebrow="Foundations" title="Colour tokens" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
          {[
            { name: 'background', className: 'bg-background border-border' },
            { name: 'surface', className: 'bg-surface border-border' },
            { name: 'card', className: 'bg-card border-border' },
            { name: 'raised', className: 'bg-raised border-border' },
            { name: 'border', className: 'bg-border border-border' },
            { name: 'primary', className: 'bg-primary border-primary' },
            { name: 'positive', className: 'bg-positive border-positive' },
            { name: 'negative', className: 'bg-negative border-negative' },
            { name: 'warning', className: 'bg-warning border-warning' },
            { name: 'accent', className: 'bg-accent border-accent' },
            { name: 'foreground', className: 'bg-foreground border-border' },
            { name: 'muted', className: 'bg-muted border-border' },
          ].map((token) => (
            <div key={token.name} className="space-y-2">
              <div className={cn('h-14 rounded-xl border', token.className)} />
              <code className="block text-[11px] text-muted">{token.name}</code>
            </div>
          ))}
        </div>
      </section>

      {/* ---------------------------------------------------------------- */}
      {/* Typography                                                        */}
      {/* ---------------------------------------------------------------- */}
      <section className="space-y-4">
        <SectionHeading eyebrow="Foundations" title="Typography" />
        <Card className="space-y-4">
          <p className="text-3xl font-extrabold tracking-tight text-foreground">Heading 1</p>
          <p className="text-2xl font-bold tracking-tight text-foreground">Heading 2</p>
          <p className="text-lg font-bold text-foreground">Heading 3</p>
          <p className="text-base text-body">
            Body text — used for descriptions, explanations and prose in the interface.
          </p>
          <p className="text-sm text-muted">Muted text — captions, metadata and secondary labels.</p>
          <p className="data-value text-xl font-bold text-foreground">1,234.56 • ₹1,00,000</p>
          <p className="section-title">Section title · uppercase tracking</p>
        </Card>
      </section>

      {/* ---------------------------------------------------------------- */}
      {/* Buttons & badges                                                  */}
      {/* ---------------------------------------------------------------- */}
      <section className="space-y-4">
        <SectionHeading eyebrow="Actions" title="Buttons, badges & chips" />
        <Card className="flex flex-wrap items-center gap-3">
          <button type="button" className="btn-primary">
            <TrendingUp className="h-4 w-4" />
            Primary action
          </button>
          <button type="button" className="btn-secondary">
            Secondary action
          </button>
          <button type="button" className="btn-ghost">
            Ghost action
          </button>
          <button type="button" className="btn-primary" disabled>
            Disabled
          </button>
          <span className="mx-2 h-6 w-px bg-border" />
          <Badge tone="positive" dot>BUY</Badge>
          <Badge tone="warning" dot>STAY OUT</Badge>
          <Badge tone="negative" dot>SELL</Badge>
          <Badge tone="primary">HOLD</Badge>
          <Badge tone="neutral">Neutral</Badge>
          <Badge tone="accent">Index</Badge>
        </Card>
      </section>

      {/* ---------------------------------------------------------------- */}
      {/* Stat cards                                                        */}
      {/* ---------------------------------------------------------------- */}
      <section className="space-y-4">
        <SectionHeading eyebrow="Data display" title="Stat cards" />
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Net Return"
            value="+24.60%"
            tone="positive"
            sub="Final capital ₹1,24,600"
            icon={<TrendingUp className="h-5 w-5" />}
          />
          <StatCard
            label="Win Rate"
            value="58.3%"
            tone="primary"
            sub="12 trades executed"
            icon={<Activity className="h-5 w-5" />}
          />
          <StatCard
            label="Max Drawdown"
            value="6.4%"
            tone="negative"
            sub="Limit 10%"
            icon={<AlertTriangle className="h-5 w-5" />}
          />
          <StatCard
            label="Sharpe Ratio"
            value="1.42"
            tone="positive"
            sub="Sortino 1.98"
            icon={<BarChart3 className="h-5 w-5" />}
          />
        </div>
      </section>

      {/* ---------------------------------------------------------------- */}
      {/* Score rings & progress                                            */}
      {/* ---------------------------------------------------------------- */}
      <section className="space-y-4">
        <SectionHeading eyebrow="Data display" title="Score rings & progress" />
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          <Card className="flex items-center justify-center gap-6">
            <ScoreRing value={82} tone="positive" label="buy" />
            <ScoreRing value={58} tone="warning" label="neutral" />
            <ScoreRing value={31} tone="negative" label="exit" />
          </Card>
          <Card className="space-y-4 lg:col-span-2">
            <div className="flex items-center justify-between">
              <span className="section-title">Interactive progress</span>
              <span className="data-value text-sm font-bold text-primary-light">{progress}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={progress}
              onChange={(e) => setProgress(Number(e.target.value))}
              aria-label="Progress value"
              className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-overlay/[0.08] accent-primary [&::-webkit-slider-thumb]:h-3.5 [&::-webkit-slider-thumb]:w-3.5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-primary-light"
            />
            <ProgressBar value={progress} tone="positive" showLabel className="mt-2" />
            <ProgressBar value={82} tone="positive" className="mt-2" />
            <ProgressBar value={58} tone="warning" className="mt-2" />
            <ProgressBar value={31} tone="negative" className="mt-2" />
          </Card>
        </div>
      </section>

      {/* ---------------------------------------------------------------- */}
      {/* Metrics & sparkline                                               */}
      {/* ---------------------------------------------------------------- */}
      <section className="space-y-4">
        <SectionHeading eyebrow="Data display" title="Metric grid & sparkline" />
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <MetricGrid
            metrics={{
              ema20: 2461.32,
              ema50: 2398.14,
              sma200: 2287.65,
              close: 2481.9,
            }}
          />
          <Card className="flex items-center justify-between gap-4">
            <div>
              <span className="section-title block">Composite score trend</span>
              <span className="data-value mt-1 block text-2xl font-extrabold text-foreground">
                +36 pts
              </span>
            </div>
            <Sparkline
              values={SPARK_VALUES}
              width={220}
              height={56}
              tone="positive"
              ariaLabel="Example sparkline trending upward"
            />
          </Card>
        </div>
      </section>

      {/* ---------------------------------------------------------------- */}
      {/* Forms                                                             */}
      {/* ---------------------------------------------------------------- */}
      <section className="space-y-4">
        <SectionHeading eyebrow="Inputs" title="Symbol search & select" />
        <Card className="flex flex-wrap items-center gap-4">
          <SymbolSearch value={symbol} onSelect={setSymbol} selectedName="Reliance Industries Ltd." />
          <SymbolSearch value="INFY" onSelect={() => undefined} compact />
          <select className="input-select" aria-label="Example select">
            <option>Option A</option>
            <option>Option B</option>
          </select>
        </Card>
      </section>

      {/* ---------------------------------------------------------------- */}
      {/* Feedback states                                                   */}
      {/* ---------------------------------------------------------------- */}
      <section className="space-y-4">
        <SectionHeading eyebrow="Feedback" title="Empty states, alerts & skeletons" />
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <EmptyState
            icon={<BarChart3 className="h-5 w-5" />}
            title="No trades triggered"
            description="This is the empty state used when a backtest produces no entries."
          />
          <div className="space-y-4">
            <div className="flex items-center gap-2 rounded-xl border border-positive/25 bg-positive/10 px-4 py-3 text-sm text-positive">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              Success alert — operation completed.
            </div>
            <div className="flex items-center gap-2 rounded-xl border border-warning/25 bg-warning/10 px-4 py-3 text-sm text-warning">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              Warning alert — live feed unavailable.
            </div>
            <div className="flex items-center gap-2 rounded-xl border border-negative/25 bg-negative/10 px-4 py-3 text-sm text-negative">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              Error alert — could not resolve symbol.
            </div>
            <div className="space-y-2">
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-4 w-1/2" />
              <Skeleton className="h-24 w-full" />
            </div>
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------------- */}
      {/* Cards                                                             */}
      {/* ---------------------------------------------------------------- */}
      <section className="space-y-4">
        <SectionHeading eyebrow="Surfaces" title="Cards" />
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
          <Card>
            <span className="section-title">Standard card</span>
            <p className="mt-2 text-sm text-body">Base surface with border and shadow.</p>
          </Card>
          <Card sheen>
            <span className="section-title">Card with sheen</span>
            <p className="mt-2 text-sm text-body">Adds a subtle diagonal highlight.</p>
          </Card>
          <div className="card-interactive cursor-pointer p-5">
            <span className="section-title">Interactive card</span>
            <p className="mt-2 text-sm text-body">
              Hover to see the border and surface transition.
            </p>
            <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-primary-light">
              View detail <ArrowUpRight className="h-3 w-3" />
            </span>
          </div>
        </div>
      </section>
    </div>
  );
}
