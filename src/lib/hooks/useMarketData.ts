'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StockDataset } from '@/lib/types/market';
import { buildSyntheticDataset } from '@/lib/market/fallback';
import { getUniverseEntry } from '@/lib/market/universe';

export interface MarketDataState {
  dataset: StockDataset | null;
  loading: boolean;
  error: string | null;
  live: boolean;
  cached: boolean;
  fetchedAt: string | null;
  refresh: () => void;
}

interface CacheEntry {
  dataset: StockDataset;
  live: boolean;
  cached: boolean;
  fetchedAt: string;
}

/** Client-side dataset cache shared across hook instances. */
const clientCache = new Map<string, CacheEntry>();

const LAST_GOOD_KEY = 'tradesignal:last-good-dataset:v1';
/** How long a persisted dataset is considered useful for an instant first paint. */
const LAST_GOOD_MAX_AGE_MS = 12 * 60 * 60 * 1000;

export function clearClientMarketCache() {
  clientCache.clear();
  try {
    localStorage.removeItem(LAST_GOOD_KEY);
  } catch {
    // ignore
  }
}

interface PersistedDataset {
  key: string;
  fetchedAt: number;
  dataset: StockDataset;
}

/**
 * Restores the most recently fetched dataset from localStorage so a cold
 * reload paints real data immediately while the network refresh runs.
 */
function restoreLastGood(key: string): CacheEntry | null {
  try {
    const raw = localStorage.getItem(LAST_GOOD_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PersistedDataset;
    if (parsed.key !== key) return null;
    if (Date.now() - parsed.fetchedAt > LAST_GOOD_MAX_AGE_MS) return null;
    if (!Array.isArray(parsed.dataset?.candles) || parsed.dataset.candles.length < 50) return null;
    return {
      dataset: parsed.dataset,
      live: parsed.dataset.isLive === true,
      cached: true,
      fetchedAt: new Date(parsed.fetchedAt).toISOString(),
    };
  } catch {
    return null;
  }
}

function persistLastGood(key: string, entry: CacheEntry) {
  try {
    const payload: PersistedDataset = {
      key,
      fetchedAt: entry.fetchedAt ? Date.parse(entry.fetchedAt) || Date.now() : Date.now(),
      dataset: entry.dataset,
    };
    localStorage.setItem(LAST_GOOD_KEY, JSON.stringify(payload));
  } catch {
    // Storage may be full or unavailable; non-fatal.
  }
}

/**
 * Loads a validated dataset from `/api/market` with a synchronous synthetic
 * fallback so charts never render empty. Caches per symbol+range on the client.
 */
export function useMarketData(symbol: string, range: string = '5y'): MarketDataState {
  const key = `${symbol.toUpperCase()}:${range}`;
  const [dataset, setDataset] = useState<StockDataset | null>(
    () => clientCache.get(key)?.dataset ?? null
  );
  const [loading, setLoading] = useState<boolean>(() => !clientCache.has(key));
  const [error, setError] = useState<string | null>(null);
  const [live, setLive] = useState<boolean>(() => clientCache.get(key)?.live ?? false);
  const [cached, setCached] = useState<boolean>(() => clientCache.get(key)?.cached ?? false);
  const [fetchedAt, setFetchedAt] = useState<string | null>(
    () => clientCache.get(key)?.fetchedAt ?? null
  );
  const [nonce, setNonce] = useState(0);
  const requestId = useRef(0);

  useEffect(() => {
    // Serve from cache when available and not force-refreshing.
    let hit = clientCache.get(key);
    if (!hit && nonce === 0) {
      const restored = restoreLastGood(key);
      if (restored) {
        clientCache.set(key, restored);
        hit = restored;
      }
    }
    if (hit && nonce === 0) {
      setDataset(hit.dataset);
      setLive(hit.live);
      setCached(hit.cached);
      setFetchedAt(hit.fetchedAt);
      setLoading(false);
      setError(null);
      return;
    }

    const id = ++requestId.current;
    let cancelled = false;

    // Show synthetic data immediately while the network request is in flight,
    // but only for curated universe symbols. A user-typed ticker we've never
    // heard of should not flash fabricated prices — it waits for the API and
    // surfaces a proper error if the symbol doesn't exist.
    const known = getUniverseEntry(symbol);
    if (!hit) {
      if (known) {
        setDataset(buildSyntheticDataset(symbol));
        setLive(false);
      } else {
        setDataset(null);
      }
      setLoading(true);
    } else {
      setLoading(true);
    }

    (async () => {
      try {
        const res = await fetch(`/api/market?symbol=${encodeURIComponent(symbol)}&range=${range}`, {
          cache: 'no-store',
        });

        if (!res.ok) {
          const body = await res.json().catch(() => ({}));
          throw new Error(body?.error ?? `Request failed with ${res.status}`);
        }

        const json = await res.json();
        const next: CacheEntry = {
          dataset: json.dataset as StockDataset,
          live: Boolean(json.meta?.live),
          cached: Boolean(json.meta?.cached),
          fetchedAt: json.meta?.fetchedAt ?? new Date().toISOString(),
        };
        clientCache.set(key, next);
        // Persist live datasets so a cold reload paints instantly.
        if (next.live) persistLastGood(key, next);

        if (!cancelled && id === requestId.current) {
          setDataset(next.dataset);
          setLive(next.live);
          setCached(next.cached);
          setFetchedAt(next.fetchedAt);
          setError(null);
        }
      } catch (err) {
        if (!cancelled && id === requestId.current) {
          setError(err instanceof Error ? err.message : 'Unable to load market data');
          setLive(false);
          // An unknown ticker (404) has no usable data — clear any placeholder
          // so the page shows the error state instead of stale prices.
          if (!known) setDataset(null);
        }
      } finally {
        if (!cancelled && id === requestId.current) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [key, symbol, range, nonce]);

  const refresh = useCallback(() => {
    clientCache.delete(key);
    setNonce((n) => n + 1);
  }, [key]);

  return useMemo(
    () => ({ dataset, loading, error, live, cached, fetchedAt, refresh }),
    [dataset, loading, error, live, cached, fetchedAt, refresh]
  );
}
