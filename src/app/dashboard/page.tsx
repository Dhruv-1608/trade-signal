'use client';

import React, { useState, useMemo } from 'react';
import { getSupportedSymbols, loadStockDataset } from '@/lib/market/loader';
import { calculateTrendFactor } from '@/lib/factors/trend';
import { calculateMomentumFactor } from '@/lib/factors/momentum';
import { calculateVolumeFactor } from '@/lib/factors/volume';
import { calculateVolatilityFactor } from '@/lib/factors/volatility';
import { calculateBreakoutFactor } from '@/lib/factors/breakout';
import { calculateCompositeScore, DEFAULT_WEIGHTS } from '@/lib/trading/scoring';
import { evaluateDecision } from '@/lib/trading/decisions';
import { evaluateRisk, DEFAULT_RISK_CONFIG } from '@/lib/trading/risk';
import { ShieldCheck, AlertTriangle, Layers, BarChart3 } from 'lucide-react';
import { TradeChart } from '@/components/charts/TradeChart';
import { runBacktestSimulation } from '@/lib/backtest/engine';
import { fetchLiveStockData } from '@/lib/market/api';

export default function DashboardPage() {
  const symbols = getSupportedSymbols();
  const [selectedSymbol, setSelectedSymbol] = useState(symbols[0]);
  const [liveData, setLiveData] = useState<any>(null);

  const dataset = useMemo(() => loadStockDataset(selectedSymbol), [selectedSymbol]);
  
  // Fetch live data
  React.useEffect(() => {
    fetchLiveStockData(selectedSymbol).then(res => {
      setLiveData({
        ...res,
        dataSource: 'Yahoo Finance (Live Market Feed)',
        downloadDate: new Date().toISOString().split('T')[0]
      });
    }).catch(err => {
      console.error('Failed to fetch live data:', err);
    });
  }, [selectedSymbol]);

  const latestIndex = dataset.candles.length - 1;
  const latestCandle = dataset.candles[latestIndex];

  const trend = useMemo(() => calculateTrendFactor(dataset.candles, latestIndex), [dataset, latestIndex]);
  const momentum = useMemo(() => calculateMomentumFactor(dataset.candles, latestIndex), [dataset, latestIndex]);
  const volume = useMemo(() => calculateVolumeFactor(dataset.candles, latestIndex), [dataset, latestIndex]);
  const volatility = useMemo(() => calculateVolatilityFactor(dataset.candles, latestIndex), [dataset, latestIndex]);
  const breakout = useMemo(() => calculateBreakoutFactor(dataset.candles, latestIndex), [dataset, latestIndex]);
  
  const backtest = useMemo(() => runBacktestSimulation(dataset.candles, DEFAULT_WEIGHTS, DEFAULT_RISK_CONFIG), [dataset]);

  const compositeScore = useMemo(() => {
    return calculateCompositeScore(
      { trend: trend.score, momentum: momentum.score, volume: volume.score, volatility: volatility.score, breakout: breakout.score },
      DEFAULT_WEIGHTS
    );
  }, [trend, momentum, volume, volatility, breakout]);

  const riskStatus = useMemo(() => {
    return evaluateRisk(DEFAULT_RISK_CONFIG.initialCapital, DEFAULT_RISK_CONFIG.initialCapital, latestCandle.close, latestCandle.close * 0.95, DEFAULT_RISK_CONFIG);
  }, [latestCandle]);

  const decision = useMemo(() => {
    return evaluateDecision('FLAT', compositeScore, riskStatus.allowedToTrade);
  }, [compositeScore, riskStatus]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 bg-card p-6 rounded-xl border border-border">
        <div>
          <div className="flex items-center space-x-3">
            <h1 className="text-2xl font-bold text-white">{dataset.name} ({dataset.symbol})</h1>
            <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-primary/10 text-primary border border-primary/20">
              {dataset.exchange}
            </span>
          </div>
          <p className="text-sm text-muted mt-1">
            Dataset Date: <span className="text-white font-medium">{latestCandle.date}</span> 
            {liveData && (
               <span className="text-positive ml-2">&bull; Live Data: {liveData.dataSource}</span>
            )}
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <label className="text-sm text-muted font-medium">Select Stock:</label>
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
      </div>
      
      {/* Dynamic Trade Visual Chart */}
      <TradeChart candles={dataset.candles} trades={backtest.trades} />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="p-6 rounded-xl bg-card border border-border flex flex-col justify-between">
          <div>
            <span className="text-xs text-muted font-semibold uppercase tracking-wider">Composite Score</span>
            <div className="text-4xl font-extrabold text-white mt-2 flex items-baseline space-x-2">
              <span>{compositeScore}</span>
              <span className="text-sm font-normal text-muted">/ 100</span>
            </div>
          </div>
          <div className="mt-4 pt-4 border-t border-border flex items-center justify-between text-xs text-muted">
            <span>Thresholds: BUY {'&ge;'} 70</span>
            <span>Exit {'<'} 45</span>
          </div>
        </div>

        <div className="p-6 rounded-xl bg-card border border-border flex flex-col justify-between">
          <div>
            <span className="text-xs text-muted font-semibold uppercase tracking-wider">Trading Decision</span>
            <div className={`text-3xl font-extrabold mt-2 ${decision.decision === 'BUY' ? 'text-positive' : decision.decision === 'SELL' ? 'text-negative' : 'text-yellow-400'}`}>
              {decision.decision}
            </div>
          </div>
          <div className="mt-4 pt-4 border-t border-border text-xs text-muted">
            State: <span className="text-white font-medium">{decision.state}</span>
          </div>
        </div>

        <div className="p-6 rounded-xl bg-card border border-border flex flex-col justify-between">
          <div>
            <span className="text-xs text-muted font-semibold uppercase tracking-wider">Risk Status</span>
            <div className="flex items-center space-x-2 mt-2">
              {riskStatus.allowedToTrade ? (
                <ShieldCheck className="w-6 h-6 text-positive" />
              ) : (
                <AlertTriangle className="w-6 h-6 text-negative" />
              )}
              <span className="text-lg font-bold text-white">
                {riskStatus.allowedToTrade ? 'Risk Checks Passed' : 'Risk Limit Active'}
              </span>
            </div>
          </div>
          <div className="mt-4 pt-4 border-t border-border text-xs text-muted">
            {riskStatus.reason}
          </div>
        </div>
      </div>

      <div className="p-6 rounded-xl bg-card border border-border space-y-2">
        <h3 className="text-sm font-semibold text-white uppercase tracking-wider">Decision Explanation & Audit Trail</h3>
        <p className="text-sm text-gray-300">{decision.explanation}</p>
      </div>

      <div className="space-y-4">
        <h2 className="text-lg font-bold text-white flex items-center space-x-2">
          <Layers className="w-5 h-5 text-primary" />
          <span>Five Factor Breakdown</span>
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          {[
            { name: 'Trend Strength', weight: '25%', res: trend },
            { name: 'Momentum', weight: '20%', res: momentum },
            { name: 'Volume Confirmation', weight: '20%', res: volume },
            { name: 'Volatility & Risk', weight: '15%', res: volatility },
            { name: 'Breakout Quality', weight: '20%', res: breakout },
          ].map((f) => (
            <div key={f.name} className="p-4 rounded-xl bg-card border border-border flex flex-col justify-between space-y-3">
              <div>
                <div className="flex justify-between items-center">
                  <span className="text-xs font-semibold text-muted">{f.name}</span>
                  <span className="text-xs px-2 py-0.5 rounded bg-background text-primary">{f.weight}</span>
                </div>
                <div className="text-2xl font-bold text-white mt-2">{f.res.score}</div>
              </div>
              <p className="text-xs text-muted line-clamp-3">{f.res.details}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
