'use client';

import React, { useMemo, useState } from 'react';
import { CandlestickChart, Info, LineChart as LineChartIcon } from 'lucide-react';
import { OHLCV } from '@/lib/types/market';
import { TradeRecord } from '@/lib/backtest/engine';
import { PriceChart, PriceChartMode, OverlayVisibility } from './PriceChart';
import { useChartPalette } from '@/lib/hooks/useChartPalette';
import { formatINR, cn } from '@/lib/utils';

interface TradeChartProps {
  candles: OHLCV[];
  trades: TradeRecord[];
}

type RangeKey = '3M' | '6M' | '1Y' | '2Y' | 'ALL';

const RANGE_SLICES: Record<RangeKey, number> = {
  '3M': 63,
  '6M': 126,
  '1Y': 252,
  '2Y': 504,
  ALL: Number.POSITIVE_INFINITY,
};

const OVERLAY_META: Array<{ key: keyof OverlayVisibility; label: string }> = [
  { key: 'ema20', label: 'EMA 20' },
  { key: 'ema50', label: 'EMA 50' },
  { key: 'sma200', label: 'SMA 200' },
];

export function TradeChart({ candles, trades }: TradeChartProps) {
  const palette = useChartPalette();
  const overlayColor = (key: keyof OverlayVisibility) =>
    key === 'ema20' ? palette.primarySoft : key === 'ema50' ? palette.warning : palette.neutral;
  const [range, setRange] = useState<RangeKey>('1Y');
  const [mode, setMode] = useState<PriceChartMode>('candles');
  const [showVolume, setShowVolume] = useState(true);
  const [overlays, setOverlays] = useState<OverlayVisibility>({
    ema20: true,
    ema50: true,
    sma200: false,
  });

  const rangeStartDate = useMemo(() => {
    const slice = RANGE_SLICES[range];
    if (!Number.isFinite(slice)) return candles[0]?.date ?? '';
    return candles[Math.max(0, candles.length - slice)]?.date ?? '';
  }, [candles, range]);

  const visibleTrades = useMemo(
    () => trades.filter((t) => t.entryDate >= rangeStartDate).length,
    [trades, rangeStartDate]
  );

  const lastClose = candles.length > 0 ? candles[candles.length - 1].close : 0;

  return (
    <div className="card overflow-hidden p-4 sm:p-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border text-muted">
            {mode === 'candles' ? (
              <CandlestickChart className="h-3.5 w-3.5" />
            ) : (
              <LineChartIcon className="h-3.5 w-3.5" />
            )}
          </div>
          <div>
            <span className="section-title block">Price series</span>
            <h3 className="mt-1 text-[16px] font-semibold text-foreground">Price action & trade execution</h3>
            <p className="mt-1 text-[11.5px] text-muted">
              {mode === 'candles' ? 'Daily OHLCV candles' : 'Daily closing prices'} with entry / exit
              markers · {visibleTrades} trade{visibleTrades === 1 ? '' : 's'} in view
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-0.5 rounded-lg border border-border bg-surface p-0.5">
            {(['line', 'candles'] as PriceChartMode[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                aria-pressed={mode === m}
                className={cn(
                  'rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors',
                  mode === m ? 'bg-raised text-foreground' : 'text-muted hover:text-foreground'
                )}
              >
                {m === 'candles' ? 'Candles' : 'Line'}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-0.5 rounded-lg border border-border bg-surface p-0.5">
            {(['3M', '6M', '1Y', '2Y', 'ALL'] as RangeKey[]).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setRange(key)}
                aria-pressed={range === key}
                className={cn(
                  'rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors',
                  range === key ? 'bg-raised text-foreground' : 'text-muted hover:text-foreground'
                )}
              >
                {key}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Overlay toggles */}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        {OVERLAY_META.map((o) => (
          <button
            key={o.key}
            type="button"
            onClick={() => setOverlays((prev) => ({ ...prev, [o.key]: !prev[o.key] }))}
            aria-pressed={overlays[o.key]}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-medium transition-colors',
              overlays[o.key]
                ? 'border-border-strong bg-raised text-foreground'
                : 'border-border bg-transparent text-muted hover:text-body'
            )}
          >
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: overlays[o.key] ? overlayColor(o.key) : palette.neutral }}
            />
            {o.label}
          </button>
        ))}

        <button
          type="button"
          onClick={() => setShowVolume((v) => !v)}
          aria-pressed={showVolume}
          className={cn(
            'inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-medium transition-colors',
            showVolume
              ? 'border-border-strong bg-raised text-foreground'
              : 'border-border bg-transparent text-muted hover:text-body'
          )}
        >
          Volume
        </button>

        <span className="ml-auto flex items-center gap-3 text-[11px] text-body">
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-0 w-0 border-x-[5px] border-t-[7px] border-x-transparent border-t-positive" />
            Entry
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-0 w-0 border-x-[5px] border-b-[7px] border-x-transparent border-b-negative" />
            Exit
          </span>
          <span className="data-value rounded-md border border-border bg-surface px-2 py-0.5 font-semibold text-foreground">
            {formatINR(lastClose, 2)}
          </span>
        </span>
      </div>

      {/* Chart */}
      <div className="mt-3">
        <PriceChart
          candles={candles}
          trades={trades}
          mode={mode}
          overlays={overlays}
          showVolume={showVolume}
          rangeSessions={RANGE_SLICES[range]}
        />
      </div>

      <p className="mt-3 flex items-start gap-1.5 border-t border-border pt-3 text-[10.5px] leading-relaxed text-muted">
        <Info className="mt-0.5 h-3 w-3 shrink-0" />
        Up/down candles use green/red with distinct body geometry, and trade markers are triangle
        shapes, so the chart stays readable for colour-blind users.
      </p>
    </div>
  );
}
