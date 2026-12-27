'use client';

import React, { useState, useMemo } from 'react';
import { getSupportedSymbols, loadStockDataset } from '@/lib/market/loader';
import { runAblationExperiments } from '@/lib/backtest/ablation';
import { DEFAULT_RISK_CONFIG } from '@/lib/trading/risk';
import { Cpu } from 'lucide-react';

export default function ResearchPage() {
  const symbols = getSupportedSymbols();
  const [selectedSymbol, setSelectedSymbol] = useState(symbols[0]);
  const dataset = useMemo(() => loadStockDataset(selectedSymbol), [selectedSymbol]);

  const ablationResults = useMemo(() => {
    return runAblationExperiments(dataset.candles, DEFAULT_RISK_CONFIG);
  }, [dataset]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 bg-card p-6 rounded-xl border border-border">
        <div>
          <h1 className="text-2xl font-bold text-white">Factor Ablation & Sensitivity Analysis</h1>
          <p className="text-sm text-muted mt-1">Evaluate the marginal contribution of each factor by removing it and renormalizing remaining weights.</p>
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

      <div className="p-6 rounded-xl bg-card border border-border space-y-4">
        <h3 className="text-lg font-bold text-white flex items-center space-x-2">
          <Cpu className="w-5 h-5 text-primary" />
          <span>Ablation Experiment Results ({selectedSymbol})</span>
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-border text-xs text-muted uppercase">
                <th className="py-3 px-4">Experiment Name</th>
                <th className="py-3 px-4">Net Return</th>
                <th className="py-3 px-4">Win Rate</th>
                <th className="py-3 px-4">Total Trades</th>
                <th className="py-3 px-4">Profit Factor</th>
                <th className="py-3 px-4">Max Drawdown</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-sm">
              {ablationResults.map((res) => (
                <tr key={res.experimentName} className="hover:bg-background/50">
                  <td className="py-3 px-4 font-semibold text-white">{res.experimentName}</td>
                  <td className={`py-3 px-4 font-bold ${res.summary.netReturnPct >= 0 ? 'text-positive' : 'text-negative'}`}>
                    {res.summary.netReturnPct}%
                  </td>
                  <td className="py-3 px-4">{res.summary.winRate}%</td>
                  <td className="py-3 px-4">{res.summary.totalTrades}</td>
                  <td className="py-3 px-4">{res.summary.profitFactor}</td>
                  <td className="py-3 px-4 text-negative">{res.summary.maxDrawdownPct}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
