'use client';

import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowDownRight, ArrowUpRight, Cpu, FlaskConical, Minus } from 'lucide-react';
import { getSupportedSymbols, loadStockDataset } from '@/lib/market/loader';
import { runAblationExperiments } from '@/lib/backtest/ablation';
import { DEFAULT_RISK_CONFIG } from '@/lib/trading/risk';
import {
  Badge,
  Card,
  PageHeader,
  SymbolSelect,
} from '@/components/ui';
import { cn, formatPct, pnlTone, toneText } from '@/lib/utils';

export default function ResearchPage() {
  const symbols = getSupportedSymbols();
  const [selectedSymbol, setSelectedSymbol] = useState(symbols[0]);
  const dataset = useMemo(() => loadStockDataset(selectedSymbol), [selectedSymbol]);

  const ablationResults = useMemo(
    () => runAblationExperiments(dataset.candles, DEFAULT_RISK_CONFIG),
    [dataset]
  );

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

  return (
    <div className="mx-auto max-w-7xl space-y-7 px-4 py-8 sm:px-6 lg:px-8">
      <PageHeader
        eyebrow="Research lab"
        title="Factor Ablation & Sensitivity"
        description={`Evaluate the marginal contribution of each factor for ${selectedSymbol} by removing it and renormalizing the remaining weights. Results expose how much the full model depends on each component.`}
        actions={<SymbolSelect symbols={symbols} value={selectedSymbol} onChange={setSelectedSymbol} />}
      />

      {/* Insight cards */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Card>
          <span className="section-title">Baseline · Full model</span>
          <div className={cn('data-value mt-2 text-3xl font-extrabold', toneText[pnlTone(baseline.summary.netReturnPct)])}>
            {formatPct(baseline.summary.netReturnPct)}
          </div>
          <p className="mt-2 text-xs text-muted">
            {baseline.summary.totalTrades} trades · win rate {baseline.summary.winRate}% ·{' '}
            {baseline.summary.profitFactor} profit factor
          </p>
        </Card>

        <Card>
          <span className="section-title">Most influential factor</span>
          <div className="mt-2 text-xl font-extrabold text-white">
            {mostImpactful ? mostImpactful.experimentName.replace('Without ', '') : '—'}
          </div>
          {mostImpactful && (
            <p className="mt-2 text-xs text-muted">
              Removing it shifts return by{' '}
              <span
                className={cn(
                  'font-semibold',
                  toneText[pnlTone(mostImpactful.summary.netReturnPct - baseline.summary.netReturnPct)]
                )}
              >
                {formatPct(mostImpactful.summary.netReturnPct - baseline.summary.netReturnPct)}
              </span>{' '}
              versus the full model.
            </p>
          )}
        </Card>

        <Card>
          <span className="section-title">Experiments</span>
          <div className="data-value mt-2 text-3xl font-extrabold text-white">
            {ablationResults.length}
          </div>
          <p className="mt-2 text-xs text-muted">
            Full model plus one leave-one-out run per factor, all on identical candles and risk
            settings.
          </p>
        </Card>
      </div>

      {/* Chart */}
      <Card className="overflow-hidden p-5 sm:p-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border bg-surface text-primary-light">
              <FlaskConical className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">
                Net Return by Experiment ({selectedSymbol})
              </h3>
              <p className="mt-0.5 text-xs text-muted">
                Green = positive net return, red = negative net return.
              </p>
            </div>
          </div>
        </div>

        <div className="mt-5 h-[300px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
              <CartesianGrid strokeDasharray="4 4" stroke="#1e293b" vertical={false} />
              <XAxis
                dataKey="name"
                stroke="#64748b"
                fontSize={10}
                tickLine={false}
                axisLine={{ stroke: '#1e293b' }}
                interval={0}
                angle={-18}
                textAnchor="end"
                height={68}
                tickMargin={8}
              />
              <YAxis
                stroke="#64748b"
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
                    <div className="min-w-[190px] rounded-xl border border-border-strong bg-card/95 p-3 text-xs shadow-2xl backdrop-blur">
                      <p className="font-semibold text-white">{p.fullName}</p>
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
                  <Cell key={i} fill={d.returnPct >= 0 ? '#10b981' : '#f43f5e'} fillOpacity={0.82} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      {/* Results table */}
      <Card className="p-0">
        <div className="flex items-center justify-between border-b border-border p-6">
          <div className="flex items-center gap-2.5">
            <Cpu className="h-5 w-5 text-primary-light" />
            <h3 className="text-base font-bold text-white">Ablation Experiment Results</h3>
          </div>
          <Badge tone="primary">{selectedSymbol}</Badge>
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
                    className={cn(
                      'transition-colors hover:bg-white/[0.025]',
                      isBaseline && 'bg-primary/[0.04]'
                    )}
                  >
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-white">{res.experimentName}</span>
                        {isBaseline && <Badge tone="primary">Baseline</Badge>}
                      </div>
                      <span className="mt-1 flex flex-wrap gap-1.5">
                        {Object.entries(res.weights).map(([factor, w]) => (
                          <span
                            key={factor}
                            className={cn(
                              'rounded px-1.5 py-0.5 text-[10px] font-medium',
                              w === 0
                                ? 'bg-negative/10 text-negative line-through'
                                : 'bg-white/[0.04] text-muted'
                            )}
                          >
                            {factor.slice(0, 3)} {(w * 100).toFixed(0)}%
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
                          {delta >= 0 ? (
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          ) : (
                            <ArrowDownRight className="h-3.5 w-3.5" />
                          )}
                          {formatPct(delta)}
                        </span>
                      )}
                    </td>
                    <td className="data-value py-3.5 px-4 text-right text-slate-300">
                      {res.summary.winRate}%
                    </td>
                    <td className="data-value py-3.5 px-4 text-right text-slate-300">
                      {res.summary.totalTrades}
                    </td>
                    <td className="data-value py-3.5 px-4 text-right text-slate-300">
                      {res.summary.profitFactor}
                    </td>
                    <td className="data-value py-3.5 px-4 text-right text-negative">
                      {res.summary.maxDrawdownPct}%
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
