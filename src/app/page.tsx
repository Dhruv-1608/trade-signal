import Link from 'next/link';
import { ArrowRight, ShieldCheck, Cpu, BarChart3, Layers, Lock } from 'lucide-react';

export default function LandingPage() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
      <div className="text-center max-w-3xl mx-auto space-y-6">
        <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-semibold">
          <Lock className="w-3.5 h-3.5" />
          <span>Dumroo Hackathon 2026 &bull; Deterministic & Explainable</span>
        </div>
        <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-white">
          Five Factors. <span className="text-primary">One Informed Decision.</span>
        </h1>
        <p className="text-lg text-muted">
          TradeSignal is a rigorous, rule-based quantitative trading decision system and historical backtesting engine built for NSE equities. No AI hype, no chatbots—pure transparent mathematics.
        </p>
        <div className="flex justify-center space-x-4 pt-4">
          <Link
            href="/dashboard"
            className="flex items-center space-x-2 px-6 py-3 rounded-lg bg-primary hover:bg-primary/90 text-white font-medium transition-colors shadow-lg shadow-primary/20"
          >
            <span>Launch Dashboard</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            href="/methodology"
            className="flex items-center space-x-2 px-6 py-3 rounded-lg bg-card hover:bg-card/80 border border-border text-gray-200 font-medium transition-colors"
          >
            <span>Read Methodology</span>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mt-20">
        <div className="p-6 rounded-xl bg-card border border-border space-y-3">
          <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
            <Layers className="w-5 h-5" />
          </div>
          <h3 className="text-lg font-bold text-white">5 Core Factors</h3>
          <p className="text-sm text-muted">
            Evaluates Trend Strength, Momentum, Volume Confirmation, Volatility & Risk, and Breakout Quality Score with configurable weights.
          </p>
        </div>

        <div className="p-6 rounded-xl bg-card border border-border space-y-3">
          <div className="w-10 h-10 rounded-lg bg-positive/10 flex items-center justify-center text-positive">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <h3 className="text-lg font-bold text-white">Strict Risk Controls</h3>
          <p className="text-sm text-muted">
            Enforces 1% risk per trade, ATR-based stop-loss & take-profit targets, 25% max allocation, and 10% maximum drawdown limits.
          </p>
        </div>

        <div className="p-6 rounded-xl bg-card border border-border space-y-3">
          <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
            <BarChart3 className="w-5 h-5" />
          </div>
          <h3 className="text-lg font-bold text-white">Backtest & Ablation</h3>
          <p className="text-sm text-muted">
            Run deterministic chronological backtests with transaction costs and evaluate factor sensitivity via 6 ablation experiments.
          </p>
        </div>
      </div>
    </div>
  );
}
