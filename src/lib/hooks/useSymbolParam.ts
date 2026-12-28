'use client';

import { useCallback, useEffect } from 'react';
import { useApp } from '@/lib/context/AppContext';
import { isValidSymbolFormat, normalizeSymbolInput } from '@/lib/market/yahoo';

/** Reads `?symbol=` from the current address bar. */
function readSymbolFromUrl(): string | null {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  const raw = params.get('symbol');
  if (!raw) return null;
  const normalized = normalizeSymbolInput(raw);
  return isValidSymbolFormat(normalized) ? normalized : null;
}

/** Writes `?symbol=` into the address bar without a navigation. */
function writeSymbolToUrl(symbol: string) {
  if (typeof window === 'undefined') return;
  const params = new URLSearchParams(window.location.search);
  if (params.get('symbol')?.toUpperCase() === symbol) return;
  params.set('symbol', symbol);
  const query = params.toString();
  window.history.replaceState(
    null,
    '',
    `${window.location.pathname}${query ? `?${query}` : ''}`
  );
}

/**
 * Syncs the active symbol with the `?symbol=` URL parameter.
 *
 * - On mount, a valid `?symbol=` in the URL becomes the active selection.
 * - Changing the symbol updates the URL so every page is shareable, e.g.
 *   `/dashboard?symbol=INFY`.
 *
 * Uses the History API rather than `useSearchParams` so these client pages stay
 * statically renderable without a Suspense boundary.
 */
export function useSymbolParam() {
  const { state, setSymbol } = useApp();
  const symbol = state.selectedSymbol;

  // Adopt symbol from URL on first mount.
  useEffect(() => {
    const urlSymbol = readSymbolFromUrl();
    if (urlSymbol && urlSymbol !== state.selectedSymbol) {
      setSymbol(urlSymbol);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // NOTE: URL → state sync happens above; state → URL sync happens inside
  // `setSymbol` (AppContext) so only explicit user changes rewrite the URL.
  // That keeps a shared `?symbol=` link authoritative over persisted state.

  const update = useCallback(
    (next: string) => {
      const normalized = normalizeSymbolInput(next);
      setSymbol(normalized);
      writeSymbolToUrl(normalized);
    },
    [setSymbol]
  );

  return { symbol, setSymbol: update };
}
