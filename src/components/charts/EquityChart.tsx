'use client';

import React, { useMemo } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { EquityCurvePoint } from '@/lib/backtest/engine';
import { useChartPalette } from '@/lib/hooks/useChartPalette';
import { cn, formatCompact, formatINR, formatPct } from '@/lib/utils';

interface EquityChartProps {
  equityCurve: EquityCurvePoint[];
  initialCapital: number;
}

export function EquityChart({ equityCurve, initialCapital }: EquityChartProps) {
  const palette = useChartPalette();
  const data = useMemo(
    () =>
      equityCurve.map((p) => ({
        date: p.date,
        shortDate: p.date.slice(2),
        equity: p.equity,
        benchmark: p.benchmarkEquity,
        drawdown: -Math.abs(p.drawdownPct),
      })),
    [equityCurve]
  );

  return (
    <div className="card overflow-hidden p-4 sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <span className="section-title">Performance</span>
          <h3 className="mt-1 text-[16px] font-semibold text-foreground">Equity curve vs. buy & hold</h3>
          <p className="mt-1 text-[11.5px] leading-relaxed text-muted">
            Mark-to-market portfolio value compared with a passive benchmark from{' '}
            {formatINR(initialCapital)} starting capital.
          </p>
        </div>
        <ChartLegend swatch={palette.primary} label="Strategy equity" secondary={palette.neutral} secondaryLabel="Buy & hold" />
      </div>

      <div className="mt-5 h-[320px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="equityFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={palette.areaFrom} stopOpacity={0.35} />
                <stop offset="100%" stopColor={palette.areaTo} stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="4 4" stroke={palette.grid} vertical={false} />
            <XAxis
              dataKey="shortDate"
              stroke={palette.axis}
              fontSize={11}
              tickLine={false}
              axisLine={{ stroke: palette.axisLine }}
              minTickGap={50}
              tickMargin={10}
            />
            <YAxis
              stroke={palette.axis}
              fontSize={11}
              tickLine={false}
              axisLine={false}
              width={64}
              tickFormatter={(v: number) => formatCompact(v)}
            />
            <Tooltip
              cursor={{ stroke: palette.cursor, strokeDasharray: '4 4' }}
              content={({ active, payload, label }) => {
                if (!active || !payload || payload.length === 0) return null;
                const p = payload[0].payload;
                return (
                  <div className="min-w-[170px] rounded-xl border border-border-strong bg-card/95 p-3 text-xs shadow-2xl backdrop-blur">
                    <p className="mb-1.5 font-mono text-[11px] font-semibold text-body">
                      {label}
                    </p>
                    <p className="font-mono font-bold text-primary-light">
                      Strategy: {formatINR(p.equity)}
                    </p>
                    <p className="font-mono text-muted">Buy & hold: {formatINR(p.benchmark)}</p>
                  </div>
                );
              }}
            />
            <Area
              type="monotone"
              dataKey="benchmark"
              stroke={palette.neutral}
              strokeWidth={1.5}
              strokeDasharray="5 5"
              fill="transparent"
              dot={false}
              isAnimationActive={false}
            />
            <Area
              type="monotone"
              dataKey="equity"
              stroke={palette.primary}
              strokeWidth={2.2}
              fill="url(#equityFill)"
              dot={false}
              activeDot={{ r: 4, fill: palette.primarySoft, stroke: palette.tooltipBg, strokeWidth: 2 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Drawdown strip */}
      <div className="mt-6 border-t border-border pt-5">
        <div className="mb-3 flex items-center justify-between">
          <span className="section-title">Drawdown %</span>
          <span className="text-[11px] text-muted">Lower is worse · 10% circuit breaker</span>
        </div>
        <div className="h-[110px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 0, right: 12, left: 0, bottom: 0 }}>
              <XAxis dataKey="shortDate" hide />
              <YAxis hide domain={['auto', 0]} />
              <Tooltip
                cursor={{ fill: 'rgba(148,163,184,0.06)' }}
                formatter={(value: number) => [`${value.toFixed(2)}%`, 'Drawdown']}
                labelFormatter={(label) => `Date ${label}`}
                contentStyle={{
                  background: palette.tooltipBg,
                  border: `1px solid ${palette.tooltipBorder}`,
                  borderRadius: 12,
                  fontSize: 12,
                }}
                labelStyle={{ color: palette.tooltipMuted }}
                itemStyle={{ color: palette.negative }}
              />
              <Bar dataKey="drawdown" isAnimationActive={false}>
                {data.map((d, i) => (
                  <Cell
                    key={i}
                    fill={
                      d.drawdown <= -8
                        ? palette.negative
                        : d.drawdown <= -4
                        ? palette.warning
                        : palette.neutral
                    }
                    fillOpacity={0.85}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}

function ChartLegend({
  swatch,
  label,
  secondary,
  secondaryLabel,
}: {
  swatch: string;
  label: string;
  secondary?: string;
  secondaryLabel?: string;
}) {
  return (
    <div className="flex items-center gap-4 text-[11px] font-medium text-body">
      <span className="flex items-center gap-1.5">
        <span className="h-2 w-2 rounded-full" style={{ backgroundColor: swatch }} />
        {label}
      </span>
      {secondary && secondaryLabel && (
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full" style={{ backgroundColor: secondary }} />
          {secondaryLabel}
        </span>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Monthly returns heatmap                                                   */
/* -------------------------------------------------------------------------- */

interface MonthlyReturnsProps {
  monthlyReturns: Record<string, number>;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function MonthlyReturnsHeatmap({ monthlyReturns }: MonthlyReturnsProps) {
  const palette = useChartPalette();
  const years = useMemo(() => {
    const set = new Set<string>();
    Object.keys(monthlyReturns).forEach((k) => set.add(k.slice(0, 4)));
    return Array.from(set).sort();
  }, [monthlyReturns]);

  if (years.length === 0) return null;

  const maxAbs = Math.max(
    1,
    ...Object.values(monthlyReturns).map((v) => Math.abs(v))
  );

  return (
    <div className="card overflow-hidden p-4 sm:p-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span className="section-title">Seasonality</span>
          <h3 className="mt-1 text-[16px] font-semibold text-foreground">Monthly returns</h3>
        </div>
        <div className="flex items-center gap-1.5 text-[11px] text-muted">
          <span>Loss</span>
          <span className="h-2.5 w-6 rounded-sm bg-negative/50" />
          <span className="h-2.5 w-6 rounded-sm bg-overlay/[0.06]" />
          <span className="h-2.5 w-6 rounded-sm bg-positive/50" />
          <span>Gain</span>
        </div>
      </div>

      <div className="mt-5 overflow-x-auto no-scrollbar">
        <div
          className="grid min-w-[640px] gap-1"
          style={{ gridTemplateColumns: `56px repeat(12, minmax(0, 1fr))` }}
        >
          {/* Header row */}
          <div />
          {MONTHS.map((m) => (
            <div key={m} className="pb-1 text-center text-[10px] font-semibold uppercase tracking-wider text-muted">
              {m}
            </div>
          ))}

          {/* Year rows */}
          {years.map((year) => (
            <React.Fragment key={year}>
              <div className="flex items-center pr-2 text-xs font-semibold text-body">
                {year}
              </div>
              {MONTHS.map((_, idx) => {
                const key = `${year}-${String(idx + 1).padStart(2, '0')}`;
                const value = monthlyReturns[key];
                if (value === undefined) {
                  return (
                    <div
                      key={key}
                      className="h-9 rounded-md border border-border/60 bg-surface/50"
                    />
                  );
                }
                const intensity = Math.min(1, Math.abs(value) / maxAbs);
                const isPos = value >= 0;
                return (
                  <div
                    key={key}
                    title={`${key}: ${formatPct(value)}`}
                    className="flex h-9 items-center justify-center rounded-md text-[11px] font-semibold tabular-nums transition-transform hover:scale-[1.06]"
                    style={{
                      backgroundColor: isPos
                        ? `rgba(88,160,120,${0.14 + intensity * 0.6})`
                        : `rgba(194,97,92,${0.14 + intensity * 0.6})`,
                      color: value === 0 ? palette.tooltipMuted : '#ffffff',
                    }}
                  >
                    {value.toFixed(1)}
                  </div>
                );
              })}
            </React.Fragment>
          ))}
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Trade distribution bar chart                                              */
/* -------------------------------------------------------------------------- */

interface TradeDistributionProps {
  trades: Array<{ pnl: number; netReturnPct: number }>;
}

export function TradeDistribution({ trades }: TradeDistributionProps) {
  const palette = useChartPalette();
  const buckets = useMemo(() => {
    const defs = [
      { label: '< -5%', min: -Infinity, max: -5 },
      { label: '-5 to -2%', min: -5, max: -2 },
      { label: '-2 to 0%', min: -2, max: 0 },
      { label: '0 to 2%', min: 0, max: 2 },
      { label: '2 to 5%', min: 2, max: 5 },
      { label: '> 5%', min: 5, max: Infinity },
    ];
    return defs.map((b) => ({
      label: b.label,
      count: trades.filter((t) => t.netReturnPct > b.min && t.netReturnPct <= b.max).length,
      positive: b.min >= 0,
    }));
  }, [trades]);

  const hasData = trades.length > 0;

  return (
    <div className="card overflow-hidden p-4 sm:p-6">
      <div>
        <span className="section-title">Outcome profile</span>
        <h3 className="mt-1 text-[16px] font-semibold text-foreground">Trade return distribution</h3>
      </div>

      {!hasData ? (
        <p className="mt-6 text-sm text-muted">No closed trades to distribute.</p>
      ) : (
        <div className="mt-4 h-[220px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={buckets} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
              <CartesianGrid strokeDasharray="4 4" stroke={palette.grid} vertical={false} />
              <XAxis
                dataKey="label"
                stroke={palette.axis}
                fontSize={10}
                tickLine={false}
                axisLine={{ stroke: palette.axisLine }}
              />
              <YAxis stroke={palette.axis} fontSize={11} tickLine={false} axisLine={false} allowDecimals={false} />
              <Tooltip
                cursor={{ fill: 'rgba(148,163,184,0.06)' }}
                contentStyle={{
                  background: palette.tooltipBg,
                  border: `1px solid ${palette.tooltipBorder}`,
                  borderRadius: 12,
                  fontSize: 12,
                }}
                labelStyle={{ color: palette.tooltipMuted }}
              />
              <Bar dataKey="count" radius={[6, 6, 0, 0]} isAnimationActive={false}>
                {buckets.map((b, i) => (
                  <Cell key={i} fill={b.positive ? palette.positive : palette.negative} fillOpacity={0.8} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
