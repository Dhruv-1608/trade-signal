import React from 'react';
import { BookOpen } from 'lucide-react';

export default function MethodologyPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="bg-card p-6 rounded-xl border border-border space-y-2">
        <h1 className="text-2xl font-bold text-white flex items-center space-x-2">
          <BookOpen className="w-6 h-6 text-primary" />
          <span>Methodology & System Architecture</span>
        </h1>
        <p className="text-sm text-muted">TradeSignal &bull; Dumroo Hackathon 2026 Documentation</p>
      </div>

      <div className="p-6 rounded-xl bg-card border border-border space-y-4">
        <h3 className="text-lg font-bold text-white">1. Core Design Philosophy</h3>
        <p className="text-sm text-gray-300">
          TradeSignal is strictly deterministic and rule-based. It does not use machine learning, large language models, or artificial intelligence for price prediction or trade generation. All factor evaluations, composite scores, and risk checks are computed via transparent quantitative formulas.
        </p>
      </div>

      <div className="p-6 rounded-xl bg-card border border-border space-y-4">
        <h3 className="text-lg font-bold text-white">2. The Five Trading Factors</h3>
        <ul className="list-disc list-inside text-sm text-gray-300 space-y-2">
          <li><strong className="text-white">Trend Strength (25%):</strong> Evaluates EMA 20, EMA 50, and SMA 200 alignment.</li>
          <li><strong className="text-white">Momentum (20%):</strong> Combines RSI 14 and MACD (12, 26, 9) histogram direction.</li>
          <li><strong className="text-white">Volume Confirmation (20%):</strong> Analyzes relative volume against 20-session average and price direction.</li>
          <li><strong className="text-white">Volatility and Risk (15%):</strong> Uses ATR 14 and ATR percentage to assess volatility regimes.</li>
          <li><strong className="text-white">Breakout Quality Score (20%):</strong> Original experimental factor measuring breakout distance above 20-session resistance and candle closing strength.</li>
        </ul>
      </div>

      <div className="p-6 rounded-xl bg-card border border-border space-y-4">
        <h3 className="text-lg font-bold text-white">3. Execution & Transaction Costs</h3>
        <p className="text-sm text-gray-300">
          Signals are computed at market close on daily OHLCV candles. Orders are executed at the next session open price. Transaction costs include brokerage (0.03% or max ₹20), STT (0.1% on sell side), exchange turnover charges, GST (18%), and stamp duty (0.015% on buy side).
        </p>
      </div>
    </div>
  );
}
