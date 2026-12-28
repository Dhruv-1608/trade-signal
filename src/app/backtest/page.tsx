'use client';

import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  Gauge,
  ListChecks,
  Receipt,
  TrendingUp,
} from 'lucide-react';
import { getSupportedSymbols, loadStockDataset } from '@/lib/market/loader';
import { runBacktestSimulation } from '@/lib/backtest/engine';
import { DEFAULT_RISK_CONFIG } from '@/lib/trading/risk';
import { DEFAULT_WEIGHTS } from '@/lib/trading/scoring';
import {
  Badge,
  Card,
  EmptyState,
  PageHeader,
  StatCard,
  SymbolSelect,
} from '@/components/ui';
import { EquityChart, MonthlyReturnsHeatmap, TradeDistribution } from '@/components/charts/EquityChart';
import { cn, formatINR, formatPct, pnlTone, toneText } from '@/lib/utils';

type SortKey = 'id' | 'entryDate' | 'exitDate' | 'pnl' | 'netReturnPct';
type SortDir = 'asc' | 'desc';

export default function BacktestPage() {
  const symbols = getSupportedSymbols();
  const [selectedSymbol, setSelectedSymbol] = useState(symbols[0]);
  const dataset = useMemo(() => loadStockDataset(selectedSymbol), [selectedSymbol]);

  const [sortKey, setSortKey] = useState<SortKey>('id');
  const [sortDir, setSortDir] = useState<SortDir>('asc');

  const summary = useMemo(
    () => runBacktestSimulation(dataset.candles, DEFAULT_WEIGHTS, DEFAULT_RISK_CONFIG),
    [dataset]
  );

  const sortedTrades = useMemo(() => {
    const arr = [...summary.trades];
    arr.sort((a, b) => {
      const av = a[sortKey];
      const bv = b[sortKey];
      if (typeof av === 'string' && typeof bv === 'string') {
        return sortDir === 'asc' ? av.localeCompare(bv) : bv.localeCompare(av);
      }
      return sortDir === 'asc' ? Number(av) - Number(bv) : Number(bv) - Number(av);
    });
    return arr;
  }, [summary.trades, sortKey, sortDir]);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir(key === 'id' ? 'asc' : 'desc');
    }
  };

  const headCell = (key: SortKey, label: string, align: 'left' | 'right' = 'left') => {
    const active = sortKey === key;
    return (
      <th className={cn('py-3 px-4 text-[11px] font-semibold uppercase tracking-wider', align === 'right' ? 'text-right' : 'text-left')}>
        <button
          type="button"
          onClick={() => toggleSort(key)}
          className={cn(
            'inline-flex items-center gap-1 transition-colors hover:text-white',
            active ? 'text-primary-light' : 'text-muted'
          )}
        >
          {label}
          {active && (sortDir === 'asc' ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />)}
        </button>
      </th>
    );
  };

  const tradeCounts = useMemo(() => {
    const wins = summary.trades.filter((t) => t.pnl > 0).length;
    const losses = summary.trades.filter((t) => t.pnl <= 0).length;
    const totalCosts = summary.trades.reduce((s, t) => s + t.transactionCosts, 0);
    return { wins, losses, totalCosts };
  }, [summary.trades]);

  const headlineTone = pnlTone(summary.netReturnPct);

  return (
    <div className="mx-auto max-w-7xl space-y-7 px-4 py-8 sm:px-6 lg:px-8">
      <PageHeader
        eyebrow="Historical simulation"
        title="Backtest Simulation"
        description={`Deterministic, event-driven backtests with realistic NSE transaction costs for ${selectedSymbol}. Signals are evaluated at close and executed at the next session open.`}
        actions={<SymbolSelect symbols={symbols} value={selectedSymbol} onChange={setSelectedSymbol} />}
      />

      {/* Headline metrics */}
      <div className="stagger grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Net Return"
          value={formatPct(summary.netReturnPct)}
          tone={headlineTone}
          sub={`Final capital ${formatINR(summary.finalCapital)}`}
          icon={<TrendingUp className="h-5 w-5" />}
        />
        <StatCard
          label="Win Rate"
          value={`${summary.winRate}%`}
          tone="primary"
          sub={`${tradeCounts.wins}W / ${tradeCounts.losses}L of ${summary.totalTrades} trades`}
          icon={<Activity className="h-5 w-5" />}
        />
        <StatCard
          label="Max Drawdown"
          value={`${summary.maxDrawdownPct}%`}
          tone="negative"
          sub="Circuit breaker limit 10%"
          icon={<AlertTriangle className="h-5 w-5" />}
        />
        <StatCard
          label="Profit Factor"
          value={summary.profitFactor}
          tone="positive"
          sub={`Sharpe ratio ${summary.sharpeRatio}`}
          icon={<Gauge className="h-5 w-5" />}
        />
      </div>

      {/* Secondary metrics */}
      <Card className="p-0">
        <div className="grid grid-cols-2 divide-x divide-border lg:grid-cols-4">
          {[
            { label: 'Annualized Return', value: formatPct(summary.annualizedReturnPct), tone: pnlTone(summary.annualizedReturnPct) },
            { label: 'Initial Capital', value: formatINR(summary.initialCapital), tone: 'neutral' as const },
            { label: 'Total Charges Paid', value: formatINR(tradeCounts.totalCosts), tone: 'warning' as const },
            { label: 'Curve Points', value: summary.equityCurve.length.toLocaleString('en-IN'), tone: 'neutral' as const },
          ].map((item) => (
            <div key={item.label} className="px-5 py-4">
              <span className="section-title block">{item.label}</span>
              <span className={cn('data-value mt-1.5 block text-lg font-bold', toneText[item.tone])}>
                {item.value}
              </span>
            </div>
          ))}
        </div>
      </Card>

      {/* Equity curve */}
      <EquityChart equityCurve={summary.equityCurve} initialCapital={summary.initialCapital} />

      {/* Heatmap + distribution */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <MonthlyReturnsHeatmap monthlyReturns={summary.monthlyReturns} />
        <TradeDistribution trades={summary.trades} />
      </div>

      {/* Trade journal */}
      <Card className="p-0">
        <div className="flex flex-col gap-2 border-b border-border p-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border bg-surface text-primary-light">
              <ListChecks className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">Trade Journal Audit Trail</h3>
              <p className="mt-0.5 text-xs text-muted">
                Every execution with entry/exit prices, charges and the deterministic exit reason.
              </p>
            </div>
          </div>
          <Badge tone="neutral">
            <Receipt className="h-3 w-3" />
            {summary.totalTrades} closed trade{summary.totalTrades === 1 ? '' : 's'}
          </Badge>
        </div>

        {summary.trades.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={<BarChart3 className="h-5 w-5" />}
              title="No trades triggered"
              description="No entries passed the strict BUY threshold and risk gate over this dataset slice. That is the system protecting capital, not an error."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead className="bg-surface/60">
                <tr className="border-b border-border">
                  <th className="py-3 px-4 text-[11px] font-semibold uppercase tracking-wider text-muted">#</th>
                  {headCell('entryDate', 'Entry')}
                  {headCell('exitDate', 'Exit')}
                  <th className="py-3 px-4 text-right text-[11px] font-semibold uppercase tracking-wider text-muted">Entry ₹</th>
                  <th className="py-3 px-4 text-right text-[11px] font-semibold uppercase tracking-wider text-muted">Exit ₹</th>
                  <th className="py-3 px-4 text-right text-[11px] font-semibold uppercase tracking-wider text-muted">Shares</th>
                  {headCell('pnl', 'PnL (₹)', 'right')}
                  {headCell('netReturnPct', 'Return', 'right')}
                  <th className="py-3 px-4 text-[11px] font-semibold uppercase tracking-wider text-muted">Exit Reason</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70 text-sm">
                {sortedTrades.map((t) => {
                  const tone = pnlTone(t.pnl);
                  return (
                    <tr key={t.id} className="transition-colors hover:bg-white/[0.025]">
                      <td className="py-3 px-4 font-mono text-xs text-muted">{t.id}</td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-300">{t.entryDate}</td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-300">{t.exitDate}</td>
                      <td className="data-value py-3 px-4 text-right text-slate-300">{formatINR(t.entryPrice, 2)}</td>
                      <td className="data-value py-3 px-4 text-right text-slate-300">{formatINR(t.exitPrice, 2)}</td>
                      <td className="data-value py-3 px-4 text-right text-slate-300">{t.shares}</td>
                      <td className={cn('data-value py-3 px-4 text-right font-bold', toneText[tone])}>
                        {t.pnl >= 0 ? '+' : ''}
                        {formatINR(t.pnl, 0)}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <Badge tone={tone}>{formatPct(t.netReturnPct)}</Badge>
                      </td>
                      <td className="py-3 px-4">
                        <span className="inline-flex items-center gap-1.5 rounded-md border border-border bg-surface px-2 py-1 text-[11px] font-medium text-slate-300">
                          {t.exitReason}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
