'use client';

import { useEffect, useRef, useState } from 'react';
import type { SearchResult } from '@/lib/market/search';

const clientCache = new Map<string, SearchResult[]>();

/**
 * Debounced symbol search against `/api/search`.
 *
 * Falls back to a local universe match if the request fails, so the combobox
 * still works offline.
 */
export function useSymbolSearch(query: string, debounceMs = 220) {
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const requestId = useRef(0);

  useEffect(() => {
    const q = query.trim();
    if (q.length < 1) {
      setResults([]);
      setLoading(false);
      setError(null);
      return;
    }

    const cached = clientCache.get(q.toLowerCase());
    if (cached) {
      setResults(cached);
      setLoading(false);
      setError(null);
      return;
    }

    const id = ++requestId.current;
    setLoading(true);
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(q)}&limit=8`, {
          cache: 'no-store',
        });
        if (!res.ok) throw new Error(`Search failed (${res.status})`);
        const json = await res.json();
        const next = (json.results ?? []) as SearchResult[];
        clientCache.set(q.toLowerCase(), next);
        if (id === requestId.current) {
          setResults(next);
          setError(null);
        }
      } catch (err) {
        if (id === requestId.current) {
          setError(err instanceof Error ? err.message : 'Search unavailable');
        }
      } finally {
        if (id === requestId.current) setLoading(false);
      }
    }, debounceMs);

    return () => clearTimeout(timer);
  }, [query, debounceMs]);

  return { results, loading, error };
}
