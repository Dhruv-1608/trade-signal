'use client';

import React, { useMemo, useState } from 'react';
import { Plus, Star, X } from 'lucide-react';
import { useApp } from '@/lib/context/AppContext';
import { useScan } from '@/lib/hooks/useScan';
import { SymbolSearch } from '@/components/ui/SymbolSearch';
import { cn, formatPct, scoreTone, toneText } from '@/lib/utils';

/**
 * Watchlist strip.
 *
 * Shows the user's pinned symbols (persisted in localStorage). Each chip shows
 * the live composite score when available from the universe scan, and the user
 * can add any symbol via search or remove chips they no longer need.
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
    <div className="card p-4 sm:p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <Star className="h-4 w-4 text-warning" />
          <h3 className="text-sm font-bold text-foreground">Watchlist</h3>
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
              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-2.5 py-1.5 text-[11px] font-medium text-body transition-colors hover:border-border-strong hover:text-foreground"
            >
              <Plus className="h-3.5 w-3.5" />
              Add symbol
            </button>
          )}
          {adding && (
            <button
              type="button"
              onClick={() => setAdding(false)}
              className="text-[11px] text-muted hover:text-foreground"
            >
              Cancel
            </button>
          )}
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        {state.watchlist.length === 0 && (
          <p className="text-xs text-muted">No symbols yet. Search above to add one.</p>
        )}
        {state.watchlist.map((sym) => {
          const info = scoreBySymbol.get(sym);
          const active = sym === selected;
          const tone = info ? scoreTone(info.score) : 'neutral';
          return (
            <div
              key={sym}
              className={cn(
                'group inline-flex items-center gap-2 rounded-xl border px-2.5 py-1.5 transition-colors',
                active
                  ? 'border-primary/40 bg-primary/10'
                  : 'border-border bg-surface hover:border-border-strong'
              )}
            >
              <button
                type="button"
                onClick={() => setSymbol(sym)}
                className="flex items-center gap-2 text-left"
                aria-pressed={active}
              >
                <span className="font-mono text-xs font-semibold text-foreground">{sym}</span>
                {info ? (
                  <>
                    <span className={cn('data-value text-[11px] font-bold', toneText[tone])}>
                      {info.score}
                    </span>
                    <span
                      className={cn(
                        'data-value text-[10px]',
                        info.change >= 0 ? 'text-positive' : 'text-negative'
                      )}
                    >
                      {formatPct(info.change)}
                    </span>
                  </>
                ) : loading ? (
                  <span className="h-3 w-8 animate-pulse rounded bg-overlay/[0.06]" />
                ) : (
                  <span className="text-[10px] text-muted">—</span>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  removeFromWatchlist(sym);
                  toast(`Removed ${sym} from watchlist`, 'info');
                }}
                aria-label={`Remove ${sym} from watchlist`}
                className="text-muted opacity-0 transition-opacity hover:text-negative group-hover:opacity-100"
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
