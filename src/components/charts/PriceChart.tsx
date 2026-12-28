'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { OHLCV } from '@/lib/types/market';
import { TradeRecord } from '@/lib/backtest/engine';
import { calculateEMA, calculateSMA } from '@/lib/market/indicators';
import { useChartPalette } from '@/lib/hooks/useChartPalette';
import { formatCompact, formatINR, cn } from '@/lib/utils';

/* -------------------------------------------------------------------------- */
/*  Types                                                                     */
/* -------------------------------------------------------------------------- */

export type PriceChartMode = 'line' | 'candles';

export interface OverlayVisibility {
  ema20: boolean;
  ema50: boolean;
  sma200: boolean;
}

interface PriceChartProps {
  candles: OHLCV[];
  trades: TradeRecord[];
  mode: PriceChartMode;
  overlays: OverlayVisibility;
  showVolume: boolean;
  /** Number of trailing sessions to show; Infinity shows everything. */
  rangeSessions: number;
}

interface Row {
  date: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  up: boolean;
  ema20: number | null;
  ema50: number | null;
  sma200: number | null;
  entry?: TradeRecord;
  exit?: TradeRecord;
}

const MARGIN = { top: 14, right: 16, bottom: 26, left: 58 };
const VOLUME_HEIGHT = 62;
const VOLUME_GAP = 12;

const OVERLAY_KEYS = [
  { key: 'ema20', label: 'EMA 20', slot: 'ema20' },
  { key: 'ema50', label: 'EMA 50', slot: 'ema50' },
  { key: 'sma200', label: 'SMA 200', slot: 'sma200' },
] as const;

/** Overlay colours derived from the active theme palette. */
function overlayColor(palette: ReturnType<typeof useChartPalette>, slot: 'ema20' | 'ema50' | 'sma200') {
  if (slot === 'ema20') return palette.primarySoft;
  if (slot === 'ema50') return palette.warning;
  return palette.neutral;
}

/* -------------------------------------------------------------------------- */
/*  Responsive size hook                                                      */
/* -------------------------------------------------------------------------- */

function useElementWidth<T extends HTMLElement>() {
  const ref = useRef<T | null>(null);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => setWidth(el.clientWidth);
    update();
    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(update);
      observer.observe(el);
      return () => observer.disconnect();
    }
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);

  return { ref, width };
}

/* -------------------------------------------------------------------------- */
/*  Component                                                                 */
/* -------------------------------------------------------------------------- */

export function PriceChart({
  candles,
  trades,
  mode,
  overlays,
  showVolume,
  rangeSessions,
}: PriceChartProps) {
  const { ref, width: containerWidth } = useElementWidth<HTMLDivElement>();
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);
  const palette = useChartPalette();

  const height = showVolume ? 420 : 344;

  /* ---------------------------- series prep ----------------------------- */

  const rows = useMemo<Row[]>(() => {
    if (candles.length === 0) return [];

    const closes = candles.map((c) => c.close);
    const ema20 = calculateEMA(closes, 20);
    const ema50 = calculateEMA(closes, 50);
    const sma200 = calculateSMA(closes, 200);

    const startIdx = Number.isFinite(rangeSessions)
      ? Math.max(0, candles.length - rangeSessions)
      : 0;

    const entryByDate = new Map<string, TradeRecord>();
    const exitByDate = new Map<string, TradeRecord>();
    trades.forEach((t) => {
      entryByDate.set(t.entryDate, t);
      exitByDate.set(t.exitDate, t);
    });

    const out: Row[] = [];
    for (let i = startIdx; i < candles.length; i++) {
      const c = candles[i];
      out.push({
        date: c.date,
        open: c.open,
        high: c.high,
        low: c.low,
        close: c.close,
        volume: c.volume,
        up: c.close >= c.open,
        ema20: Number.isFinite(ema20[i]) ? ema20[i] : null,
        ema50: Number.isFinite(ema50[i]) ? ema50[i] : null,
        sma200: Number.isFinite(sma200[i]) ? sma200[i] : null,
        entry: entryByDate.get(c.date),
        exit: exitByDate.get(c.date),
      });
    }
    return out;
  }, [candles, trades, rangeSessions]);

  /* ----------------------------- scales -------------------------------- */

  const plotWidth = Math.max(120, containerWidth - MARGIN.left - MARGIN.right);
  const priceHeight = height - MARGIN.top - MARGIN.bottom - (showVolume ? VOLUME_HEIGHT + VOLUME_GAP : 0);

  const yDomain = useMemo<[number, number]>(() => {
    if (rows.length === 0) return [0, 1];
    const values: number[] = [];
    rows.forEach((r) => {
      values.push(r.low, r.high);
      if (overlays.ema20 && r.ema20 !== null) values.push(r.ema20);
      if (overlays.ema50 && r.ema50 !== null) values.push(r.ema50);
      if (overlays.sma200 && r.sma200 !== null) values.push(r.sma200);
      if (r.entry) values.push(r.entry.entryPrice);
      if (r.exit) values.push(r.exit.exitPrice);
    });
    const min = Math.min(...values);
    const max = Math.max(...values);
    const pad = (max - min) * 0.07 || Math.abs(max) * 0.02 || 1;
    return [min - pad, max + pad];
  }, [rows, overlays]);

  const xStep = rows.length > 1 ? plotWidth / (rows.length - 1) : 0;
  const xOf = useCallback((i: number) => MARGIN.left + i * xStep, [xStep]);
  const yOf = useCallback(
    (price: number) =>
      MARGIN.top + ((yDomain[1] - price) / (yDomain[1] - yDomain[0] || 1)) * priceHeight,
    [yDomain, priceHeight]
  );

  const maxVolume = useMemo(() => Math.max(1, ...rows.map((r) => r.volume)), [rows]);
  const volumeBaseY = height - MARGIN.bottom;

  const priceTicks = useMemo(() => {
    const count = 5;
    return Array.from({ length: count }, (_, i) => {
      const value = yDomain[0] + ((yDomain[1] - yDomain[0]) * i) / (count - 1);
      return { value, y: yOf(value) };
    });
  }, [yDomain, yOf]);

  const dateTicks = useMemo(() => {
    if (rows.length === 0) return [];
    const count = Math.min(6, rows.length);
    const out: Array<{ index: number; label: string }> = [];
    for (let i = 0; i < count; i++) {
      const index = Math.round((i / (count - 1 || 1)) * (rows.length - 1));
      out.push({ index, label: rows[index].date.slice(2) });
    }
    return out;
  }, [rows]);

  /* --------------------------- interaction ------------------------------ */

  const handleMove = useCallback(
    (e: React.MouseEvent<SVGSVGElement>) => {
      const rect = e.currentTarget.getBoundingClientRect();
      const x = e.clientX - rect.left - MARGIN.left;
      if (xStep <= 0) return;
      const idx = Math.round(x / xStep);
      if (idx < 0 || idx >= rows.length) {
        setHoverIndex(null);
      } else {
        setHoverIndex(idx);
      }
    },
    [xStep, rows.length]
  );

  const hovered = hoverIndex !== null ? rows[hoverIndex] : null;

  const linePath = useCallback(
    (key: 'ema20' | 'ema50' | 'sma200') => {
      const points: string[] = [];
      rows.forEach((r, i) => {
        const v = r[key];
        if (v === null) return;
        points.push(`${points.length === 0 ? 'M' : 'L'}${xOf(i).toFixed(1)},${yOf(v).toFixed(1)}`);
      });
      return points.join(' ');
    },
    [rows, xOf, yOf]
  );

  const closePath = useMemo(() => {
    if (rows.length === 0) return '';
    return rows
      .map((r, i) => `${i === 0 ? 'M' : 'L'}${xOf(i).toFixed(1)},${yOf(r.close).toFixed(1)}`)
      .join(' ');
  }, [rows, xOf, yOf]);

  const areaPath = useMemo(() => {
    if (rows.length === 0) return '';
    const top = closePath;
    const lastX = xOf(rows.length - 1).toFixed(1);
    const firstX = xOf(0).toFixed(1);
    return `${top} L${lastX},${MARGIN.top + priceHeight} L${firstX},${MARGIN.top + priceHeight} Z`;
  }, [closePath, rows.length, xOf, priceHeight]);

  /* ------------------------------ render -------------------------------- */

  if (rows.length === 0) {
    return (
      <div className="flex h-[420px] items-center justify-center text-sm text-muted">
        No price data available for this range.
      </div>
    );
  }

  const candleWidth = Math.max(1.5, Math.min(9, xStep * 0.62));

  return (
    <div ref={ref} className="relative w-full" style={{ height }}>
      {/* Screen-reader summary */}
      <span className="sr-only">
        {`Price chart from ${rows[0].date} to ${rows[rows.length - 1].date}. Close started at ${formatINR(rows[0].close)} and ended at ${formatINR(rows[rows.length - 1].close)}.`}
      </span>

      {containerWidth > 0 && (
        <svg
          width={containerWidth}
          height={height}
          onMouseMove={handleMove}
          onMouseLeave={() => setHoverIndex(null)}
          role="img"
          aria-label="Price and trade execution chart"
        >
          <defs>
            <linearGradient id="priceAreaFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={palette.areaFrom} stopOpacity={0.3} />
              <stop offset="100%" stopColor={palette.areaTo} stopOpacity={0} />
            </linearGradient>
          </defs>

          {/* Horizontal grid + price ticks */}
          {priceTicks.map((tick, i) => (
            <g key={i}>
              <line
                x1={MARGIN.left}
                x2={MARGIN.left + plotWidth}
                y1={tick.y}
                y2={tick.y}
                stroke={palette.grid}
                strokeWidth={1}
                strokeDasharray="4 4"
              />
              <text
                x={MARGIN.left - 8}
                y={tick.y + 3.5}
                textAnchor="end"
                fontSize={10.5}
                fill={palette.axis}
                fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
              >
                {formatCompact(tick.value)}
              </text>
            </g>
          ))}

          {/* Date ticks */}
          {dateTicks.map((tick, i) => (
            <text
              key={i}
              x={xOf(tick.index)}
              y={height - 8}
              textAnchor="middle"
              fontSize={10.5}
              fill={palette.axis}
              fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
            >
              {tick.label}
            </text>
          ))}

          {/* Volume panel */}
          {showVolume && (
            <g>
              {rows.map((r, i) => {
                const h = Math.max(1, (r.volume / maxVolume) * VOLUME_HEIGHT);
                return (
                  <rect
                    key={i}
                    x={xOf(i) - Math.max(1, candleWidth / 2)}
                    y={volumeBaseY - h}
                    width={Math.max(1.2, candleWidth)}
                    height={h}
                    fill={r.up ? palette.positive : palette.negative}
                    fillOpacity={0.45}
                  />
                );
              })}
              <line
                x1={MARGIN.left}
                x2={MARGIN.left + plotWidth}
                y1={volumeBaseY}
                y2={volumeBaseY}
                stroke={palette.grid}
              />
              <text
                x={MARGIN.left - 8}
                y={volumeBaseY - VOLUME_HEIGHT + 10}
                textAnchor="end"
                fontSize={9.5}
                fill={palette.axis}
              >
                VOL
              </text>
            </g>
          )}

          {/* Price series */}
          {mode === 'line' && (
            <>
              <path d={areaPath} fill="url(#priceAreaFill)" />
              <path d={closePath} fill="none" stroke={palette.primary} strokeWidth={2} strokeLinejoin="round" />
            </>
          )}

          {mode === 'candles' &&
            rows.map((r, i) => {
              const cx = xOf(i);
              const yHigh = yOf(r.high);
              const yLow = yOf(r.low);
              const yOpen = yOf(r.open);
              const yClose = yOf(r.close);
              const bodyTop = Math.min(yOpen, yClose);
              const bodyHeight = Math.max(1, Math.abs(yClose - yOpen));
              const color = r.up ? palette.positive : palette.negative;
              return (
                <g key={i}>
                  <line x1={cx} x2={cx} y1={yHigh} y2={yLow} stroke={color} strokeWidth={Math.max(1, candleWidth * 0.16)} strokeOpacity={0.85} />
                  <rect
                    x={cx - candleWidth / 2}
                    y={bodyTop}
                    width={candleWidth}
                    height={bodyHeight}
                    fill={color}
                    fillOpacity={0.85}
                  />
                </g>
              );
            })}

          {/* Indicator overlays */}
          {OVERLAY_KEYS.map((o) =>
            overlays[o.key] ? (
              <path
                key={o.key}
                d={linePath(o.key)}
                fill="none"
                stroke={overlayColor(palette, o.slot)}
                strokeWidth={1.4}
                strokeLinejoin="round"
                strokeOpacity={0.9}
              />
            ) : null
          )}

          {/* Trade markers: shape-encoded, not colour-only */}
          {rows.map((r, i) => {
            const cx = xOf(i);
            const nodes: React.ReactNode[] = [];
            if (r.entry) {
              const cy = yOf(r.entry.entryPrice);
              nodes.push(
                <polygon
                  key={`e-${r.date}`}
                  points={`${cx},${cy - 8} ${cx - 5},${cy + 4} ${cx + 5},${cy + 4}`}
                  fill={palette.positive}
                  stroke={palette.tooltipBg}
                  strokeWidth={1.2}
                />
              );
            }
            if (r.exit) {
              const cy = yOf(r.exit.exitPrice);
              nodes.push(
                <polygon
                  key={`x-${r.date}`}
                  points={`${cx},${cy + 8} ${cx - 5},${cy - 4} ${cx + 5},${cy - 4}`}
                  fill={palette.negative}
                  stroke={palette.tooltipBg}
                  strokeWidth={1.2}
                />
              );
            }
            return nodes;
          })}

          {/* Crosshair */}
          {hoverIndex !== null && (
            <>
              <line
                x1={xOf(hoverIndex)}
                x2={xOf(hoverIndex)}
                y1={MARGIN.top}
                y2={volumeBaseY}
                stroke={palette.cursor}
                strokeWidth={1}
                strokeDasharray="4 4"
              />
              {hovered && (
                <line
                  x1={MARGIN.left}
                  x2={MARGIN.left + plotWidth}
                  y1={yOf(hovered.close)}
                  y2={yOf(hovered.close)}
                  stroke={palette.cursor}
                  strokeWidth={1}
                  strokeDasharray="4 4"
                />
              )}
            </>
          )}
        </svg>
      )}

      {/* Hover tooltip */}
      {hovered && hoverIndex !== null && containerWidth > 0 && (
        <div
          className={cn(
            'pointer-events-none absolute z-20 min-w-[210px] rounded-lg border border-border-strong bg-card/95 p-3 text-xs shadow-2xl backdrop-blur',
          )}
          style={{
            left: Math.min(
              Math.max(xOf(hoverIndex) + 14, 8),
              Math.max(8, containerWidth - 232)
            ),
            top: 12,
          }}
        >
          <p className="mb-1.5 font-mono text-[11px] font-semibold text-body">{hovered.date}</p>
          <div className="grid grid-cols-2 gap-x-3 gap-y-0.5 font-mono text-[11px]">
            <span className="text-muted">Open</span>
            <span className="text-right text-body">{formatINR(hovered.open, 2)}</span>
            <span className="text-muted">High</span>
            <span className="text-right text-body">{formatINR(hovered.high, 2)}</span>
            <span className="text-muted">Low</span>
            <span className="text-right text-body">{formatINR(hovered.low, 2)}</span>
            <span className="text-muted">Close</span>
            <span className="text-right font-bold text-primary-light">
              {formatINR(hovered.close, 2)}
            </span>
            <span className="text-muted">Volume</span>
            <span className="text-right text-body">{formatCompact(hovered.volume)}</span>
          </div>
          {hovered.ema20 !== null && (
            <p className="mt-1.5 font-mono text-[10px] text-muted">
              EMA20 {formatINR(hovered.ema20, 2)}
              {hovered.ema50 !== null ? ` · EMA50 ${formatINR(hovered.ema50, 2)}` : ''}
              {hovered.sma200 !== null ? ` · SMA200 ${formatINR(hovered.sma200, 2)}` : ''}
            </p>
          )}
          {hovered.entry && (
            <p className="mt-2 rounded-md border border-positive/25 bg-positive/10 px-2 py-1 text-[11px] font-semibold text-positive">
              ▲ BUY · Trade #{hovered.entry.id} @ {formatINR(hovered.entry.entryPrice, 2)}
            </p>
          )}
          {hovered.exit && (
            <p className="mt-1.5 rounded-md border border-negative/25 bg-negative/10 px-2 py-1 text-[11px] font-semibold text-negative">
              ▼ {hovered.exit.exitReason} @ {formatINR(hovered.exit.exitPrice, 2)} (
              {hovered.exit.pnl >= 0 ? '+' : ''}
              {formatINR(hovered.exit.pnl, 0)})
            </p>
          )}
        </div>
      )}
    </div>
  );
}
