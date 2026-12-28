'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Activity,
  BarChart3,
  BookOpen,
  Cpu,
  Layers,
  Loader2,
  Search,
  ShieldAlert,
} from 'lucide-react';
import { useApp } from '@/lib/context/AppContext';
import { useSymbolSearch } from '@/lib/hooks/useSymbolSearch';
import { cn } from '@/lib/utils';

interface PaletteItem {
  id: string;
  label: string;
  sublabel?: string;
  href?: string;
  symbol?: string;
  group: 'Pages' | 'Symbols';
  icon: React.ComponentType<{ className?: string }>;
}

const PAGES: PaletteItem[] = [
  { id: 'p-dashboard', label: 'Dashboard', sublabel: 'Decision console', href: '/dashboard', group: 'Pages', icon: Activity },
  { id: 'p-factors', label: 'Factors', sublabel: 'Factor deep dive', href: '/factors', group: 'Pages', icon: Layers },
  { id: 'p-backtest', label: 'Backtest', sublabel: 'Historical simulation', href: '/backtest', group: 'Pages', icon: BarChart3 },
  { id: 'p-risk', label: 'Risk', sublabel: 'Capital protection', href: '/risk', group: 'Pages', icon: ShieldAlert },
  { id: 'p-research', label: 'Research', sublabel: 'Ablation & sensitivity', href: '/research', group: 'Pages', icon: Cpu },
  { id: 'p-methodology', label: 'Methodology', sublabel: 'Architecture reference', href: '/methodology', group: 'Pages', icon: BookOpen },
];

export function CommandPalette() {
  const { state, dispatch, setSymbol, closeCommandPalette } = useApp();
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const open = state.commandPaletteOpen;
  const { results: searchResults, loading: searching } = useSymbolSearch(open ? query : '');

  const items = useMemo<PaletteItem[]>(() => {
    const q = query.trim().toLowerCase();

    // Pages filtered locally.
    const pages = q
      ? PAGES.filter(
          (p) =>
            p.label.toLowerCase().includes(q) || (p.sublabel ?? '').toLowerCase().includes(q)
        )
      : PAGES;

    // Symbols come from the live search (falls back to the universe locally).
    const symbolItems: PaletteItem[] = searchResults.map((r) => ({
      id: `s-${r.exchange}-${r.symbol}`,
      label: r.symbol,
      sublabel: r.name,
      symbol: r.symbol,
      group: 'Symbols',
      icon: Activity,
    }));

    // When there's no query yet, still offer the pages.
    return [...pages, ...symbolItems];
  }, [query, searchResults]);

  // Reset state whenever the palette opens.
  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIndex(0);
      // Focus after paint so the input exists.
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open]);

  // Global keyboard shortcut: Cmd/Ctrl+K toggles.
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        dispatch({
          type: 'SET_COMMAND_PALETTE',
          payload: !state.commandPaletteOpen,
        });
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [dispatch, state.commandPaletteOpen]);

  const dialogRef = useRef<HTMLDivElement>(null);

  const selectItem = useCallback(
    (item: PaletteItem) => {
      if (item.symbol) {
        setSymbol(item.symbol);
        if (item.href) router.push(item.href);
      } else if (item.href) {
        router.push(item.href);
      }
      closeCommandPalette();
    },
    [setSymbol, router, closeCommandPalette]
  );

  // Escape + arrow navigation + focus trap.
  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeCommandPalette();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((i) => Math.min(items.length - 1, i + 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((i) => Math.max(0, i - 1));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        const item = items[activeIndex];
        if (item) selectItem(item);
      } else if (e.key === 'Tab') {
        // Keep keyboard focus inside the dialog.
        const focusables = dialogRef.current?.querySelectorAll<HTMLElement>(
          'button:not([disabled]), input:not([disabled]), [href], select, textarea'
        );
        if (!focusables || focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = document.activeElement;
        if (e.shiftKey) {
          if (active === first) {
            e.preventDefault();
            last.focus();
          }
        } else if (active === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [open, items, activeIndex, closeCommandPalette, selectItem]);

  // Reset the active index when the filtered list shrinks.
  useEffect(() => {
    setActiveIndex((i) => (i >= items.length ? 0 : i));
  }, [items.length]);

  if (!open) return null;

  const pages = items.filter((i) => i.group === 'Pages');
  const symbols = items.filter((i) => i.group === 'Symbols');

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Command palette"
      className="fixed inset-0 z-[90] flex animate-fade-in items-start justify-center bg-black/60 px-4 pt-[12vh] backdrop-blur-sm"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) closeCommandPalette();
      }}
    >
      <div
        ref={dialogRef}
        className="w-full max-w-lg animate-scale-in overflow-hidden rounded-xl border border-border-strong bg-card shadow-2xl"
      >
        <div className="flex items-center gap-3 border-b border-border px-4">
          <Search className="h-4 w-4 text-muted" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search companies, symbols or pages…"
            aria-label="Search companies, symbols or pages"
            autoComplete="off"
            spellCheck={false}
            className="flex-1 bg-transparent py-3.5 text-sm text-foreground placeholder:text-muted focus:outline-none"
          />
          {searching && <Loader2 className="h-3.5 w-3.5 animate-spin text-muted" />}
          <kbd className="rounded border border-border bg-surface px-1.5 py-0.5 text-[10px] text-muted">
            ESC
          </kbd>
        </div>

        <div className="max-h-[min(60vh,420px)] overflow-y-auto p-2">
          {items.length === 0 && !searching && (
            <p className="px-3 py-6 text-center text-sm text-muted">
              {query.trim()
                ? `No matches for “${query.trim()}”.`
                : 'Type a company name, ticker, or page name.'}
            </p>
          )}

          {pages.length > 0 && (
            <div className="mb-2">
              <p className="px-2 pb-1 pt-1.5 text-[10px] font-semibold uppercase tracking-widest text-muted">
                Pages
              </p>
              {pages.map((item) => (
                <PaletteRow
                  key={item.id}
                  item={item}
                  active={items[activeIndex]?.id === item.id}
                  onClick={() => selectItem(item)}
                />
              ))}
            </div>
          )}

          {symbols.length > 0 && (
            <div>
              <p className="px-2 pb-1 pt-1.5 text-[10px] font-semibold uppercase tracking-widest text-muted">
                Symbols
              </p>
              {symbols.map((item) => (
                <PaletteRow
                  key={item.id}
                  item={item}
                  active={items[activeIndex]?.id === item.id}
                  onClick={() => selectItem(item)}
                />
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-border px-4 py-2 text-[10px] text-muted">
          <span>↑ ↓ to navigate</span>
          <span>↵ to select</span>
        </div>
      </div>
    </div>
  );
}

function PaletteRow({
  item,
  active,
  onClick,
}: {
  item: PaletteItem;
  active: boolean;
  onClick: () => void;
}) {
  const Icon = item.icon;
  return (
    <button
      type="button"
      onClick={onClick}
      onMouseEnter={() => undefined}
      className={cn(
        'flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left transition-colors',
        active ? 'bg-raised text-foreground' : 'text-body hover:bg-raised/60'
      )}
    >
      <Icon className={cn('h-4 w-4 shrink-0', active ? 'text-primary-light' : 'text-muted')} />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium">{item.label}</span>
        {item.sublabel && <span className="block truncate text-[11px] text-muted">{item.sublabel}</span>}
      </span>
      {active && <kbd className="text-[10px] text-muted">↵</kbd>}
    </button>
  );
}

