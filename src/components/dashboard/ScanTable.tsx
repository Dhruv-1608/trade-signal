'use client';

import React, { useMemo, useState } from 'react';
import { ArrowDownRight, ArrowUpRight, RefreshCw, ScanSearch } from 'lucide-react';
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
        'whitespace-nowrap py-3 px-4 text-[11px] font-semibold uppercase tracking-wider',
        align === 'right' ? 'text-right' : 'text-left'
      )}
    >
      <button
        type="button"
        onClick={() => toggleSort(key)}
        className={cn(
          'inline-flex items-center gap-1 transition-colors hover:text-foreground',
          sortKey === key ? 'text-primary-light' : 'text-muted'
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
      <div className="flex flex-col gap-3 border-b border-border p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border bg-surface text-primary-light">
            <ScanSearch className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-base font-bold text-foreground">Universe Scan</h3>
            <p className="mt-0.5 text-xs text-muted">
              Every supported NSE symbol ranked by composite score.
              {scannedAt && (
                <>
                  {' '}
                  Scanned {new Date(scannedAt).toLocaleTimeString()} · {liveCount}/{total} live
                </>
              )}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter symbol / sector…"
            aria-label="Filter universe"
            className="w-44 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs text-foreground placeholder:text-muted focus:border-primary focus:outline-none sm:w-52"
          />
          <button
            type="button"
            onClick={onRefresh}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-medium text-body transition-colors hover:border-border-strong hover:text-foreground"
            aria-label="Refresh scan"
          >
            <RefreshCw className={cn('h-3.5 w-3.5', loading && 'animate-spin')} />
            Refresh
          </button>
        </div>
      </div>

      {error && (
        <div className="border-b border-negative/20 bg-negative/5 px-5 py-3 text-xs text-negative">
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
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead className="bg-surface/60">
              <tr className="border-b border-border">
                {head('symbol', 'Symbol')}
                <th className="py-3 px-4 text-left text-[11px] font-semibold uppercase tracking-wider text-muted">
                  Sector
                </th>
                {head('close', 'Close', 'right')}
                {head('dailyChangePct', 'Day %', 'right')}
                {head('compositeScore', 'Composite', 'right')}
                <th className="py-3 px-4 text-right text-[11px] font-semibold uppercase tracking-wider text-muted">
                  Factors T / M / V / V / B
                </th>
                <th className="py-3 px-4 text-right text-[11px] font-semibold uppercase tracking-wider text-muted">
                  Decision
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70 text-sm">
              {filtered.map((row) => {
                const tone = scoreTone(row.compositeScore);
                const active = row.symbol === selectedSymbol;
                return (
                  <tr
                    key={row.symbol}
                    onClick={() => onSelect(row.symbol)}
                    className={cn(
                      'cursor-pointer transition-colors',
                      active ? 'bg-primary/[0.07]' : 'hover:bg-overlay/[0.025]'
                    )}
                  >
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-sm font-semibold text-foreground">
                          {row.symbol}
                        </span>
                        {active && <span className="h-1.5 w-1.5 rounded-full bg-primary-light" />}
                      </div>
                      <span className="block truncate text-[11px] text-muted sm:max-w-[220px]">
                        {row.name}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-xs text-muted">{row.sector}</td>
                    <td className="data-value py-3 px-4 text-right text-body">
                      {formatINR(row.close, 2)}
                    </td>
                    <td
                      className={cn(
                        'data-value py-3 px-4 text-right font-semibold',
                        row.dailyChangePct >= 0 ? 'text-positive' : 'text-negative'
                      )}
                    >
                      {formatPct(row.dailyChangePct)}
                    </td>
                    <td className={cn('data-value py-3 px-4 text-right font-bold', toneText[tone])}>
                      {row.compositeScore}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <span className="data-value inline-flex gap-1.5 text-[11px] text-muted">
                        {(['trend', 'momentum', 'volume', 'volatility', 'breakout'] as const).map((k) => (
                          <span key={k} className={cn('w-7 text-right', toneText[scoreTone(row.factors[k])])}>
                            {row.factors[k]}
                          </span>
                        ))}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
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
                  <td colSpan={7} className="px-4 py-8 text-center text-sm text-muted">
                    No symbols match &ldquo;{query}&rdquo;.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
