'use client';

import React, { useMemo, useState } from 'react';
import {
  Area,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Scatter,
  Tooltip,
  XAxis,
  YAxis,
  CartesianGrid,
} from 'recharts';
import { LineChart as LineChartIcon } from 'lucide-react';
import { OHLCV } from '@/lib/types/market';
import { TradeRecord } from '@/lib/backtest/engine';
import { formatCompact, formatINR, cn } from '@/lib/utils';

interface TradeChartProps {
  candles: OHLCV[];
  trades: TradeRecord[];
}

type RangeKey = '3M' | '6M' | '1Y' | 'ALL';

const RANGE_SLICES: Record<RangeKey, number> = {
  '3M': 63,
  '6M': 126,
  '1Y': 252,
  ALL: Number.POSITIVE_INFINITY,
};

export function TradeChart({ candles, trades }: TradeChartProps) {
  const [range, setRange] = useState<RangeKey>('1Y');

  const chartData = useMemo(() => {
    const sliceCount = RANGE_SLICES[range];
    const startIdx = Number.isFinite(sliceCount)
      ? Math.max(0, candles.length - sliceCount)
      : 0;
    const visible = candles.slice(startIdx);
    const visibleDates = new Set(visible.map((c) => c.date));

    const byDate = new Map<string, { close: number; entry?: TradeRecord; exit?: TradeRecord }>();
    visible.forEach((c) => byDate.set(c.date, { close: c.close }));

    trades.forEach((t) => {
      if (visibleDates.has(t.entryDate)) {
        const row = byDate.get(t.entryDate)!;
        row.entry = t;
      }
      if (visibleDates.has(t.exitDate)) {
        const row = byDate.get(t.exitDate)!;
        row.exit = t;
      }
    });

    return visible.map((c) => {
      const row = byDate.get(c.date)!;
      // Use the recorded execution price when available; fall back to the close.
      return {
        date: c.date,
        shortDate: c.date.slice(5),
        close: c.close,
        volume: c.volume,
        entry: row.entry ? row.entry.entryPrice : null,
        exit: row.exit ? row.exit.exitPrice : null,
        entryReason: row.entry ? `BUY · Trade #${row.entry.id}` : null,
        exitReason: row.exit ? `EXIT · ${row.exit.exitReason}` : null,
        entryPnl: row.entry ? row.entry.pnl : null,
        exitPnl: row.exit ? row.exit.pnl : null,
      };
    });
  }, [candles, trades, range]);

  const visibleTrades = useMemo(() => {
    if (chartData.length === 0) return 0;
    const first = chartData[0].date;
    return trades.filter((t) => t.entryDate >= first).length;
  }, [chartData, trades]);

  const priceDomain = useMemo<[number, number]>(() => {
    if (chartData.length === 0) return [0, 1];
    const values = chartData.map((d) => d.close);
    const min = Math.min(...values);
    const max = Math.max(...values);
    const pad = (max - min) * 0.06 || min * 0.02;
    return [min - pad, max + pad];
  }, [chartData]);

  return (
    <div className="card overflow-hidden p-5 sm:p-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border bg-surface text-primary-light">
            <LineChartIcon className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white">
              Price Action & Simulated Trade Execution
            </h3>
            <p className="mt-0.5 text-xs text-muted">
              Daily closing prices with entry / exit markers · {visibleTrades} trade
              {visibleTrades === 1 ? '' : 's'} in view
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-3 text-[11px] font-medium">
            <span className="flex items-center gap-1.5 text-slate-300">
              <span className="h-2 w-2 rounded-full bg-primary-light" /> Close
            </span>
            <span className="flex items-center gap-1.5 text-slate-300">
              <span className="h-2 w-2 rounded-full bg-positive" /> Entry
            </span>
            <span className="flex items-center gap-1.5 text-slate-300">
              <span className="h-2 w-2 rounded-full bg-negative" /> Exit
            </span>
          </div>

          <div className="flex items-center gap-0.5 rounded-lg border border-border bg-surface p-0.5">
            {(['3M', '6M', '1Y', 'ALL'] as RangeKey[]).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setRange(key)}
                className={cn(
                  'rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors',
                  range === key
                    ? 'bg-primary/15 text-primary-light'
                    : 'text-muted hover:text-white'
                )}
              >
                {key}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Chart */}
      <div className="mt-5 h-[340px] w-full sm:h-[380px]">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={chartData} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="closeFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#3b82f6" stopOpacity={0.28} />
                <stop offset="100%" stopColor="#3b82f6" stopOpacity={0} />
              </linearGradient>
            </defs>

            <CartesianGrid strokeDasharray="4 4" stroke="#1e293b" vertical={false} />
            <XAxis
              dataKey="shortDate"
              stroke="#64748b"
              fontSize={11}
              tickLine={false}
              axisLine={{ stroke: '#1e293b' }}
              minTickGap={40}
              tickMargin={10}
            />
            <YAxis
              stroke="#64748b"
              fontSize={11}
              domain={priceDomain}
              tickLine={false}
              axisLine={false}
              width={64}
              tickFormatter={(v: number) => formatCompact(v)}
            />
            <Tooltip
              cursor={{ stroke: '#334155', strokeDasharray: '4 4' }}
              content={({ active, payload, label }) => {
                if (!active || !payload || payload.length === 0) return null;
                const data = payload[0].payload as (typeof chartData)[number];
                return (
                  <div className="min-w-[190px] rounded-xl border border-border-strong bg-card/95 p-3.5 text-xs shadow-2xl backdrop-blur">
                    <p className="mb-2 font-mono text-[11px] font-semibold text-slate-300">{label}</p>
                    <p className="font-mono text-sm font-bold text-primary-light">
                      Close {formatINR(data.close, 2)}
                    </p>
                    {data.entry && (
                      <p className="mt-2 rounded-md border border-positive/25 bg-positive/10 px-2 py-1 text-[11px] font-semibold text-positive">
                        {data.entryReason} @ {formatINR(data.entry, 2)}
                      </p>
                    )}
                    {data.exit && (
                      <p className="mt-1.5 rounded-md border border-negative/25 bg-negative/10 px-2 py-1 text-[11px] font-semibold text-negative">
                        {data.exitReason} @ {formatINR(data.exit, 2)}
                        {data.exitPnl !== null && (
                          <span className="ml-1">
                            ({data.exitPnl >= 0 ? '+' : ''}
                            {formatINR(data.exitPnl, 0)})
                          </span>
                        )}
                      </p>
                    )}
                  </div>
                );
              }}
            />

            <Area
              type="monotone"
              dataKey="close"
              stroke="#3b82f6"
              strokeWidth={2}
              fill="url(#closeFill)"
              dot={false}
              activeDot={{ r: 4, fill: '#60a5fa', stroke: '#0b1220', strokeWidth: 2 }}
              name="Close Price"
            />
            <Line
              type="monotone"
              dataKey="close"
              stroke="transparent"
              dot={false}
              legendType="none"
              activeDot={false}
            />
            <Scatter dataKey="entry" fill="#10b981" shape="circle" isAnimationActive={false} />
            <Scatter dataKey="exit" fill="#f43f5e" shape="circle" isAnimationActive={false} />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
