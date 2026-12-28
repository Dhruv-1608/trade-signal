'use client';

import React, { useMemo, useState } from 'react';
import { ArrowDownRight, ArrowUpRight, RefreshCw } from 'lucide-react';
import type { ScanRow } from '@/lib/trading/analyze';
import { Badge, Skeleton } from '@/components/ui';
import { cn, formatINR, formatPct, scoreTone, toneText } from '@/lib/utils';

interface ScanTableProps {
  rows: ScanRow[];
  loading: boolean;
  error: string | null;
  selectedSymbol: string;
  onSelect: (symbol: string) => void;
  onRefresh: () => void;
  scannedAt: string | null;
  liveCount: number;
  total: number;
}

type SortKey = 'compositeScore' | 'dailyChangePct' | 'symbol' | 'close';

export function ScanTable({
  rows,
  loading,
  error,
  selectedSymbol,
  onSelect,
  onRefresh,
  scannedAt,
  liveCount,
  total,
}: ScanTableProps) {
  const [sortKey, setSortKey] = useState<SortKey>('compositeScore');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const base = q
      ? rows.filter(
          (r) =>
            r.symbol.toLowerCase().includes(q) ||
            r.name.toLowerCase().includes(q) ||
            r.sector.toLowerCase().includes(q)
        )
      : rows;

    return [...base].sort((a, b) => {
      if (sortKey === 'symbol') {
        return sortDir === 'asc'
          ? a.symbol.localeCompare(b.symbol)
          : b.symbol.localeCompare(a.symbol);
      }
      return sortDir === 'asc'
        ? (a[sortKey] as number) - (b[sortKey] as number)
        : (b[sortKey] as number) - (a[sortKey] as number);
    });
  }, [rows, query, sortKey, sortDir]);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir(key === 'symbol' ? 'asc' : 'desc');
    }
  };

  const head = (key: SortKey, label: string, align: 'left' | 'right' = 'left') => (
    <th
      className={cn(
        'whitespace-nowrap px-4 py-2.5 text-[10px] font-medium uppercase tracking-[0.12em]',
        align === 'right' ? 'text-right' : 'text-left'
      )}
    >
      <button
        type="button"
        onClick={() => toggleSort(key)}
        className={cn(
          'inline-flex items-center gap-1 transition-colors hover:text-foreground',
          sortKey === key ? 'text-foreground' : 'text-muted'
        )}
      >
        {label}
        {sortKey === key &&
          (sortDir === 'asc' ? (
            <ArrowUpRight className="h-3 w-3" />
          ) : (
            <ArrowDownRight className="h-3 w-3" />
          ))}
      </button>
    </th>
  );

  return (
    <div className="card overflow-hidden p-0">
      <div className="flex flex-col gap-3 border-b border-border px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <div>
          <h3 className="text-[15px] font-semibold text-foreground">Universe scan</h3>
          <p className="mt-1 text-[11.5px] text-muted">
            Every supported NSE symbol ranked by composite score.
            {scannedAt && (
              <>
                {' '}
                Scanned {new Date(scannedAt).toLocaleTimeString()} · {liveCount}/{total} live
              </>
            )}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter symbol or sector…"
            aria-label="Filter universe"
            className="min-w-0 flex-1 rounded-lg border border-border bg-surface px-3 py-1.5 text-[12px] text-foreground placeholder:text-muted focus:border-primary focus:outline-none sm:w-52 sm:flex-none"
          />
          <button
            type="button"
            onClick={onRefresh}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-border px-2.5 py-1.5 text-[11.5px] font-medium text-body transition-colors hover:border-border-strong hover:text-foreground"
            aria-label="Refresh scan"
          >
            <RefreshCw className={cn('h-3.5 w-3.5', loading && 'animate-spin')} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="border-b border-negative/20 bg-negative/[0.04] px-5 py-2.5 text-[11.5px] text-negative">
          {error} — showing the last successful scan if available.
        </div>
      )}

      {loading && rows.length === 0 ? (
        <div className="space-y-2 p-5">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-10 w-full" />
          ))}
        </div>
      ) : (
        <>
          {/* Mobile card list */}
          <ul className="divide-y divide-border md:hidden">
            {filtered.map((row) => {
              const tone = scoreTone(row.compositeScore);
              const active = row.symbol === selectedSymbol;
              return (
                <li key={row.symbol}>
                  <button
                    type="button"
                    onClick={() => onSelect(row.symbol)}
                    aria-pressed={active}
                    className={cn(
                      'w-full px-4 py-3 text-left transition-colors',
                      active ? 'bg-raised' : 'hover:bg-raised/50'
                    )}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[13px] font-medium text-foreground">
                            {row.symbol}
                          </span>
                          {active && <span className="h-1.5 w-1.5 rounded-full bg-primary" />}
                        </div>
                        <span className="mt-0.5 block truncate text-[11px] text-muted">
                          {row.name}
                        </span>
                      </div>
                      <Badge
                        tone={
                          row.decision === 'BUY'
                            ? 'positive'
                            : row.decision === 'SELL'
                            ? 'negative'
                            : row.decision === 'HOLD'
                            ? 'primary'
                            : 'warning'
                        }
                      >
                        {row.decision}
                      </Badge>
                    </div>
                    <div className="mt-3 grid grid-cols-3 gap-2 text-[11px]">
                      <span>
                        <span className="block text-[9.5px] uppercase tracking-[0.1em] text-muted">
                          Close
                        </span>
                        <span className="data-value mt-0.5 block text-body">
                          {formatINR(row.close, 2)}
                        </span>
                      </span>
                      <span>
                        <span className="block text-[9.5px] uppercase tracking-[0.1em] text-muted">
                          Day
                        </span>
                        <span
                          className={cn(
                            'data-value mt-0.5 block font-medium',
                            row.dailyChangePct >= 0 ? 'text-positive' : 'text-negative'
                          )}
                        >
                          {formatPct(row.dailyChangePct)}
                        </span>
                      </span>
                      <span>
                        <span className="block text-[9.5px] uppercase tracking-[0.1em] text-muted">
                          Composite
                        </span>
                        <span className={cn('data-value mt-0.5 block font-semibold', toneText[tone])}>
                          {row.compositeScore}
                        </span>
                      </span>
                    </div>
                    <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-border/70 pt-2.5">
                      <span className="truncate text-[10.5px] text-muted">{row.sector}</span>
                      <span className="data-value flex shrink-0 gap-2 text-[10.5px] text-muted">
                        {(['trend', 'momentum', 'volume', 'volatility', 'breakout'] as const).map(
                          (k) => (
                            <span key={k} className={cn(toneText[scoreTone(row.factors[k])])}>
                              {row.factors[k]}
                            </span>
                          )
                        )}
                      </span>
                    </div>
                  </button>
                </li>
              );
            })}
            {filtered.length === 0 && !loading && (
              <li className="px-4 py-8 text-center text-[12.5px] text-muted">
                No symbols match &ldquo;{query}&rdquo;.
              </li>
            )}
          </ul>

          {/* Desktop table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full border-collapse text-left">
              <thead className="bg-surface">
                <tr className="border-b border-border">
                  {head('symbol', 'Symbol')}
                  <th className="px-4 py-2.5 text-left text-[10px] font-medium uppercase tracking-[0.12em] text-muted">
                    Sector
                  </th>
                  {head('close', 'Close', 'right')}
                  {head('dailyChangePct', 'Day %', 'right')}
                  {head('compositeScore', 'Composite', 'right')}
                  <th className="px-4 py-2.5 text-right text-[10px] font-medium uppercase tracking-[0.12em] text-muted">
                    T / M / V / V / B
                  </th>
                  <th className="px-4 py-2.5 text-right text-[10px] font-medium uppercase tracking-[0.12em] text-muted">
                    Decision
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70 text-[13px]">
                {filtered.map((row) => {
                  const tone = scoreTone(row.compositeScore);
                  const active = row.symbol === selectedSymbol;
                  return (
                    <tr
                      key={row.symbol}
                      onClick={() => onSelect(row.symbol)}
                      className={cn(
                        'cursor-pointer transition-colors',
                        active ? 'bg-raised' : 'hover:bg-raised/50'
                      )}
                    >
                      <td className="px-4 py-2.5">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[12.5px] font-medium text-foreground">
                            {row.symbol}
                          </span>
                          {active && <span className="h-1.5 w-1.5 rounded-full bg-primary" />}
                        </div>
                        <span className="block max-w-[220px] truncate text-[10.5px] text-muted">
                          {row.name}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-[11.5px] text-muted">{row.sector}</td>
                      <td className="data-value px-4 py-2.5 text-right text-[12px] text-body">
                        {formatINR(row.close, 2)}
                      </td>
                      <td
                        className={cn(
                          'data-value px-4 py-2.5 text-right text-[12px] font-medium',
                          row.dailyChangePct >= 0 ? 'text-positive' : 'text-negative'
                        )}
                      >
                        {formatPct(row.dailyChangePct)}
                      </td>
                      <td
                        className={cn(
                          'data-value px-4 py-2.5 text-right text-[13px] font-semibold',
                          toneText[tone]
                        )}
                      >
                        {row.compositeScore}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <span className="data-value inline-flex gap-2 text-[11px] text-muted">
                          {(['trend', 'momentum', 'volume', 'volatility', 'breakout'] as const).map(
                            (k) => (
                              <span key={k} className={cn('w-5 text-right', toneText[scoreTone(row.factors[k])])}>
                                {row.factors[k]}
                              </span>
                            )
                          )}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <Badge
                          tone={
                            row.decision === 'BUY'
                              ? 'positive'
                              : row.decision === 'SELL'
                              ? 'negative'
                              : row.decision === 'HOLD'
                              ? 'primary'
                              : 'warning'
                          }
                        >
                          {row.decision}
                        </Badge>
                      </td>
                    </tr>
                  );
                })}
                {filtered.length === 0 && !loading && (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-[12.5px] text-muted">
                      No symbols match &ldquo;{query}&rdquo;.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
