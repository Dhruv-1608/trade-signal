import Link from 'next/link';
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  BookOpen,
} from 'lucide-react';
import { Reveal, ScoreRing } from '@/components/ui';

const factors = [
  {
    number: '01',
    name: 'Trend Strength',
    weight: 25,
    description: 'EMA 20, EMA 50 and SMA 200 alignment and price structure.',
  },
  {
    number: '02',
    name: 'Momentum',
    weight: 20,
    description: 'RSI 14 and MACD (12, 26, 9) histogram directional confirmation.',
  },
  {
    number: '03',
    name: 'Volume Confirmation',
    weight: 20,
    description: 'Relative volume against the 20-session average and price direction.',
  },
  {
    number: '04',
    name: 'Volatility & Risk',
    weight: 15,
    description: 'ATR 14 and ATR percentage volatility regime classification.',
  },
  {
    number: '05',
    name: 'Breakout Quality',
    weight: 20,
    description: '20-session resistance distance and candle closing strength.',
  },
];

const pillars = [
  {
    number: 'I',
    title: 'Five transparent factors',
    body: 'Every signal decomposes into normalized 0–100 scores across trend, momentum, volume, volatility and breakout quality. No black boxes.',
  },
  {
    number: 'II',
    title: 'Risk before return',
    body: 'One percent risk per trade, ATR-based stops, a 25% allocation ceiling and a 10% drawdown circuit breaker guard every decision.',
  },
  {
    number: 'III',
    title: 'Auditable backtests',
    body: 'Chronological, event-driven simulation with realistic NSE costs, equity curves and a trade-by-trade audit trail.',
  },
];

const workflow = [
  {
    step: '01',
    title: 'Select an instrument',
    body: 'Pick from 15 NSE equities and indices with five years of OHLCV history, validated for price integrity.',
  },
  {
    step: '02',
    title: 'Read the factor breakdown',
    body: 'Inspect each factor score, the underlying indicator metrics and the composite reading.',
  },
  {
    step: '03',
    title: 'Audit the decision',
    body: 'Follow the deterministic trail from thresholds and risk gates to the final action.',
  },
  {
    step: '04',
    title: 'Stress-test the edge',
    body: 'Remove each factor in turn and measure the marginal impact on returns and drawdown.',
  },
];

const stats = [
  { label: 'Factors', value: '5' },
  { label: 'Buy / exit thresholds', value: '70 / 45' },
  { label: 'Risk per trade', value: '1%' },
  { label: 'Drawdown breaker', value: '10%' },
  { label: 'NSE instruments', value: '15' },
];

const specimenFactors = [
  { label: 'Trend Strength', score: 80 },
  { label: 'Momentum', score: 65 },
  { label: 'Volume Confirmation', score: 60 },
  { label: 'Volatility & Risk', score: 75 },
  { label: 'Breakout Quality', score: 80 },
];

export default function LandingPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      {/* ---------------------------------------------------------------- */}
      {/* Hero                                                              */}
      {/* ---------------------------------------------------------------- */}
      <section className="grid grid-cols-1 gap-12 border-b border-border py-14 sm:py-20 lg:grid-cols-12 lg:gap-12 lg:py-24">
        <div className="hero-lines lg:col-span-7">
          <p className="section-title">Dumroo Hackathon 2026 · NSE equities</p>
          <h1 className="mt-5 font-serif text-[38px] leading-[1.06] tracking-[-0.02em] text-foreground sm:text-[56px] lg:text-[66px]">
            Five factors.
            <br />
            One informed decision.
          </h1>
          <p className="mt-6 max-w-xl text-[15px] leading-relaxed text-body sm:text-base">
            TradeSignal is a deterministic, rule-based quantitative trading system and historical
            backtest engine for NSE equities. No machine learning, no chat interfaces — transparent
            mathematics applied to daily candles.
          </p>
          <div className="mt-8 flex flex-col gap-2.5 sm:flex-row">
            <Link href="/dashboard" className="btn-primary group px-5 py-2.5">
              Open the dashboard
              <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
            </Link>
            <Link href="/methodology" className="btn-secondary px-5 py-2.5">
              <BookOpen className="h-4 w-4" />
              Read the methodology
            </Link>
          </div>

          <dl className="mt-12 grid grid-cols-2 gap-x-8 gap-y-6 border-t border-border pt-7 sm:grid-cols-5">
            {stats.map((m) => (
              <div key={m.label} className="group">
                <dt className="section-title">{m.label}</dt>
                <dd className="data-value mt-2 text-xl font-semibold text-foreground transition-colors group-hover:text-primary-light">
                  {m.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>

        {/* Editorial specimen card */}
        <div className="lg:col-span-5">
          <div className="card overflow-hidden">
            <div className="flex items-center justify-between border-b border-border px-5 py-3">
              <span className="section-title">Composite reading · specimen</span>
              <span className="flex items-center gap-1.5 text-[11px] text-muted">
                <span className="relative flex h-1.5 w-1.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-positive opacity-50" />
                  <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-positive" />
                </span>
                Illustrative
              </span>
            </div>
            <div className="flex items-center gap-6 px-5 py-7 sm:px-6">
              <ScoreRing value={72} tone="positive" label="of 100" size={132} strokeWidth={5} />
              <div className="min-w-0">
                <p className="section-title">Trading decision</p>
                <p className="mt-1.5 font-serif text-3xl font-semibold text-positive">Buy</p>
                <p className="mt-2 text-[12.5px] leading-relaxed text-muted">
                  Score at or above the 70 threshold with every risk gate satisfied.
                </p>
              </div>
            </div>
            <div className="divide-y divide-border border-t border-border">
              {specimenFactors.map((f) => (
                <div key={f.label} className="flex items-center justify-between px-5 py-2.5 sm:px-6">
                  <span className="text-[12.5px] text-body">{f.label}</span>
                  <span className="flex items-center gap-3">
                    <span className="h-1 w-20 overflow-hidden rounded-full bg-border sm:w-28">
                      <span
                        className="block h-full origin-left rounded-full bg-primary"
                        style={{ width: `${f.score}%` }}
                      />
                    </span>
                    <span className="data-value w-6 text-right text-[12.5px] font-semibold text-foreground">
                      {f.score}
                    </span>
                  </span>
                </div>
              ))}
            </div>
            <div className="flex items-center justify-between border-t border-border bg-surface px-5 py-3 text-[11px] text-muted sm:px-6">
              <span>Weights 25 / 20 / 20 / 15 / 20</span>
              <span className="data-value">Updated at close</span>
            </div>
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------------- */}
      {/* Pillars                                                           */}
      {/* ---------------------------------------------------------------- */}
      <section className="grid grid-cols-1 gap-8 border-b border-border py-14 sm:grid-cols-3 sm:gap-10 sm:py-16">
        {pillars.map((pillar, i) => (
          <Reveal key={pillar.title} delay={i * 90}>
            <span className="index-num">{pillar.number}</span>
            <h2 className="mt-2.5 text-lg font-semibold text-foreground">{pillar.title}</h2>
            <p className="mt-2 text-[13px] leading-relaxed text-muted">{pillar.body}</p>
          </Reveal>
        ))}
      </section>

      {/* ---------------------------------------------------------------- */}
      {/* Factors                                                           */}
      {/* ---------------------------------------------------------------- */}
      <section className="grid grid-cols-1 gap-10 border-b border-border py-14 sm:py-16 lg:grid-cols-12">
        <Reveal className="lg:col-span-4">
          <span className="section-title">Weighted composite engine</span>
          <h2 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-foreground">
            The five-factor model
          </h2>
          <p className="mt-3 max-w-sm text-[13px] leading-relaxed text-muted">
            Each factor produces a normalized 0–100 score. A weighted sum drives the composite
            reading that the decision engine evaluates at every session close.
          </p>
        </Reveal>

        <div className="lg:col-span-8">
          <div className="divide-y divide-border border-y border-border">
            {factors.map((factor, i) => (
              <Reveal
                key={factor.name}
                delay={i * 60}
                className="group grid grid-cols-[auto_1fr_auto] items-baseline gap-4 py-4 transition-colors hover:bg-raised/40 sm:gap-6 sm:px-2"
              >
                <span className="index-num">{factor.number}</span>
                <div className="min-w-0">
                  <h3 className="text-[15px] font-semibold text-foreground">{factor.name}</h3>
                  <p className="mt-1 text-[12.5px] leading-relaxed text-muted">{factor.description}</p>
                </div>
                <span className="data-value text-lg font-semibold text-primary-light">
                  {factor.weight}
                  <span className="ml-0.5 text-[11px] font-normal text-muted">%</span>
                </span>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------------- */}
      {/* Workflow                                                          */}
      {/* ---------------------------------------------------------------- */}
      <section className="border-b border-border py-14 sm:py-16">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="section-title">How it works</span>
            <h2 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-foreground">
              From raw candles to an auditable decision
            </h2>
          </div>
          <Link
            href="/methodology"
            className="group inline-flex items-center gap-1.5 text-[12.5px] font-medium text-primary-light transition-colors hover:text-primary"
          >
            Full architecture
            <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </Link>
        </div>

        <ol className="mt-9 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {workflow.map((item, i) => (
            <Reveal as="li" key={item.step} delay={i * 80} className="border-t border-border-strong pt-4">
              <span className="index-num">{item.step}</span>
              <h3 className="mt-2 flex items-center gap-2 text-[15px] font-semibold text-foreground">
                {item.title}
              </h3>
              <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted">{item.body}</p>
            </Reveal>
          ))}
        </ol>
      </section>

      {/* ---------------------------------------------------------------- */}
      {/* CTA                                                               */}
      {/* ---------------------------------------------------------------- */}
      <section className="flex flex-col items-start justify-between gap-6 py-14 sm:flex-row sm:items-end sm:py-16">
        <Reveal className="max-w-xl">
          <span className="section-title">Start here</span>
          <h2 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-foreground">
            Inspect the signal, then interrogate it.
          </h2>
          <p className="mt-3 text-[13px] leading-relaxed text-muted">
            Open the dashboard for live composite scores and factor breakdowns, or go straight to
            the backtest engine to see how the rules behave across five years of history.
          </p>
        </Reveal>
        <div className="flex shrink-0 flex-col gap-2.5 sm:flex-row">
          <Link href="/dashboard" className="btn-primary group px-5 py-2.5">
            Open Dashboard
            <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
          </Link>
          <Link href="/backtest" className="btn-secondary px-5 py-2.5">
            <BarChart3 className="h-4 w-4" />
            Explore Backtests
          </Link>
        </div>
      </section>
    </div>
  );
}
