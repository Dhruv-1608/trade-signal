'use client';

import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  Download,
  Filter,
  Gauge,
  ListChecks,
  Receipt,
  RefreshCw,
  TrendingUp,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { useApp } from '@/lib/context/AppContext';
import { useMarketData } from '@/lib/hooks/useMarketData';
import { useSymbolParam } from '@/lib/hooks/useSymbolParam';
import { runBacktestSimulation } from '@/lib/backtest/engine';
import {
  EquityChart,
  MonthlyReturnsHeatmap,
  TradeDistribution,
} from '@/components/charts/EquityChart';
import { Breadcrumbs } from '@/components/layout/Breadcrumbs';
import { SymbolSearch } from '@/components/ui/SymbolSearch';
import {
  Badge,
  Card,
  EmptyState,
  PageHeader,
  Reveal,
  StatCard,
  Skeleton,
  SymbolErrorState,
} from '@/components/ui';
import { cn, formatINR, formatPct, pnlTone, toneText } from '@/lib/utils';
import { downloadCsv, toCsv } from '@/lib/export';
import type { TradeRecord } from '@/lib/backtest/engine';

type SortKey = 'id' | 'entryDate' | 'exitDate' | 'pnl' | 'netReturnPct' | 'holdingDays';
type SortDir = 'asc' | 'desc';
type OutcomeFilter = 'all' | 'wins' | 'losses';

export default function BacktestPage() {
  const { state, toast } = useApp();
  const { symbol, setSymbol } = useSymbolParam();
  const weights = state.weights;
  const riskConfig = state.riskConfig;

  const { dataset, loading, live, error, refresh } = useMarketData(symbol, '5y');
  const candles = useMemo(() => dataset?.candles ?? [], [dataset]);

  const [sortKey, setSortKey] = useState<SortKey>('id');
  const [sortDir, setSortDir] = useState<SortDir>('asc');
  const [outcomeFilter, setOutcomeFilter] = useState<OutcomeFilter>('all');
  const [reasonFilter, setReasonFilter] = useState<string>('all');

  const summary = useMemo(() => {
    if (candles.length < 220) return null;
    return runBacktestSimulation(candles, weights, riskConfig);
  }, [candles, weights, riskConfig]);

  const exitReasons = useMemo(() => {
    if (!summary) return [];
    return Array.from(new Set(summary.trades.map((t) => t.exitReason)));
  }, [summary]);

  const filteredTrades = useMemo<TradeRecord[]>(() => {
    if (!summary) return [];
    let arr = [...summary.trades];

    if (outcomeFilter === 'wins') arr = arr.filter((t) => t.pnl > 0);
    else if (outcomeFilter === 'losses') arr = arr.filter((t) => t.pnl <= 0);

    if (reasonFilter !== 'all') arr = arr.filter((t) => t.exitReason === reasonFilter);

    arr.sort((a, b) => {
      const av = a[sortKey];
      const bv = b[sortKey];
      if (typeof av === 'string' && typeof bv === 'string') {
        return sortDir === 'asc' ? av.localeCompare(bv) : bv.localeCompare(av);
      }
      return sortDir === 'asc' ? Number(av) - Number(bv) : Number(bv) - Number(av);
    });
    return arr;
  }, [summary, sortKey, sortDir, outcomeFilter, reasonFilter]);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else {
      setSortKey(key);
      setSortDir(key === 'id' || key === 'entryDate' ? 'asc' : 'desc');
    }
  };

  const handleExport = () => {
    if (!summary) return;
    const csv = toCsv(
      filteredTrades.map((t) => ({
        id: t.id,
        entryDate: t.entryDate,
        exitDate: t.exitDate,
        entryPrice: t.entryPrice,
        exitPrice: t.exitPrice,
        shares: t.shares,
        pnl: t.pnl,
        netReturnPct: t.netReturnPct,
        holdingDays: t.holdingDays ?? '',
        rMultiple: t.rMultiple ?? '',
        exitReason: t.exitReason,
        transactionCosts: t.transactionCosts,
      })),
      [
        'id',
        'entryDate',
        'exitDate',
        'entryPrice',
        'exitPrice',
        'shares',
        'pnl',
        'netReturnPct',
        'holdingDays',
        'rMultiple',
        'exitReason',
        'transactionCosts',
      ]
    );
    downloadCsv(`tradesignal-${symbol}-trades.csv`, csv);
    toast(`Exported ${filteredTrades.length} trades to CSV`, 'success');
  };

  if (error && !dataset) {
    return (
      <div className="page-shell">
        <Breadcrumbs items={[{ label: 'Backtest' }]} />
        <PageHeader
          eyebrow="Historical simulation"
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

  if (!summary) {
    return (
      <div className="page-shell">
        <Skeleton className="h-28 w-full" />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-32 w-full" />
          ))}
        </div>
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  const headCell = (key: SortKey, label: string, align: 'left' | 'right' = 'left') => {
    const active = sortKey === key;
    return (
      <th className={cn('whitespace-nowrap py-3 px-4 text-[11px] font-semibold uppercase tracking-wider', align === 'right' ? 'text-right' : 'text-left')}>
        <button
          type="button"
          onClick={() => toggleSort(key)}
          className={cn(
            'inline-flex items-center gap-1 transition-colors hover:text-foreground',
            active ? 'text-primary-light' : 'text-muted'
          )}
        >
          {label}
          {active && (sortDir === 'asc' ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />)}
        </button>
      </th>
    );
  };

  const headlineTone = pnlTone(summary.netReturnPct);

  return (
    <div className="page-shell">
      <Breadcrumbs items={[{ label: 'Backtest' }]} />

      <PageHeader
        eyebrow="Historical simulation"
        title="Backtest Simulation"
        description={`Deterministic, event-driven backtests with realistic NSE transaction costs for ${symbol}. Signals evaluate at close and execute at the next session open, with optional slippage and trailing stops from the Risk page.`}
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
          {live ? <Wifi className="h-3.5 w-3.5 text-positive" /> : <WifiOff className="h-3.5 w-3.5 text-warning" />}
          <span className="font-medium text-body">{dataset?.dataSource}</span>
        </span>
        <span>· {candles.length} sessions</span>
        <span>· weights {Object.values(weights).map((w) => Math.round(w * 100)).join('/')}</span>
      </div>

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
          sub={`${summary.totalTrades} trades · expectancy ${formatINR(summary.expectancy)}`}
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
          tone={summary.profitFactor >= 1.2 ? 'positive' : 'warning'}
          sub={`Sharpe ${summary.sharpeRatio} · Sortino ${summary.sortinoRatio}`}
          icon={<Gauge className="h-5 w-5" />}
        />
      </div>

      {/* Secondary metrics */}
      <Reveal>
      <Card className="p-0">
        <div className="grid grid-cols-2 divide-x divide-y divide-border sm:grid-cols-3 lg:grid-cols-6 lg:divide-y-0">
          {[
            { label: 'Benchmark Return', value: formatPct(summary.benchmarkReturnPct), tone: pnlTone(summary.benchmarkReturnPct) },
            { label: 'Alpha', value: formatPct(summary.alphaPct), tone: pnlTone(summary.alphaPct) },
            { label: 'Beta', value: summary.beta, tone: 'neutral' as const },
            { label: 'Calmar Ratio', value: summary.calmarRatio, tone: summary.calmarRatio >= 0.5 ? ('positive' as const) : ('neutral' as const) },
            { label: 'Avg Holding', value: `${summary.avgHoldingDays}d`, tone: 'neutral' as const },
            { label: 'Avg Win / Loss', value: `${formatINR(summary.avgWin, 0)} / ${formatINR(summary.avgLoss, 0)}`, tone: 'neutral' as const },
            { label: 'Market Exposure', value: `${summary.exposurePct}%`, tone: 'neutral' as const },
            { label: 'Avg R-Multiple', value: summary.avgRMultiple, tone: pnlTone(summary.avgRMultiple) },
            { label: 'Largest Win', value: formatINR(summary.largestWin, 0), tone: 'positive' as const },
            { label: 'Largest Loss', value: formatINR(summary.largestLoss, 0), tone: 'negative' as const },
            { label: 'Max Loss Streak', value: `${summary.maxConsecutiveLosses} trades`, tone: 'neutral' as const },
            { label: 'Total Costs', value: formatINR(summary.totalCosts, 0), tone: 'neutral' as const },
          ].map((item, i) => (
            <div
              key={item.label}
              className={cn(
                'px-4 py-4',
                i >= 6 && 'border-t border-border'
              )}
            >
              <span className="section-title block">{item.label}</span>
              <span className={cn('data-value mt-1.5 block text-base font-bold', toneText[item.tone])}>
                {item.value}
              </span>
            </div>
          ))}
        </div>
      </Card>
      </Reveal>

      {/* Equity curve */}
      <Reveal>
        <EquityChart equityCurve={summary.equityCurve} initialCapital={summary.initialCapital} />
      </Reveal>

      {/* Heatmap + distribution */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Reveal>
          <MonthlyReturnsHeatmap monthlyReturns={summary.monthlyReturns} />
        </Reveal>
        <Reveal delay={90}>
          <TradeDistribution trades={summary.trades} />
        </Reveal>
      </div>

      {/* Regime performance */}
      {Object.keys(summary.regimePerformance).length > 0 && (
        <Reveal>
        <Card className="p-0">
          <div className="border-b border-border p-4 sm:p-5">
            <span className="section-title">Volatility regime breakdown</span>
            <h3 className="mt-1 text-[16px] font-semibold text-foreground">Performance by regime</h3>
            <p className="mt-1 text-[11.5px] text-muted">
              Trades grouped by the ATR-percentage volatility regime at entry.
            </p>
          </div>
          <div className="grid grid-cols-1 divide-y divide-border sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            {Object.entries(summary.regimePerformance).map(([regime, perf]) => (
              <div key={regime} className="px-5 py-4">
                <span className="section-title block">{regime}</span>
                <div className="mt-2 flex items-baseline gap-2">
                  <span className={cn('data-value text-xl font-bold', toneText[pnlTone(perf.totalPnl)])}>
                    {perf.totalPnl >= 0 ? '+' : ''}
                    {formatINR(perf.totalPnl, 0)}
                  </span>
                  <span className="text-xs text-muted">
                    {perf.trades} trades · {perf.winRate}% win
                  </span>
                </div>
              </div>
            ))}
          </div>
        </Card>
        </Reveal>
      )}

      {/* Trade journal */}
      <Reveal>
      <Card className="p-0">
        <div className="flex flex-col gap-3 border-b border-border p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border text-muted">
              <ListChecks className="h-4 w-4" />
            </div>
            <div>
              <span className="section-title block">Audit trail</span>
              <h3 className="mt-1 text-[16px] font-semibold text-foreground">Trade journal</h3>
              <p className="mt-1 text-[11.5px] leading-relaxed text-muted">
                Every execution with entry/exit prices, charges and the deterministic exit reason.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Outcome filter */}
            <div className="flex items-center gap-0.5 rounded-lg border border-border bg-surface p-0.5">
              {(['all', 'wins', 'losses'] as OutcomeFilter[]).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setOutcomeFilter(f)}
                  aria-pressed={outcomeFilter === f}
                  className={cn(
                    'rounded-md px-2.5 py-1 text-[11px] font-medium capitalize transition-colors',
                    outcomeFilter === f ? 'bg-raised text-foreground' : 'text-muted hover:text-foreground'
                  )}
                >
                  {f}
                </button>
              ))}
            </div>

            {/* Exit reason filter */}
            <label className="flex items-center gap-1.5 text-[11px] text-muted">
              <Filter className="h-3.5 w-3.5" />
              <select
                value={reasonFilter}
                onChange={(e) => setReasonFilter(e.target.value)}
                aria-label="Filter by exit reason"
                className="rounded-lg border border-border bg-surface px-2 py-1.5 text-[11px] text-body focus:border-primary focus:outline-none"
              >
                <option value="all">All exits</option>
                {exitReasons.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </label>

            <button
              type="button"
              onClick={handleExport}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 text-[11px] font-medium text-body transition-colors hover:border-border-strong hover:text-foreground"
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </button>
          </div>
        </div>

        {summary.trades.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={<BarChart3 className="h-5 w-5" />}
              title="No trades triggered"
              description="No entries passed the strict BUY threshold and risk gate over this dataset slice. That is the system protecting capital, not an error."
            />
          </div>
        ) : filteredTrades.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={<Filter className="h-5 w-5" />}
              title="No trades match these filters"
              description="Try widening the outcome or exit-reason filter."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead className="bg-surface">
                <tr className="border-b border-border">
                  <th className="py-3 px-4 text-[10px] font-medium uppercase tracking-[0.12em] text-muted">#</th>
                  {headCell('entryDate', 'Entry')}
                  {headCell('exitDate', 'Exit')}
                  <th className="py-3 px-4 text-right text-[11px] font-semibold uppercase tracking-wider text-muted">Entry ₹</th>
                  <th className="py-3 px-4 text-right text-[11px] font-semibold uppercase tracking-wider text-muted">Exit ₹</th>
                  <th className="py-3 px-4 text-right text-[11px] font-semibold uppercase tracking-wider text-muted">Shares</th>
                  {headCell('holdingDays', 'Days', 'right')}
                  {headCell('pnl', 'PnL (₹)', 'right')}
                  {headCell('netReturnPct', 'Return', 'right')}
                  <th className="py-3 px-4 text-[11px] font-semibold uppercase tracking-wider text-muted">Exit Reason</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70 text-sm">
                {filteredTrades.map((t) => {
                  const tone = pnlTone(t.pnl);
                  return (
                    <tr key={t.id} className="transition-colors hover:bg-overlay/[0.025]">
                      <td className="py-3 px-4 font-mono text-xs text-muted">{t.id}</td>
                      <td className="py-3 px-4 font-mono text-xs text-body">{t.entryDate}</td>
                      <td className="py-3 px-4 font-mono text-xs text-body">{t.exitDate}</td>
                      <td className="data-value py-3 px-4 text-right text-body">{formatINR(t.entryPrice, 2)}</td>
                      <td className="data-value py-3 px-4 text-right text-body">{formatINR(t.exitPrice, 2)}</td>
                      <td className="data-value py-3 px-4 text-right text-body">{t.shares}</td>
                      <td className="data-value py-3 px-4 text-right text-body">{t.holdingDays ?? '—'}</td>
                      <td className={cn('data-value py-3 px-4 text-right font-bold', toneText[tone])}>
                        {t.pnl >= 0 ? '+' : ''}
                        {formatINR(t.pnl, 0)}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <Badge tone={tone}>{formatPct(t.netReturnPct)}</Badge>
                      </td>
                      <td className="py-3 px-4">
                        <span className="inline-flex items-center gap-1.5 rounded-md border border-border bg-surface px-2 py-1 text-[11px] font-medium text-body">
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
      </Reveal>
    </div>
  );
}
