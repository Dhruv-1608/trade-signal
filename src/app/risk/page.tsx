import React from 'react';
import { DEFAULT_RISK_CONFIG } from '@/lib/trading/risk';
import { ShieldAlert, CheckCircle2 } from 'lucide-react';

export default function RiskPage() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="bg-card p-6 rounded-xl border border-border">
        <h1 className="text-2xl font-bold text-white">Risk Management & Capital Protection</h1>
        <p className="text-sm text-muted mt-1">Configured simulation parameters and risk enforcement rules for TradeSignal.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="p-6 rounded-xl bg-card border border-border space-y-2">
          <span className="text-xs text-muted font-semibold uppercase tracking-wider">Initial Capital</span>
          <div className="text-3xl font-extrabold text-white">₹{DEFAULT_RISK_CONFIG.initialCapital.toLocaleString()}</div>
          <span className="text-xs text-muted">Simulated starting account balance</span>
        </div>

        <div className="p-6 rounded-xl bg-card border border-border space-y-2">
          <span className="text-xs text-muted font-semibold uppercase tracking-wider">Risk Per Trade</span>
          <div className="text-3xl font-extrabold text-primary">{DEFAULT_RISK_CONFIG.riskPerTradePct}%</div>
          <span className="text-xs text-muted">Maximum risk per position based on ATR stop-loss</span>
        </div>

        <div className="p-6 rounded-xl bg-card border border-border space-y-2">
          <span className="text-xs text-muted font-semibold uppercase tracking-wider">Max Drawdown Limit</span>
          <div className="text-3xl font-extrabold text-negative">{DEFAULT_RISK_CONFIG.maxDrawdownLimitPct}%</div>
          <span className="text-xs text-muted">Circuit breaker blocking new entries when breached</span>
        </div>
      </div>

      <div className="p-6 rounded-xl bg-card border border-border space-y-4">
        <h3 className="text-lg font-bold text-white">Enforced Risk Rules</h3>
        <div className="space-y-3">
          {[
            'ATR-based stop-loss set at Entry - 2 * ATR to protect against volatility swings.',
            'ATR-based profit target set at Entry + 3 * ATR for disciplined risk-reward ratio (1:1.5).',
            'Maximum allocation per equity restricted to 25% of total portfolio capital.',
            'No leverage, no margin trading, and no short selling permitted.',
            'Transaction costs (brokerage, STT, exchange txn, GST, stamp duty) deducted on every trade execution.',
          ].map((rule, idx) => (
            <div key={idx} className="flex items-start space-x-3">
              <CheckCircle2 className="w-5 h-5 text-positive flex-shrink-0 mt-0.5" />
              <span className="text-sm text-gray-300">{rule}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
