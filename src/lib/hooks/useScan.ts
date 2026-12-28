'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { ScanRow } from '@/lib/trading/analyze';

interface ScanResponse {
  rows: ScanRow[];
  meta: { scannedAt: string; total: number; liveCount: number };
}

export interface ScanState {
  rows: ScanRow[];
  loading: boolean;
  error: string | null;
  scannedAt: string | null;
  total: number;
  liveCount: number;
  refresh: () => void;
}

/** Fetches the full universe scan from `/api/scan`. */
export function useScan(includeIndex = false): ScanState {
  const [rows, setRows] = useState<ScanRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [scannedAt, setScannedAt] = useState<string | null>(null);
  const [total, setTotal] = useState(0);
  const [liveCount, setLiveCount] = useState(0);
  const [nonce, setNonce] = useState(0);
  const requestId = useRef(0);

  useEffect(() => {
    const id = ++requestId.current;
    let cancelled = false;
    setLoading(true);

    (async () => {
      try {
        const res = await fetch(`/api/scan?includeIndex=${includeIndex}`, { cache: 'no-store' });
        if (!res.ok) throw new Error(`Scan request failed (${res.status})`);
        const json = (await res.json()) as ScanResponse;
        if (cancelled || id !== requestId.current) return;
        setRows(json.rows ?? []);
        setScannedAt(json.meta?.scannedAt ?? null);
        setTotal(json.meta?.total ?? 0);
        setLiveCount(json.meta?.liveCount ?? 0);
        setError(null);
      } catch (err) {
        if (cancelled || id !== requestId.current) return;
        setError(err instanceof Error ? err.message : 'Scan failed');
      } finally {
        if (!cancelled && id === requestId.current) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [includeIndex, nonce]);

  const refresh = useCallback(() => setNonce((n) => n + 1), []);

  return { rows, loading, error, scannedAt, total, liveCount, refresh };
}
