import React from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  CircleDollarSign,
  Cpu,
  Layers,
  Scale,
  ShieldAlert,
  Sigma,
} from 'lucide-react';
import { Card, PageHeader, Badge } from '@/components/ui';

const SECTIONS = [
  {
    id: 'philosophy',
    number: '01',
    title: 'Core Design Philosophy',
    icon: Layers,
    body: (
      <p className="text-sm leading-relaxed text-slate-300">
        TradeSignal is strictly deterministic and rule-based. It does not use machine learning,
        large language models, or artificial intelligence for price prediction or trade generation.
        All factor evaluations, composite scores and risk checks are computed via transparent
        quantitative formulas from historical OHLCV candles.
      </p>
    ),
  },
  {
    id: 'factors',
    number: '02',
    title: 'The Five Trading Factors',
    icon: Sigma,
    body: (
      <ul className="space-y-3 text-sm text-slate-300">
        {[
          ['Trend Strength (25%)', 'Evaluates EMA 20, EMA 50 and SMA 200 alignment plus price structure.'],
          ['Momentum (20%)', 'Combines RSI 14 positioning with MACD (12, 26, 9) histogram direction.'],
          ['Volume Confirmation (20%)', 'Analyzes relative volume against the 20-session average and price direction.'],
          ['Volatility and Risk (15%)', 'Uses ATR 14 and ATR percentage to classify volatility regimes.'],
          ['Breakout Quality Score (20%)', 'Original experimental factor measuring breakout distance above 20-session resistance and candle closing strength.'],
        ].map(([name, desc]) => (
          <li key={name} className="flex gap-3">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-positive" />
            <span>
              <strong className="text-white">{name}:</strong> {desc}
            </span>
          </li>
        ))}
      </ul>
    ),
  },
  {
    id: 'scoring',
    number: '03',
    title: 'Composite Scoring & Decision Thresholds',
    icon: Scale,
    body: (
      <div className="space-y-4">
        <p className="text-sm leading-relaxed text-slate-300">
          Each factor produces a normalized 0–100 score. The composite score is the weighted sum
          of factor scores after weight normalization, rounded to two decimals.
        </p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {[
            { range: '70 – 100', label: 'BUY candidate', desc: 'When FLAT and risk checks pass', tone: 'positive' as const },
            { range: '45 – 69.99', label: 'STAY OUT', desc: 'Below entry threshold', tone: 'warning' as const },
            { range: '< 45', label: 'STAY OUT / SELL', desc: 'Exit existing LONG positions', tone: 'negative' as const },
          ].map((t) => (
            <div key={t.range} className="rounded-xl border border-border bg-surface p-4">
              <Badge tone={t.tone}>{t.label}</Badge>
              <div className="data-value mt-3 text-xl font-extrabold text-white">{t.range}</div>
              <p className="mt-1 text-xs text-muted">{t.desc}</p>
            </div>
          ))}
        </div>
      </div>
    ),
  },
  {
    id: 'execution',
    number: '04',
    title: 'Execution & Transaction Costs',
    icon: CircleDollarSign,
    body: (
      <p className="text-sm leading-relaxed text-slate-300">
        Signals are computed at market close on daily OHLCV candles. Orders are simulated at the
        next session open. Transaction costs include brokerage (0.03% or max ₹20), STT (0.1% on
        the sell side), exchange turnover charges, GST (18%) and stamp duty (0.015% on the buy
        side).
      </p>
    ),
  },
  {
    id: 'risk',
    number: '05',
    title: 'Risk Controls & Portfolio State',
    icon: ShieldAlert,
    body: (
      <div className="space-y-3">
        <p className="text-sm leading-relaxed text-slate-300">
          The engine is long-only with a binary <code className="rounded bg-surface px-1.5 py-0.5 text-xs text-primary-light">FLAT</code>{' '}
          / <code className="rounded bg-surface px-1.5 py-0.5 text-xs text-primary-light">LONG</code>{' '}
          state machine. No leverage, no short selling.
        </p>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            ['Risk per trade', '1%'],
            ['Max allocation', '25%'],
            ['Max drawdown', '10%'],
            ['Stop / target', '2× / 3× ATR'],
          ].map(([label, value]) => (
            <div key={label} className="rounded-xl border border-border bg-surface px-3.5 py-3">
              <span className="section-title block">{label}</span>
              <span className="data-value mt-1 block text-sm font-bold text-white">{value}</span>
            </div>
          ))}
        </div>
      </div>
    ),
  },
  {
    id: 'ablation',
    number: '06',
    title: 'Factor Ablation Methodology',
    icon: Cpu,
    body: (
      <p className="text-sm leading-relaxed text-slate-300">
        The ablation experiments remove one factor at a time and renormalize the remaining weights
        so they sum to 1. Each experiment is run on identical candles and risk settings with no
        lookahead bias, isolating the marginal contribution of every factor to the overall
        strategy.
      </p>
    ),
  },
];

export default function MethodologyPage() {
  return (
    <div className="mx-auto max-w-5xl space-y-7 px-4 py-8 sm:px-6 lg:px-8">
      <PageHeader
        eyebrow="Documentation"
        title={
          <span className="flex items-center gap-3">
            <BookOpen className="h-6 w-6 text-primary-light" />
            Methodology & Architecture
          </span>
        }
        description="TradeSignal · Dumroo Hackathon 2026. A complete reference for how signals are computed, scored, risk-checked and simulated."
      />

      {/* Table of contents */}
      <Card className="p-5">
        <span className="section-title">Contents</span>
        <div className="mt-3 flex flex-wrap gap-2">
          {SECTIONS.map((s) => (
            <a
              key={s.id}
              href={`#${s.id}`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-medium text-slate-300 transition-colors hover:border-border-strong hover:text-white"
            >
              <span className="data-value text-[10px] text-primary-light">{s.number}</span>
              {s.title}
            </a>
          ))}
        </div>
      </Card>

      {/* Sections */}
      <div className="space-y-5">
        {SECTIONS.map((section) => {
          const Icon = section.icon;
          return (
            <section key={section.id} id={section.id} className="scroll-mt-24">
              <Card className="p-6">
                <div className="flex items-start gap-4">
                  <div className="flex flex-col items-center gap-2">
                    <span className="data-value text-xs font-bold text-primary-light">
                      {section.number}
                    </span>
                    <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-surface text-primary-light">
                      <Icon className="h-5 w-5" />
                    </div>
                  </div>
                  <div className="min-w-0 flex-1">
                    <h2 className="text-lg font-bold text-white">{section.title}</h2>
                    <div className="mt-3">{section.body}</div>
                  </div>
                </div>
              </Card>
            </section>
          );
        })}
      </div>

      {/* Footer navigation */}
      <Card className="flex flex-col items-center justify-between gap-4 p-6 sm:flex-row">
        <div>
          <h3 className="text-sm font-bold text-white">Explore the system in action</h3>
          <p className="mt-1 text-xs text-muted">
            Jump into the dashboard to see these rules applied to live factor scores.
          </p>
        </div>
        <div className="flex gap-3">
          <Link href="/dashboard" className="btn-primary">
            Open Dashboard
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link href="/backtest" className="btn-secondary">
            Backtest
          </Link>
        </div>
      </Card>
    </div>
  );
}
