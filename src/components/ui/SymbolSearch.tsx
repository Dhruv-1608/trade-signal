'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Search, Loader2, CornerDownLeft } from 'lucide-react';
import { useSymbolSearch } from '@/lib/hooks/useSymbolSearch';
import type { SearchResult } from '@/lib/market/search';
import { cn } from '@/lib/utils';

interface SymbolSearchProps {
  value: string;
  onSelect: (symbol: string) => void;
  /** Optional human name for the currently selected symbol. */
  selectedName?: string;
  placeholder?: string;
  compact?: boolean;
  className?: string;
  label?: string;
}

/**
 * Searchable symbol combobox.
 *
 * Lets the user type any company, ticker, or index name, search NSE/BSE via
 * `/api/search`, and either pick a result or press Enter to load the typed
 * symbol directly.
 */
export function SymbolSearch({
  value,
  onSelect,
  selectedName,
  placeholder = 'Search company or symbol…',
  compact = false,
  className,
  label = 'Instrument',
}: SymbolSearchProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const { results, loading, error } = useSymbolSearch(open ? query : '');

  // Close on outside click.
  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  useEffect(() => {
    setActiveIndex(0);
  }, [results]);

  const showDirectEntry = useMemo(() => {
    const q = query.trim().toUpperCase();
    if (!q) return false;
    return !results.some((r) => r.symbol === q);
  }, [query, results]);

  const commit = (symbol: string) => {
    onSelect(symbol.toUpperCase());
    setOpen(false);
    setQuery('');
    inputRef.current?.blur();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((i) => Math.min(results.length - 1 + (showDirectEntry ? 1 : 0), i + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((i) => Math.max(0, i - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const directIndex = results.length;
      if (showDirectEntry && activeIndex === directIndex) {
        commit(query.trim().toUpperCase());
      } else if (results[activeIndex]) {
        commit(results[activeIndex].symbol);
      } else if (query.trim()) {
        commit(query.trim().toUpperCase());
      }
    } else if (e.key === 'Escape') {
      setOpen(false);
      setQuery('');
      inputRef.current?.blur();
    }
  };

  return (
    <div ref={containerRef} className={cn('relative', className)}>
      {/* Closed state: shows the active symbol as a searchable trigger */}
      {!open && (
        <button
          type="button"
          onClick={() => {
            setOpen(true);
            setQuery('');
            requestAnimationFrame(() => inputRef.current?.focus());
          }}
          className={cn(
            'inline-flex items-center gap-2 rounded-lg border border-border bg-surface text-left transition-colors hover:border-border-strong focus:border-primary focus:outline-none',
            compact ? 'px-3 py-2' : 'px-3.5 py-2.5'
          )}
          aria-label={`${label}: ${value}. Click to search and change.`}
        >
          <Search className="h-3.5 w-3.5 text-muted" />
          <span className="flex flex-col leading-tight">
            <span className="font-mono text-sm font-semibold text-foreground">{value}</span>
            {selectedName && !compact && (
              <span className="max-w-[180px] truncate text-[10px] text-muted">{selectedName}</span>
            )}
          </span>
        </button>
      )}

      {/* Open state: search input */}
      {open && (
        <div className="relative">
          <div className="flex items-center gap-2 rounded-lg border border-primary/50 bg-surface px-3.5 py-2.5">
            <Search className="h-3.5 w-3.5 shrink-0 text-primary-light" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={placeholder}
              aria-label={label}
              role="combobox"
              aria-expanded="true"
              aria-controls="symbol-search-results"
              aria-autocomplete="list"
              autoComplete="off"
              spellCheck={false}
              className={cn(
                'w-full bg-transparent text-sm text-foreground placeholder:text-muted focus:outline-none',
                compact ? 'min-w-[140px]' : 'min-w-[220px]'
              )}
            />
            {loading && <Loader2 className="h-3.5 w-3.5 animate-spin text-muted" />}
          </div>

          {/* Results dropdown */}
          <div
            id="symbol-search-results"
            role="listbox"
            aria-label="Search results"
            className="absolute left-0 top-full z-50 mt-1.5 max-h-80 w-[min(340px,calc(100vw-2rem))] overflow-y-auto rounded-lg border border-border-strong bg-card shadow-2xl"
          >
            {query.trim().length === 0 && (
              <p className="px-3.5 py-3 text-xs text-muted">
                Start typing a company name or NSE/BSE ticker, e.g. <span className="text-body">tata</span> or{' '}
                <span className="text-body">INFY</span>.
              </p>
            )}

            {error && query.trim().length > 0 && (
              <p className="px-3.5 py-3 text-xs text-warning">
                {error}. You can still press Enter to try the typed symbol.
              </p>
            )}

            {results.map((result, index) => (
              <ResultRow
                key={`${result.exchange}:${result.symbol}`}
                result={result}
                active={index === activeIndex}
                onSelect={() => commit(result.symbol)}
              />
            ))}

            {showDirectEntry && query.trim().length > 0 && (
              <button
                type="button"
                role="option"
                aria-selected={activeIndex === results.length}
                onMouseEnter={() => setActiveIndex(results.length)}
                onClick={() => commit(query.trim().toUpperCase())}
                className={cn(
                  'flex w-full items-center gap-2.5 border-t border-border px-3.5 py-2.5 text-left text-sm transition-colors',
                  activeIndex === results.length
                    ? 'bg-raised text-foreground'
                    : 'text-body hover:bg-raised/60'
                )}
              >
                <CornerDownLeft className="h-3.5 w-3.5 text-muted" />
                <span>
                  Load <span className="font-mono font-semibold text-foreground">{query.trim().toUpperCase()}</span> directly
                </span>
              </button>
            )}

            {!loading && query.trim().length > 0 && results.length === 0 && !error && (
              <p className="px-3.5 py-3 text-xs text-muted">
                No matches for &ldquo;{query}&rdquo;. Press Enter to try it directly.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function ResultRow({
  result,
  active,
  onSelect,
}: {
  result: SearchResult;
  active: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      role="option"
      aria-selected={active}
      onMouseEnter={() => undefined}
      onClick={onSelect}
      className={cn(
        'flex w-full items-center gap-3 px-3.5 py-2.5 text-left transition-colors',
        active ? 'bg-raised text-foreground' : 'text-body hover:bg-raised/60'
      )}
    >
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span className="font-mono text-sm font-semibold text-foreground">{result.symbol}</span>
          <span className="rounded border border-border bg-surface px-1.5 py-0.5 text-[10px] font-medium text-muted">
            {result.exchange}
          </span>
          {result.isIndex && (
            <span className="rounded bg-accent/10 px-1.5 py-0.5 text-[10px] font-medium text-accent">
              Index
            </span>
          )}
        </span>
        <span className="mt-0.5 block truncate text-[11px] text-muted">{result.name}</span>
      </span>
      {result.sector && (
        <span className="hidden shrink-0 text-[10px] text-muted sm:block">{result.sector}</span>
      )}
    </button>
  );
}
