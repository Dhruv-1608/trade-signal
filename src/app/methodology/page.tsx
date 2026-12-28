'use client';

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
  Database,
  FlaskConical,
} from 'lucide-react';
import { useApp } from '@/lib/context/AppContext';
import { Breadcrumbs } from '@/components/layout/Breadcrumbs';
import { Card, PageHeader, Badge, Reveal } from '@/components/ui';

const SECTIONS = [
  {
    id: 'philosophy',
    number: '01',
    title: 'Core Design Philosophy',
    icon: Layers,
    body: (
      <p className="text-sm leading-relaxed text-body">
        TradeSignal is strictly deterministic and rule-based. It does not use machine learning,
        large language models, or artificial intelligence for price prediction or trade generation.
        All factor evaluations, composite scores and risk checks are computed via transparent
        quantitative formulas from historical OHLCV candles.
      </p>
    ),
  },
  {
    id: 'data',
    number: '02',
    title: 'Market Data & Provenance',
    icon: Database,
    body: (
      <div className="space-y-4">
        <p className="text-sm leading-relaxed text-body">
          Daily OHLCV candles for NSE equities are fetched server-side from Yahoo Finance
          (<code className="rounded bg-surface px-1.5 py-0.5 text-xs text-primary-light">/api/market</code>)
          with a 5-year lookback and a 5-minute in-memory cache. Every response is validated with
          Zod before use: dates must be ISO, prices positive and candle geometry internally
          consistent (high ≥ open/close ≥ low).
        </p>
        <p className="text-sm leading-relaxed text-body">
          If the upstream feed is unavailable the API serves a deterministic seeded synthetic
          series instead and the UI labels it as simulated — no fallback data is ever presented as
          real market data.
        </p>
      </div>
    ),
  },
  {
    id: 'factors',
    number: '03',
    title: 'The Five Trading Factors',
    icon: Sigma,
    body: (
      <div className="space-y-4">
        <ul className="space-y-3 text-sm text-body">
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
                <strong className="text-foreground">{name}:</strong> {desc}
              </span>
            </li>
          ))}
        </ul>

        <div className="rounded-xl border border-border bg-surface p-4">
          <span className="section-title">Why these weights</span>
          <p className="mt-2 text-[13px] leading-relaxed text-body">
            Each weight answers a question the strategy must get right before risking capital.
            <strong className="text-foreground"> Trend (25%)</strong> is the primary regime filter —
            trading against the 200-day trend is the fastest way to lose money. <strong className="text-foreground">Momentum
            (20%)</strong> and <strong className="text-foreground">Volume (20%)</strong> confirm that the
            move has participation rather than being a drift. <strong className="text-foreground">Breakout
            quality (20%)</strong> rewards entries near a clean resistance break with a strong close,
            which is where the reward-to-risk ratio improves. <strong className="text-foreground">Volatility
            & risk (15%)</strong> is deliberately the smallest weight: it is a veto on poor
            conditions, not a reason to buy.
          </p>
          <p className="mt-2 text-[12px] leading-relaxed text-muted">
            No weight comes from a fitted model. They were chosen from first principles, then each
            one is validated by the leave-one-out ablation on the Research page — if removing a
            factor improves returns, the model is telling you its weight is wrong.
          </p>
        </div>
      </div>
    ),
  },
  {
    id: 'scoring',
    number: '04',
    title: 'Composite Scoring & Decision Thresholds',
    icon: Scale,
    body: (
      <div className="space-y-4">
        <p className="text-sm leading-relaxed text-body">
          Each factor produces a normalized 0–100 score. The composite score is the weighted sum
          of factor scores after weight normalization, rounded to two decimals. Weights are
          editable from the Dashboard and Factors pages.
        </p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {[
            { range: '70 – 100', label: 'BUY candidate', desc: 'When FLAT and risk checks pass', tone: 'positive' as const },
            { range: '45 – 69.99', label: 'STAY OUT', desc: 'Below entry threshold', tone: 'warning' as const },
            { range: '< 45', label: 'STAY OUT / SELL', desc: 'Exit existing LONG positions', tone: 'negative' as const },
          ].map((t) => (
            <div key={t.range} className="rounded-xl border border-border bg-surface p-4">
              <Badge tone={t.tone}>{t.label}</Badge>
              <div className="data-value mt-3 text-xl font-semibold text-foreground">{t.range}</div>
              <p className="mt-1 text-xs text-muted">{t.desc}</p>
            </div>
          ))}
        </div>
      </div>
    ),
  },
  {
    id: 'execution',
    number: '05',
    title: 'Execution & Transaction Costs',
    icon: CircleDollarSign,
    body: (
      <p className="text-sm leading-relaxed text-body">
        Signals are computed at market close on daily OHLCV candles. Orders are simulated at the
        next session open. Transaction costs include brokerage (0.03% or max ₹20), STT (0.1% on
        the sell side), exchange turnover charges, GST (18%) and stamp duty (0.015% on the buy
        side). Slippage is configurable on the Risk page and a cost multiplier drives the
        sensitivity analysis on the Research page.
      </p>
    ),
  },
  {
    id: 'risk',
    number: '06',
    title: 'Risk Controls & Portfolio State',
    icon: ShieldAlert,
    body: (
      <div className="space-y-3">
        <p className="text-sm leading-relaxed text-body">
          The engine is long-only with a binary{' '}
          <code className="rounded bg-surface px-1.5 py-0.5 text-xs text-primary-light">FLAT</code>{' '}
          / <code className="rounded bg-surface px-1.5 py-0.5 text-xs text-primary-light">LONG</code>{' '}
          state machine. No leverage, no short selling. Stop-loss and take-profit are ATR multiples;
          optional trailing stops ratchet with the highest price since entry.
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
              <span className="data-value mt-1 block text-sm font-bold text-foreground">{value}</span>
            </div>
          ))}
        </div>
        <p className="text-xs text-muted">
          All of these values are editable on the Risk page and propagate to the backtest engine.
        </p>
      </div>
    ),
  },
  {
    id: 'metrics',
    number: '07',
    title: 'Performance Metrics',
    icon: Cpu,
    body: (
      <div className="space-y-3">
        <p className="text-sm leading-relaxed text-body">
          Sharpe, Sortino and Calmar are computed from the actual backtest equity curve (daily
          returns, 252 trading days per year, zero risk-free rate), not hard-coded. Beta and alpha
          compare the strategy against a buy-and-hold benchmark when a benchmark series is supplied.
        </p>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {[
            ['Sharpe', 'annualised mean return / volatility'],
            ['Sortino', 'downside-deviation adjusted'],
            ['Calmar', 'annualised return / max drawdown'],
          ].map(([label, desc]) => (
            <div key={label} className="rounded-xl border border-border bg-surface px-3.5 py-3">
              <span className="section-title block">{label}</span>
              <span className="mt-1 block text-[11px] text-body">{desc}</span>
            </div>
          ))}
        </div>
      </div>
    ),
  },
  {
    id: 'research',
    number: '08',
    title: 'Robustness Methodology',
    icon: FlaskConical,
    body: (
      <div className="space-y-3">
        <p className="text-sm leading-relaxed text-body">
          Four independent robustness checks guard against overfitting claims:
        </p>
        <ul className="space-y-2.5 text-sm text-body">
          <li className="flex gap-3">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-positive" />
            <span><strong className="text-foreground">Ablation:</strong> remove one factor at a time and renormalize the remaining weights to isolate marginal contribution.</span>
          </li>
          <li className="flex gap-3">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-positive" />
            <span><strong className="text-foreground">Walk-forward:</strong> split candles into in-sample and out-of-sample windows; a strategy is &ldquo;robust&rdquo; only if the out-of-sample return stays positive and holds at least half the in-sample return.</span>
          </li>
          <li className="flex gap-3">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-positive" />
            <span><strong className="text-foreground">Monte Carlo:</strong> resample trade outcomes with replacement (deterministic seed) to estimate the distribution of returns and drawdowns.</span>
          </li>
          <li className="flex gap-3">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-positive" />
            <span><strong className="text-foreground">Cost sensitivity:</strong> scale transaction costs from 0× to 3× to show how quickly returns degrade under friction.</span>
          </li>
        </ul>
      </div>
    ),
  },
];

/* Glossary terms rendered as tooltips/tiles in the Reference section. */
const GLOSSARY: Array<{ term: string; meaning: string }> = [
  { term: 'RVOL', meaning: 'Relative volume — current volume divided by the 20-session average volume.' },
  { term: 'ATR', meaning: 'Average True Range — 14-session average of the true range, a volatility measure.' },
  { term: 'ATR %', meaning: 'ATR expressed as a percentage of the close price, used to classify volatility regimes.' },
  { term: 'EMA', meaning: 'Exponential Moving Average — a moving average that weights recent prices more heavily.' },
  { term: 'SMA', meaning: 'Simple Moving Average — the unweighted mean of the last N closes.' },
  { term: 'MACD', meaning: 'Moving Average Convergence Divergence — (EMA 12 − EMA 26) with a 9-period signal line.' },
  { term: 'RSI', meaning: 'Relative Strength Index — a 0–100 momentum oscillator over 14 sessions.' },
  { term: 'Composite score', meaning: 'Weighted sum of the five normalized factor scores, from 0 to 100.' },
  { term: 'R-multiple', meaning: 'Profit or loss divided by the initial amount risked (entry minus stop).' },
  { term: 'Profit factor', meaning: 'Gross profit divided by gross loss across all closed trades.' },
  { term: 'Sharpe ratio', meaning: 'Annualized excess return divided by return volatility.' },
  { term: 'Sortino ratio', meaning: 'Like Sharpe, but penalizes only downside volatility.' },
  { term: 'Calmar ratio', meaning: 'Annualized return divided by maximum drawdown.' },
  { term: 'MAX DD', meaning: 'Maximum peak-to-trough decline in portfolio value, as a percentage.' },
];

/* Formula cards rendered as plain-text equations for transparency. */
const FORMULAS: Array<{ title: string; expression: string; note: string }> = [
  {
    title: 'Composite score',
    expression: 'C = Σ (wᵢ · sᵢ)  where Σ wᵢ = 1, sᵢ ∈ [0, 100]',
    note: 'Weights are normalized before scoring so arbitrary slider positions always sum to 100%.',
  },
  {
    title: 'Position size',
    expression: 'shares = floor( (capital × risk%) / |entry − stop| )  capped by  (capital × maxAlloc%) / entry',
    note: 'The smaller of the risk-based size and the allocation cap is used.',
  },
  {
    title: 'Stop-loss / take-profit',
    expression: 'stop = entry − k_stop × ATR   ·   target = entry + k_target × ATR',
    note: 'Defaults k_stop = 2, k_target = 3, both configurable on the Risk page.',
  },
  {
    title: 'Sharpe ratio',
    expression: 'SR = (mean(r) / σ(r)) × √252',
    note: 'Computed from actual daily equity-curve returns with a zero risk-free rate.',
  },
];

/* Frequently asked questions. */
const FAQ: Array<{ q: string; a: string }> = [
  {
    q: 'Is this using AI or machine learning?',
    a: 'No. Every score, decision and backtest result is deterministic arithmetic on OHLCV candles. There are no ML models, no LLMs and no external prediction services.',
  },
  {
    q: 'Where does the price data come from?',
    a: 'Daily candles are fetched server-side from Yahoo Finance, validated with Zod and cached for five minutes. If upstream is unavailable for a curated symbol, a clearly-labelled simulated series is shown instead.',
  },
  {
    q: 'Can I test a symbol that is not in the list?',
    a: 'Yes — type any NSE or BSE ticker or index into the search box on any page. Unknown tickers return a clear error instead of fabricated prices.',
  },
  {
    q: 'Why does the composite score change when I move the weight sliders?',
    a: 'Weights are normalized and applied live to the five factor scores. A higher weight on a factor where the stock is strong raises the composite score immediately.',
  },
  {
    q: 'Does a BUY signal mean I should actually buy?',
    a: 'No. TradeSignal is an educational, simulated decision system. Nothing here is financial advice and no real orders are ever placed.',
  },
  {
    q: 'How is lookahead bias prevented?',
    a: 'Every factor only reads candles up to the current index, and a unit test mutates future candles to confirm no score changes. Backtests execute at the next session open.',
  },
  {
    q: 'What does "robust" mean in the walk-forward section?',
    a: 'The strategy is labelled robust when its out-of-sample return is positive and at least half of the in-sample return. It is a simple heuristic, not a guarantee.',
  },
  {
    q: 'Why do some metrics differ from my broker?',
    a: 'Transaction costs and slippage are approximations of Indian NSE delivery costs. Your broker may use slightly different brokerage tiers and statutory rates.',
  },
];

export default function MethodologyPage() {
  const { state } = useApp();

  return (
    <div className="page-shell-narrow">
      <Breadcrumbs items={[{ label: 'Methodology' }]} />

      <PageHeader
        eyebrow="Documentation"
        title={
          <span className="flex items-center gap-3">
            <BookOpen className="h-6 w-6 text-primary-light" />
            Methodology & Architecture
          </span>
        }
        description="TradeSignal · Dumroo Hackathon 2026. A complete reference for how signals are computed, scored, risk-checked, simulated and stress-tested."
      />

      {/* Live config summary */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: 'Active symbol', value: state.selectedSymbol },
          { label: 'Risk per trade', value: `${state.riskConfig.riskPerTradePct}%` },
          { label: 'Max allocation', value: `${state.riskConfig.maxAllocationPct}%` },
          { label: 'Max drawdown', value: `${state.riskConfig.maxDrawdownLimitPct}%` },
        ].map((item) => (
          <div key={item.label} className="rounded-xl border border-border bg-surface px-3.5 py-3">
            <span className="section-title block">{item.label}</span>
            <span className="data-value mt-1 block text-sm font-bold text-foreground">{item.value}</span>
          </div>
        ))}
      </div>

      {/* Table of contents */}
      <Card className="p-5">
        <span className="section-title">Contents</span>
        <div className="mt-3 flex flex-wrap gap-2">
          {SECTIONS.map((s) => (
            <a
              key={s.id}
              href={`#${s.id}`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-medium text-body transition-colors hover:border-border-strong hover:text-foreground"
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
            <Reveal as="section" key={section.id} id={section.id} className="scroll-mt-24">
              <Card className="p-6">
                <div className="flex items-start gap-4">
                  <div className="flex flex-col items-center gap-2">
                    <span className="data-value text-xs font-bold text-primary-light">{section.number}</span>
                    <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-surface text-primary-light">
                      <Icon className="h-5 w-5" />
                    </div>
                  </div>
                  <div className="min-w-0 flex-1">
                    <h2 className="text-lg font-bold text-foreground">{section.title}</h2>
                    <div className="mt-3">{section.body}</div>
                  </div>
                </div>
              </Card>
            </Reveal>
          );
        })}
      </div>

      {/* Formula reference */}
      <section id="formulas" className="scroll-mt-24 space-y-4">
        <Card className="p-6">
          <span className="section-title">Reference</span>
          <h2 className="mt-1 text-lg font-bold text-foreground">Key formulas</h2>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {FORMULAS.map((f) => (
              <div key={f.title} className="rounded-xl border border-border bg-surface p-4">
                <h3 className="text-sm font-semibold text-foreground">{f.title}</h3>
                <code className="data-value mt-2 block overflow-x-auto rounded-lg border border-border bg-background px-3 py-2 text-xs text-primary-light">
                  {f.expression}
                </code>
                <p className="mt-2 text-xs leading-relaxed text-muted">{f.note}</p>
              </div>
            ))}
          </div>
        </Card>
      </section>

      {/* Glossary */}
      <section id="glossary" className="scroll-mt-24 space-y-4">
        <Card className="p-6">
          <span className="section-title">Reference</span>
          <h2 className="mt-1 text-lg font-bold text-foreground">Glossary</h2>
          <p className="mt-1 text-xs text-muted">
            Plain-English definitions for the terms used throughout the interface.
          </p>
          <dl className="mt-4 grid grid-cols-1 gap-x-8 gap-y-3 sm:grid-cols-2">
            {GLOSSARY.map((item) => (
              <div key={item.term} className="border-b border-border/60 pb-3">
                <dt className="text-sm font-semibold text-foreground">{item.term}</dt>
                <dd className="mt-1 text-xs leading-relaxed text-body">{item.meaning}</dd>
              </div>
            ))}
          </dl>
        </Card>
      </section>

      {/* FAQ */}
      <section id="faq" className="scroll-mt-24 space-y-4">
        <Card className="p-6">
          <span className="section-title">Support</span>
          <h2 className="mt-1 text-lg font-bold text-foreground">Frequently asked questions</h2>
          <div className="mt-4 divide-y divide-border">
            {FAQ.map((item) => (
              <details key={item.q} className="group py-3">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold text-foreground">
                  {item.q}
                  <span
                    aria-hidden="true"
                    className="text-muted transition-transform group-open:rotate-45"
                  >
                    +
                  </span>
                </summary>
                <p className="mt-2 text-sm leading-relaxed text-body">{item.a}</p>
              </details>
            ))}
          </div>
        </Card>
      </section>

      {/* Footer navigation */}
      <Card className="flex flex-col items-center justify-between gap-4 p-6 sm:flex-row">
        <div>
          <h3 className="text-sm font-bold text-foreground">Explore the system in action</h3>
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
