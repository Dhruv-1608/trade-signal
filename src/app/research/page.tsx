'use client';

import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  Cpu,
  Download,
  FlaskConical,
  Layers,
  Minus,
  RefreshCw,
  Shuffle,
  Split,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { useApp } from '@/lib/context/AppContext';
import { useMarketData } from '@/lib/hooks/useMarketData';
import { useSymbolParam } from '@/lib/hooks/useSymbolParam';
import { useChartPalette } from '@/lib/hooks/useChartPalette';
import { runAblationExperiments } from '@/lib/backtest/ablation';
import { runCostSensitivity, runMonteCarlo, runWalkForward } from '@/lib/backtest/research';
import { Breadcrumbs } from '@/components/layout/Breadcrumbs';
import { SymbolSearch } from '@/components/ui/SymbolSearch';
import {
  Badge,
  Card,
  PageHeader,
  Reveal,
  Skeleton,
  SymbolErrorState,
} from '@/components/ui';
import { cn, formatINR, formatPct, pnlTone, toneText } from '@/lib/utils';
import { downloadCsv, toCsv } from '@/lib/export';

export default function ResearchPage() {
  const { state, toast } = useApp();
  const palette = useChartPalette();
  const { symbol, setSymbol } = useSymbolParam();
  const weights = state.weights;
  const riskConfig = state.riskConfig;

  const { dataset, loading, live, error, refresh } = useMarketData(symbol, '5y');
  const candles = useMemo(() => dataset?.candles ?? [], [dataset]);

  const [trainFraction, setTrainFraction] = useState(0.7);
  const [mcIterations, setMcIterations] = useState(500);

  const ablationResults = useMemo(() => {
    if (candles.length < 220) return [];
    return runAblationExperiments(candles, riskConfig);
  }, [candles, riskConfig]);

  const walkForward = useMemo(() => {
    if (candles.length < 450) return null;
    return runWalkForward(candles, weights, riskConfig, trainFraction);
  }, [candles, weights, riskConfig, trainFraction]);

  const monteCarlo = useMemo(() => {
    if (ablationResults.length === 0) return null;
    const baseline = ablationResults[0];
    return runMonteCarlo(
      baseline.summary,
      mcIterations,
      undefined,
      riskConfig.maxDrawdownLimitPct
    );
  }, [ablationResults, mcIterations, riskConfig.maxDrawdownLimitPct]);

  const costSensitivity = useMemo(() => {
    if (candles.length < 220) return [];
    return runCostSensitivity(candles, weights, riskConfig);
  }, [candles, weights, riskConfig]);

  const baseline = ablationResults[0];

  const chartData = useMemo(
    () =>
      ablationResults.map((res) => {
        const delta = res.summary.netReturnPct - baseline.summary.netReturnPct;
        return {
          name: res.experimentName.replace('Without ', '– ').replace('Full 5-Factor Strategy', 'Full model'),
          fullName: res.experimentName,
          returnPct: res.summary.netReturnPct,
          delta,
        };
      }),
    [ablationResults, baseline]
  );

  const mostImpactful = useMemo(() => {
    const removed = ablationResults.slice(1);
    if (removed.length === 0) return null;
    return removed.reduce((worst, cur) => {
      const worstDelta = worst.summary.netReturnPct - baseline.summary.netReturnPct;
      const curDelta = cur.summary.netReturnPct - baseline.summary.netReturnPct;
      return Math.abs(curDelta) > Math.abs(worstDelta) ? cur : worst;
    });
  }, [ablationResults, baseline]);

  const handleExportAblation = () => {
    const csv = toCsv(
      ablationResults.map((r) => ({
        experiment: r.experimentName,
        netReturnPct: r.summary.netReturnPct,
        winRate: r.summary.winRate,
        totalTrades: r.summary.totalTrades,
        profitFactor: r.summary.profitFactor,
        maxDrawdownPct: r.summary.maxDrawdownPct,
        sharpeRatio: r.summary.sharpeRatio,
      })),
      ['experiment', 'netReturnPct', 'winRate', 'totalTrades', 'profitFactor', 'maxDrawdownPct', 'sharpeRatio']
    );
    downloadCsv(`tradesignal-${symbol}-ablation.csv`, csv);
    toast('Exported ablation results to CSV', 'success');
  };

  if (error && !dataset) {
    return (
      <div className="page-shell">
        <Breadcrumbs items={[{ label: 'Research' }]} />
        <PageHeader
          eyebrow="Research lab"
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

  if (!baseline) {
    return (
      <div className="page-shell">
        <Skeleton className="h-28 w-full" />
        <div className="grid gap-5 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-36 w-full" />
          ))}
        </div>
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  return (
    <div className="page-shell">
      <Breadcrumbs items={[{ label: 'Research' }]} />

      <PageHeader
        eyebrow="Research lab"
        title="Factor Ablation & Sensitivity"
        description={`Robustness testing for ${symbol}: leave-one-out factor ablation, walk-forward split, Monte Carlo bootstrapping and transaction-cost sensitivity.`}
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
        <span>· weights {Object.values(weights).map((w) => Math.round(w * 100)).join('/')}</span>
      </div>

      {/* Insight cards */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Card>
          <span className="section-title">Baseline · Full model</span>
          <div className={cn('data-value mt-2 text-[28px] font-semibold leading-none', toneText[pnlTone(baseline.summary.netReturnPct)])}>
            {formatPct(baseline.summary.netReturnPct)}
          </div>
          <p className="mt-2 text-xs text-muted">
            {baseline.summary.totalTrades} trades · win rate {baseline.summary.winRate}% ·{' '}
            {baseline.summary.profitFactor} profit factor
          </p>
        </Card>

        <Card>
          <span className="section-title">Most influential factor</span>
          <div className="mt-2 font-serif text-[22px] font-semibold leading-tight text-foreground">
            {mostImpactful ? mostImpactful.experimentName.replace('Without ', '') : '—'}
          </div>
          {mostImpactful && (
            <p className="mt-2 text-xs text-muted">
              Removing it shifts return by{' '}
              <span className={cn('font-semibold', toneText[pnlTone(mostImpactful.summary.netReturnPct - baseline.summary.netReturnPct)])}>
                {formatPct(mostImpactful.summary.netReturnPct - baseline.summary.netReturnPct)}
              </span>{' '}
              versus the full model.
            </p>
          )}
        </Card>

        <Card>
          <span className="section-title">Robustness</span>
          {walkForward ? (
            <div className="mt-2 flex items-center gap-2">
              <Badge tone={walkForward.robust ? 'positive' : 'warning'} dot>
                {walkForward.robust ? 'Holds out-of-sample' : 'Weak out-of-sample'}
              </Badge>
            </div>
          ) : (
            <span className="mt-2 block text-xs text-muted">Need 450+ sessions for walk-forward.</span>
          )}
          {monteCarlo && (
            <p className="mt-2 text-xs text-muted">
              Monte Carlo profit probability {monteCarlo.probabilityOfProfit}% · 5th–95th percentile{' '}
              {formatPct(monteCarlo.p5ReturnPct)} to {formatPct(monteCarlo.p95ReturnPct)} · circular
              drawdown-breach risk {monteCarlo.probabilityOfDrawdownBreach}%
            </p>
          )}
        </Card>
      </div>

      {/* Ablation chart */}
      <Reveal>
      <Card className="overflow-hidden p-5 sm:p-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border bg-surface text-primary-light">
              <FlaskConical className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-foreground">Net Return by Experiment ({symbol})</h3>
              <p className="mt-0.5 text-xs text-muted">
                Green = positive net return, red = negative net return.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleExportAblation}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 text-[11px] font-medium text-body transition-colors hover:border-border-strong hover:text-foreground"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
        </div>

        <div className="mt-5 h-[300px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
              <CartesianGrid strokeDasharray="4 4" stroke={palette.grid} vertical={false} />
              <XAxis
                dataKey="name"
                stroke={palette.axis}
                fontSize={10}
                tickLine={false}
                axisLine={{ stroke: palette.axisLine }}
                interval={0}
                angle={-30}
                textAnchor="end"
                height={84}
                tickMargin={8}
              />
              <YAxis
                stroke={palette.axis}
                fontSize={11}
                tickLine={false}
                axisLine={false}
                tickFormatter={(v: number) => `${v}%`}
              />
              <Tooltip
                cursor={{ fill: 'rgba(148,163,184,0.06)' }}
                content={({ active, payload }) => {
                  if (!active || !payload || payload.length === 0) return null;
                  const p = payload[0].payload;
                  return (
                    <div className="min-w-[190px] rounded-lg border border-border-strong bg-card/95 p-3 text-xs shadow-2xl backdrop-blur">
                      <p className="font-semibold text-foreground">{p.fullName}</p>
                      <p className={cn('mt-1 font-mono font-bold', toneText[pnlTone(p.returnPct)])}>
                        Net return {formatPct(p.returnPct)}
                      </p>
                      <p className="mt-0.5 font-mono text-[11px] text-muted">
                        vs baseline {formatPct(p.delta)}
                      </p>
                    </div>
                  );
                }}
              />
              <Bar dataKey="returnPct" radius={[6, 6, 0, 0]} isAnimationActive={false}>
                {chartData.map((d, i) => (
                  <Cell
                    key={i}
                    fill={d.returnPct >= 0 ? palette.positive : palette.negative}
                    fillOpacity={0.82}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>
      </Reveal>

      {/* Walk-forward */}
      {walkForward && (
        <Reveal>
        <Card className="p-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2.5">
              <Split className="h-5 w-5 text-primary-light" />
              <div>
                <h2 className="text-base font-bold text-foreground">Walk-Forward Analysis</h2>
                <p className="mt-0.5 text-xs text-muted">
                  Split date {walkForward.splitDate} · {Math.round(trainFraction * 100)}% in-sample /{' '}
                  {Math.round((1 - trainFraction) * 100)}% out-of-sample
                </p>
              </div>
            </div>
            <label className="flex items-center gap-2 text-[11px] text-muted">
              <span>Train split</span>
              <input
                type="range"
                min={0.5}
                max={0.85}
                step={0.05}
                value={trainFraction}
                onChange={(e) => setTrainFraction(Number(e.target.value))}
                className="range w-32"
              />
              <span className="data-value w-8 text-primary-light">{Math.round(trainFraction * 100)}%</span>
            </label>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {[
              { title: 'In-sample (training)', summary: walkForward.train },
              { title: 'Out-of-sample (test)', summary: walkForward.test },
            ].map(({ title, summary }) => (
              <div key={title} className="rounded-xl border border-border bg-surface p-4">
                <div className="flex items-center justify-between">
                  <span className="section-title">{title}</span>
                  <Badge tone={pnlTone(summary.netReturnPct)}>{formatPct(summary.netReturnPct)}</Badge>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
                  <div>
                    <span className="block text-[10px] uppercase tracking-wider text-muted">Trades</span>
                    <span className="data-value mt-0.5 block font-bold text-foreground">{summary.totalTrades}</span>
                  </div>
                  <div>
                    <span className="block text-[10px] uppercase tracking-wider text-muted">Win rate</span>
                    <span className="data-value mt-0.5 block font-bold text-foreground">{summary.winRate}%</span>
                  </div>
                  <div>
                    <span className="block text-[10px] uppercase tracking-wider text-muted">Max DD</span>
                    <span className="data-value mt-0.5 block font-bold text-negative">{summary.maxDrawdownPct}%</span>
                  </div>
                  <div>
                    <span className="block text-[10px] uppercase tracking-wider text-muted">Sharpe</span>
                    <span className="data-value mt-0.5 block font-bold text-foreground">{summary.sharpeRatio}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>
        </Reveal>
      )}

      {/* Monte Carlo */}
      {monteCarlo && monteCarlo.histogram.length > 0 && (
        <Reveal>
        <Card className="p-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2.5">
              <Shuffle className="h-5 w-5 text-primary-light" />
              <div>
                <h2 className="text-base font-bold text-foreground">Monte Carlo Trade Resampling</h2>
                <p className="mt-0.5 text-xs text-muted">
                  {monteCarlo.iterations} iterations resampling trade outcomes with replacement.
                </p>
              </div>
            </div>
            <label className="flex items-center gap-2 text-[11px] text-muted">
              <span>Iterations</span>
              <input
                type="range"
                min={200}
                max={2000}
                step={100}
                value={mcIterations}
                onChange={(e) => setMcIterations(Number(e.target.value))}
                className="range w-32"
              />
              <span className="data-value w-10 text-primary-light">{mcIterations}</span>
            </label>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-6">
            {[
              { label: '5th percentile', value: formatPct(monteCarlo.p5ReturnPct), tone: pnlTone(monteCarlo.p5ReturnPct) },
              { label: 'Median', value: formatPct(monteCarlo.medianReturnPct), tone: pnlTone(monteCarlo.medianReturnPct) },
              { label: '95th percentile', value: formatPct(monteCarlo.p95ReturnPct), tone: pnlTone(monteCarlo.p95ReturnPct) },
              { label: 'P(profit)', value: `${monteCarlo.probabilityOfProfit}%`, tone: monteCarlo.probabilityOfProfit >= 50 ? ('positive' as const) : ('warning' as const) },
              { label: '95th DD', value: `${monteCarlo.p95DrawdownPct}%`, tone: 'negative' as const },
              {
                label: `P(DD ≥ ${monteCarlo.drawdownLimitPct}%)`,
                value: `${monteCarlo.probabilityOfDrawdownBreach}%`,
                tone: monteCarlo.probabilityOfDrawdownBreach <= 20 ? ('positive' as const) : ('warning' as const),
              },
            ].map((item) => (
              <div key={item.label} className="rounded-xl border border-border bg-surface px-3.5 py-3">
                <span className="section-title block">{item.label}</span>
                <span className={cn('data-value mt-1.5 block text-lg font-bold', toneText[item.tone])}>
                  {item.value}
                </span>
              </div>
            ))}
          </div>

          <div className="mt-5 h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monteCarlo.histogram} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="4 4" stroke={palette.grid} vertical={false} />
                <XAxis
                  dataKey="bucket"
                  stroke={palette.axis}
                  fontSize={10}
                  tickLine={false}
                  axisLine={{ stroke: palette.axisLine }}
                  tickFormatter={(v: number) => `${v}%`}
                  minTickGap={24}
                />
                <YAxis stroke={palette.axis} fontSize={11} tickLine={false} axisLine={false} allowDecimals={false} />
                <Tooltip
                  cursor={{ fill: 'rgba(148,163,184,0.06)' }}
                  contentStyle={{
                    background: palette.tooltipBg,
                    border: `1px solid ${palette.tooltipBorder}`,
                    borderRadius: 12,
                    fontSize: 12,
                  }}
                  labelStyle={{ color: palette.tooltipMuted }}
                  formatter={(value: number) => [value, 'iterations']}
                />
                <Bar dataKey="count" radius={[4, 4, 0, 0]} isAnimationActive={false}>
                  {monteCarlo.histogram.map((d, i) => (
                    <Cell
                      key={i}
                      fill={d.bucket >= 0 ? palette.positive : palette.negative}
                      fillOpacity={0.8}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
        </Reveal>
      )}

      {/* Cost sensitivity */}
      {costSensitivity.length > 0 && (
        <Reveal>
        <Card className="p-6">
          <div className="flex items-center gap-2.5">
            <Layers className="h-5 w-5 text-primary-light" />
            <div>
              <h2 className="text-base font-bold text-foreground">Transaction Cost Sensitivity</h2>
              <p className="mt-0.5 text-xs text-muted">
                How net return degrades as brokerage, STT, GST and stamp duty are scaled.
              </p>
            </div>
          </div>

          <div className="mt-5 h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={costSensitivity} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="4 4" stroke={palette.grid} vertical={false} />
                <XAxis
                  dataKey="label"
                  stroke={palette.axis}
                  fontSize={10}
                  tickLine={false}
                  axisLine={{ stroke: palette.axisLine }}
                  interval={0}
                />
                <YAxis
                  stroke={palette.axis}
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v: number) => `${v}%`}
                />
                <Tooltip
                  contentStyle={{
                    background: palette.tooltipBg,
                    border: `1px solid ${palette.tooltipBorder}`,
                    borderRadius: 12,
                    fontSize: 12,
                  }}
                  labelStyle={{ color: palette.tooltipMuted }}
                  formatter={(value: number, name: string) => [`${value}%`, name]}
                />
                <Line
                  type="monotone"
                  dataKey="netReturnPct"
                  stroke={palette.primary}
                  strokeWidth={2.2}
                  dot={{ r: 3, fill: palette.primarySoft }}
                  activeDot={{ r: 5 }}
                  name="Net return"
                />
              </LineChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
            {costSensitivity.map((point) => (
              <div key={point.multiplier} className="rounded-xl border border-border bg-surface px-3 py-2.5">
                <span className="block text-[10px] font-semibold uppercase tracking-wider text-muted">
                  {point.label}
                </span>
                <span className={cn('data-value mt-1 block text-sm font-bold', toneText[pnlTone(point.netReturnPct)])}>
                  {formatPct(point.netReturnPct)}
                </span>
                <span className="mt-0.5 block text-[10px] text-muted">
                  {formatINR(point.totalCosts)} cost
                </span>
              </div>
            ))}
          </div>
        </Card>
        </Reveal>
      )}

      {/* Ablation table */}
      <Reveal>
      <Card className="p-0">
        <div className="flex items-center justify-between border-b border-border p-6">
          <div className="flex items-center gap-2.5">
            <Cpu className="h-5 w-5 text-primary-light" />
            <h3 className="text-base font-bold text-foreground">Ablation Experiment Results</h3>
          </div>
          <Badge tone="primary">{symbol}</Badge>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead className="bg-surface/60">
              <tr className="border-b border-border text-[11px] font-semibold uppercase tracking-wider text-muted">
                <th className="py-3 px-4">Experiment</th>
                <th className="py-3 px-4 text-right">Net Return</th>
                <th className="py-3 px-4 text-right">Δ vs Full</th>
                <th className="py-3 px-4 text-right">Win Rate</th>
                <th className="py-3 px-4 text-right">Trades</th>
                <th className="py-3 px-4 text-right">Profit Factor</th>
                <th className="py-3 px-4 text-right">Sharpe</th>
                <th className="py-3 px-4 text-right">Max Drawdown</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70 text-sm">
              {ablationResults.map((res) => {
                const delta = res.summary.netReturnPct - baseline.summary.netReturnPct;
                const isBaseline = res.experimentName === baseline.experimentName;
                const deltaTone = pnlTone(delta);
                return (
                  <tr
                    key={res.experimentName}
                    className={cn('transition-colors hover:bg-overlay/[0.025]', isBaseline && 'bg-primary/[0.04]')}
                  >
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-foreground">{res.experimentName}</span>
                        {isBaseline && <Badge tone="primary">Baseline</Badge>}
                      </div>
                      <span className="mt-1 flex flex-wrap gap-1.5">
                        {Object.entries(res.weights).map(([factor, w]) => (
                          <span
                            key={factor}
                            className={cn(
                              'rounded px-1.5 py-0.5 text-[10px] font-medium',
                              w === 0 ? 'bg-negative/10 text-negative line-through' : 'bg-overlay/[0.04] text-muted'
                            )}
                          >
                            {factor === 'volume' ? 'volume'
                              : factor === 'volatility' ? 'atr'
                              : factor.slice(0, 3)}{' '}
                            {(w * 100).toFixed(0)}%
                          </span>
                        ))}
                      </span>
                    </td>
                    <td className={cn('data-value py-3.5 px-4 text-right font-bold', toneText[pnlTone(res.summary.netReturnPct)])}>
                      {formatPct(res.summary.netReturnPct)}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      {isBaseline ? (
                        <span className="inline-flex items-center gap-1 text-xs text-muted">
                          <Minus className="h-3 w-3" /> —
                        </span>
                      ) : (
                        <span className={cn('data-value inline-flex items-center gap-1 text-xs font-semibold', toneText[deltaTone])}>
                          {delta >= 0 ? <ArrowUpRight className="h-3.5 w-3.5" /> : <ArrowDownRight className="h-3.5 w-3.5" />}
                          {formatPct(delta)}
                        </span>
                      )}
                    </td>
                    <td className="data-value py-3.5 px-4 text-right text-body">{res.summary.winRate}%</td>
                    <td className="data-value py-3.5 px-4 text-right text-body">{res.summary.totalTrades}</td>
                    <td className="data-value py-3.5 px-4 text-right text-body">{res.summary.profitFactor}</td>
                    <td className="data-value py-3.5 px-4 text-right text-body">{res.summary.sharpeRatio}</td>
                    <td className="data-value py-3.5 px-4 text-right text-negative">{res.summary.maxDrawdownPct}%</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
      </Reveal>
    </div>
  );
}
