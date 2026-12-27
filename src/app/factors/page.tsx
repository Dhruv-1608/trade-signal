'use client';

import React, { useState, useMemo } from 'react';
import { getSupportedSymbols, loadStockDataset } from '@/lib/market/loader';
import { calculateTrendFactor } from '@/lib/factors/trend';
import { calculateMomentumFactor } from '@/lib/factors/momentum';
import { calculateVolumeFactor } from '@/lib/factors/volume';
import { calculateVolatilityFactor } from '@/lib/factors/volatility';
import { calculateBreakoutFactor } from '@/lib/factors/breakout';

export default function FactorsPage() {
  const symbols = getSupportedSymbols();
  const [selectedSymbol, setSelectedSymbol] = useState(symbols[0]);
  const dataset = useMemo(() => loadStockDataset(selectedSymbol), [selectedSymbol]);
  const latestIndex = dataset.candles.length - 1;

  const trend = useMemo(() => calculateTrendFactor(dataset.candles, latestIndex), [dataset, latestIndex]);
  const momentum = useMemo(() => calculateMomentumFactor(dataset.candles, latestIndex), [dataset, latestIndex]);
  const volume = useMemo(() => calculateVolumeFactor(dataset.candles, latestIndex), [dataset, latestIndex]);
  const volatility = useMemo(() => calculateVolatilityFactor(dataset.candles, latestIndex), [dataset, latestIndex]);
  const breakout = useMemo(() => calculateBreakoutFactor(dataset.candles, latestIndex), [dataset, latestIndex]);

  const factors = [
    { name: 'Factor 1: Trend Strength', weight: '25%', data: trend, indicators: 'EMA 20, EMA 50, SMA 200' },
    { name: 'Factor 2: Momentum', weight: '20%', data: momentum, indicators: 'RSI 14, MACD (12, 26, 9)' },
    { name: 'Factor 3: Volume Confirmation', weight: '20%', data: volume, indicators: '20-session Avg Volume, Relative Volume' },
    { name: 'Factor 4: Volatility and Risk', weight: '15%', data: volatility, indicators: 'ATR 14, ATR Percentage' },
    { name: 'Factor 5: Breakout Quality Score', weight: '20%', data: breakout, indicators: '20-Session Resistance, Closing Strength' },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 bg-card p-6 rounded-xl border border-border">
        <div>
          <h1 className="text-2xl font-bold text-white">Factor Analysis & Indicator Deep Dive</h1>
          <p className="text-sm text-muted mt-1">Examine normalized 0-100 scores and underlying indicators for {selectedSymbol}.</p>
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

      <div className="space-y-6">
        {factors.map((f) => (
          <div key={f.name} className="p-6 rounded-xl bg-card border border-border space-y-4">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2">
              <div>
                <h3 className="text-lg font-bold text-white">{f.name}</h3>
                <span className="text-xs text-muted">Indicators used: {f.indicators}</span>
              </div>
              <div className="flex items-center space-x-3">
                <span className="text-xs px-2.5 py-1 rounded bg-background text-primary font-semibold">Weight: {f.weight}</span>
                <span className="text-2xl font-extrabold text-white">{f.data.score} <span className="text-xs font-normal text-muted">/ 100</span></span>
              </div>
            </div>
            <p className="text-sm text-gray-300">{f.data.details}</p>
            <div className="bg-background p-4 rounded-lg border border-border">
              <span className="text-xs font-semibold text-muted uppercase tracking-wider block mb-2">Calculated Metrics</span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {Object.entries(f.data.metrics).map(([k, v]) => (
                  <div key={k}>
                    <span className="text-xs text-muted block capitalize">{k.replace(/([A-Z])/g, ' $1')}</span>
                    <span className="text-sm font-bold text-white">{String(v)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
