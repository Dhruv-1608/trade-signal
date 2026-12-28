'use client';

import React, { useMemo, useState } from 'react';
import { Plus, X } from 'lucide-react';
import { useApp } from '@/lib/context/AppContext';
import { useScan } from '@/lib/hooks/useScan';
import { SymbolSearch } from '@/components/ui/SymbolSearch';
import { cn, formatPct, scoreTone, toneText } from '@/lib/utils';

/**
 * Watchlist strip.
 *
 * Shows the user's pinned symbols (persisted in localStorage). Each entry shows
 * the live composite score when available from the universe scan, and the user
 * can add any symbol via search or remove entries they no longer need.
 */
export function Watchlist() {
  const { state, setSymbol, addToWatchlist, removeFromWatchlist, toast } = useApp();
  const { rows, loading } = useScan(false);
  const [adding, setAdding] = useState(false);

  const scoreBySymbol = useMemo(() => {
    const map = new Map<string, { score: number; decision: string; change: number }>();
    rows.forEach((r) => {
      map.set(r.symbol, {
        score: r.compositeScore,
        decision: r.decision,
        change: r.dailyChangePct,
      });
    });
    return map;
  }, [rows]);

  const selected = state.selectedSymbol;

  return (
    <div className="card overflow-hidden">
      <div className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <div className="flex items-center gap-2.5">
          <h3 className="section-title">Watchlist</h3>
          <span className="text-[11px] text-muted">{state.watchlist.length} symbols</span>
        </div>

        <div className="flex items-center gap-2">
          {adding ? (
            <SymbolSearch
              value={state.watchlist[0] ?? ''}
              onSelect={(s) => {
                addToWatchlist(s);
                setSymbol(s);
                setAdding(false);
                toast(`Added ${s} to watchlist`, 'success');
              }}
              placeholder="Add symbol to watchlist…"
              compact
            />
          ) : (
            <button
              type="button"
              onClick={() => setAdding(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border px-2.5 py-1.5 text-[11.5px] font-medium text-body transition-colors hover:border-border-strong hover:text-foreground"
            >
              <Plus className="h-3.5 w-3.5" />
              Add symbol
            </button>
          )}
          {adding && (
            <button
              type="button"
              onClick={() => setAdding(false)}
              className="text-[11.5px] text-muted hover:text-foreground"
            >
              Cancel
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-wrap gap-px border-t border-border bg-border">
        {state.watchlist.length === 0 && (
          <p className="w-full bg-card px-4 py-4 text-[12.5px] text-muted sm:px-5">
            No symbols yet. Search above to add one.
          </p>
        )}
        {state.watchlist.map((sym) => {
          const info = scoreBySymbol.get(sym);
          const active = sym === selected;
          const tone = info ? scoreTone(info.score) : 'neutral';
          return (
            <div
              key={sym}
              className={cn(
                'group flex min-w-[50%] flex-1 items-center justify-between gap-2 px-4 py-2.5 transition-colors sm:min-w-[190px] sm:flex-initial sm:px-5',
                active ? 'bg-raised' : 'bg-card hover:bg-raised/60'
              )}
            >
              <button
                type="button"
                onClick={() => setSymbol(sym)}
                className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                aria-pressed={active}
              >
                <span
                  className={cn(
                    'h-1.5 w-1.5 shrink-0 rounded-full',
                    active ? 'bg-primary' : 'bg-transparent'
                  )}
                />
                <span className="font-mono text-[12px] font-medium text-foreground">{sym}</span>
                {info ? (
                  <>
                    <span className={cn('data-value text-[12px] font-semibold', toneText[tone])}>
                      {info.score}
                    </span>
                    <span
                      className={cn(
                        'data-value text-[10.5px]',
                        info.change >= 0 ? 'text-positive' : 'text-negative'
                      )}
                    >
                      {formatPct(info.change)}
                    </span>
                  </>
                ) : loading ? (
                  <span className="h-3 w-8 animate-pulse rounded bg-overlay/[0.06]" />
                ) : (
                  <span className="text-[10.5px] text-muted">—</span>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  removeFromWatchlist(sym);
                  toast(`Removed ${sym} from watchlist`, 'info');
                }}
                aria-label={`Remove ${sym} from watchlist`}
                className="text-muted opacity-60 transition-opacity hover:text-negative sm:opacity-0 sm:group-hover:opacity-100"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
