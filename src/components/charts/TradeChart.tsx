'use client';

import React from 'react';
import { ResponsiveContainer, ComposedChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, Scatter } from 'recharts';
import { OHLCV } from '@/lib/types/market';
import { TradeRecord } from '@/lib/backtest/engine';

interface TradeChartProps {
  candles: OHLCV[];
  trades: TradeRecord[];
}

export function TradeChart({ candles, trades }: TradeChartProps) {
  // Format data for Recharts
  const chartData = candles.map((c) => {
    // Check if this date has a trade entry or exit
    const entryTrade = trades.find(t => t.entryDate === c.date);
    const exitTrade = trades.find(t => t.exitDate === c.date);

    return {
      date: c.date,
      close: c.close,
      volume: c.volume,
      entry: entryTrade ? c.close : null,
      exit: exitTrade ? c.close : null,
      entryReason: entryTrade ? `BUY (Trade #${entryTrade.id})` : null,
      exitReason: exitTrade ? `EXIT: ${exitTrade.exitReason}` : null,
    };
  });

  return (
    <div className="p-6 rounded-xl bg-card border border-border space-y-4 shadow-lg">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
        <div>
          <h3 className="text-lg font-bold text-white">Price Action & Simulated Trade Execution Overlay</h3>
          <p className="text-xs text-muted">Daily OHLCV closing prices with quantitative entry (BUY) and exit (SELL) markers.</p>
        </div>
        <div className="flex items-center space-x-4 text-xs font-medium">
          <div className="flex items-center space-x-1.5">
            <span className="w-3 h-3 rounded-full bg-positive inline-block"></span>
            <span className="text-gray-300">Buy / Entry</span>
          </div>
          <div className="flex items-center space-x-1.5">
            <span className="w-3 h-3 rounded-full bg-negative inline-block"></span>
            <span className="text-gray-300">Exit / Stop Loss</span>
          </div>
        </div>
      </div>

      <div className="h-[380px] w-full pt-4">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" vertical={false} />
            <XAxis dataKey="date" stroke="#6b7280" fontSize={11} tickLine={false} />
            <YAxis stroke="#6b7280" fontSize={11} domain={['auto', 'auto']} tickLine={false} />
            <Tooltip
              content={({ active, payload, label }) => {
                if (active && payload && payload.length) {
                  const data = payload[0].payload;
                  return (
                    <div className="bg-card border border-border p-3 rounded-lg shadow-xl text-xs space-y-1">
                      <p className="font-bold text-white">{label}</p>
                      <p className="text-primary font-medium">Close Price: ₹{data.close}</p>
                      {data.entry && <p className="text-positive font-bold">🟢 {data.entryReason} @ ₹{data.close}</p>}
                      {data.exit && <p className="text-negative font-bold">🔴 {data.exitReason} @ ₹{data.close}</p>}
                    </div>
                  );
                }
                return null;
              }}
            />
            <Line type="monotone" dataKey="close" stroke="#3b82f6" strokeWidth={2} dot={false} name="Close Price" />
            <Scatter dataKey="entry" fill="#10b981" shape="circle" />
            <Scatter dataKey="exit" fill="#ef4444" shape="circle" />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
