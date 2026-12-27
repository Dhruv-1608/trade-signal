'use client';

import React, { useState, useMemo } from 'react';
import { getSupportedSymbols, loadStockDataset } from '@/lib/market/loader';
import { runBacktestSimulation } from '@/lib/backtest/engine';
import { DEFAULT_RISK_CONFIG } from '@/lib/trading/risk';
import { DEFAULT_WEIGHTS } from '@/lib/trading/scoring';
import { BarChart2, TrendingUp, ShieldAlert, Award } from 'lucide-react';

export default function BacktestPage() {
  const symbols = getSupportedSymbols();
  const [selectedSymbol, setSelectedSymbol] = useState(symbols[0]);
  const dataset = useMemo(() => loadStockDataset(selectedSymbol), [selectedSymbol]);

  const summary = useMemo(() => {
    return runBacktestSimulation(dataset.candles, DEFAULT_WEIGHTS, DEFAULT_RISK_CONFIG);
  }, [dataset]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 bg-card p-6 rounded-xl border border-border">
        <div>
          <h1 className="text-2xl font-bold text-white">Historical Backtest Simulation</h1>
          <p className="text-sm text-muted mt-1">Run deterministic event-driven backtests with transaction costs for {selectedSymbol}.</p>
        </div>
        <select
          value={selectedSymbol}
          onChange={(e) => setSelectedSymbol(e.target.value)}
          className="bg-background border border-border text-white px-3 py-2 rounded-lg text-sm focus:outline-none focus:border-primary"
        >
          {symbols.map((sym) => (
            <option key={sym} value={sym}>{sym}</option>
          ))}
        </select>
      </div>

      {/* Performance Metrics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="p-6 rounded-xl bg-card border border-border space-y-1">
          <span className="text-xs text-muted font-semibold uppercase tracking-wider">Net Return</span>
          <div className={`text-3xl font-extrabold ${summary.netReturnPct >= 0 ? 'text-positive' : 'text-negative'}`}>
            {summary.netReturnPct}%
          </div>
          <span className="text-xs text-muted">Final Capital: ₹{summary.finalCapital.toLocaleString()}</span>
        </div>

        <div className="p-6 rounded-xl bg-card border border-border space-y-1">
          <span className="text-xs text-muted font-semibold uppercase tracking-wider">Win Rate</span>
          <div className="text-3xl font-extrabold text-white">{summary.winRate}%</div>
          <span className="text-xs text-muted">Total Trades: {summary.totalTrades}</span>
        </div>

        <div className="p-6 rounded-xl bg-card border border-border space-y-1">
          <span className="text-xs text-muted font-semibold uppercase tracking-wider">Max Drawdown</span>
          <div className="text-3xl font-extrabold text-negative">{summary.maxDrawdownPct}%</div>
          <span className="text-xs text-muted">Risk limit: 10%</span>
        </div>

        <div className="p-6 rounded-xl bg-card border border-border space-y-1">
          <span className="text-xs text-muted font-semibold uppercase tracking-wider">Profit Factor</span>
          <div className="text-3xl font-extrabold text-white">{summary.profitFactor}</div>
          <span className="text-xs text-muted">Sharpe Ratio: {summary.sharpeRatio}</span>
        </div>
      </div>

      {/* Trade Journal Table */}
      <div className="p-6 rounded-xl bg-card border border-border space-y-4">
        <h3 className="text-lg font-bold text-white">Trade Journal Audit Trail</h3>
        {summary.trades.length === 0 ? (
          <p className="text-sm text-muted">No trades triggered under current strict parameter thresholds for this dataset slice.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-border text-xs text-muted uppercase">
                  <th className="py-3 px-4">#</th>
                  <th className="py-3 px-4">Entry Date</th>
                  <th className="py-3 px-4">Exit Date</th>
                  <th className="py-3 px-4">Entry Price</th>
                  <th className="py-3 px-4">Exit Price</th>
                  <th className="py-3 px-4">Shares</th>
                  <th className="py-3 px-4">PnL (₹)</th>
                  <th className="py-3 px-4">Return</th>
                  <th className="py-3 px-4">Exit Reason</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border text-sm">
                {summary.trades.map((t) => (
                  <tr key={t.id} className="hover:bg-background/50">
                    <td className="py-3 px-4 font-mono">{t.id}</td>
                    <td className="py-3 px-4">{t.entryDate}</td>
                    <td className="py-3 px-4">{t.exitDate}</td>
                    <td className="py-3 px-4">₹{t.entryPrice}</td>
                    <td className="py-3 px-4">₹{t.exitPrice}</td>
                    <td className="py-3 px-4">{t.shares}</td>
                    <td className={`py-3 px-4 font-bold ${t.pnl >= 0 ? 'text-positive' : 'text-negative'}`}>
                      ₹{t.pnl}
                    </td>
                    <td className={`py-3 px-4 font-bold ${t.netReturnPct >= 0 ? 'text-positive' : 'text-negative'}`}>
                      {t.netReturnPct}%
                    </td>
                    <td className="py-3 px-4 text-xs text-muted">{t.exitReason}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
