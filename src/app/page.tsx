import Link from 'next/link';
import {
  Activity,
  ArrowRight,
  BarChart3,
  BookOpen,
  Braces,
  Cpu,
  Gauge,
  Layers,
  LineChart,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Wifi,
} from 'lucide-react';

const factors = [
  {
    name: 'Trend Strength',
    weight: 25,
    icon: TrendingUp,
    color: 'text-primary-light',
    bg: 'bg-primary/10 border-primary/25',
    description: 'EMA 20 / EMA 50 / SMA 200 alignment and price structure.',
  },
  {
    name: 'Momentum',
    weight: 20,
    icon: Activity,
    color: 'text-accent',
    bg: 'bg-accent/10 border-accent/25',
    description: 'RSI 14 and MACD (12, 26, 9) histogram directional confirmation.',
  },
  {
    name: 'Volume Confirmation',
    weight: 20,
    icon: BarChart3,
    color: 'text-positive',
    bg: 'bg-positive/10 border-positive/25',
    description: 'Relative volume (RVOL) vs 20-session average and price direction.',
  },
  {
    name: 'Volatility & Risk',
    weight: 15,
    icon: Gauge,
    color: 'text-warning',
    bg: 'bg-warning/10 border-warning/25',
    description: 'ATR 14 and ATR percentage volatility regime classification.',
  },
  {
    name: 'Breakout Quality',
    weight: 20,
    icon: Sparkles,
    color: 'text-purple-400',
    bg: 'bg-purple-400/10 border-purple-400/25',
    description: '20-session resistance distance and candle closing strength.',
  },
];

const pillars = [
  {
    icon: Layers,
    title: 'Five transparent factors',
    body: 'Every signal decomposes into normalized 0–100 scores across trend, momentum, volume, volatility and breakout quality — no black boxes.',
  },
  {
    icon: ShieldCheck,
    title: 'Risk-first execution',
    body: '1% risk per trade, ATR-based stops, 25% max allocation and a 10% drawdown circuit breaker guard every simulated decision.',
  },
  {
    icon: LineChart,
    title: 'Event-driven backtests',
    body: 'Chronological simulation with realistic NSE transaction costs, equity curves and per-trade audit trails.',
  },
];

const workflow = [
  {
    step: '01',
    title: 'Select an instrument',
    body: 'Pick from 15 NSE equities and indices with 5-year OHLCV history streamed server-side and validated for price integrity.',
    icon: Layers,
  },
  {
    step: '02',
    title: 'Read the factor breakdown',
    body: 'Inspect each factor score, the underlying indicator metrics and the composite decision.',
    icon: Braces,
  },
  {
    step: '03',
    title: 'Audit the decision',
    body: 'Follow the deterministic explanation trail from thresholds and risk checks to final action.',
    icon: ShieldCheck,
  },
  {
    step: '04',
    title: 'Stress-test with ablation',
    body: 'Remove each factor in turn and measure the marginal impact on returns and drawdown.',
    icon: Cpu,
  },
];

export default function LandingPage() {
  return (
    <div className="relative">
      {/* ---------------------------------------------------------------- */}
      {/* Hero                                                              */}
      {/* ---------------------------------------------------------------- */}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[560px] bg-grid-fade" />
        <div className="mx-auto max-w-7xl px-4 pb-16 pt-16 sm:px-6 sm:pt-24 lg:px-8">
          <div className="stagger mx-auto max-w-3xl text-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-primary/25 bg-primary/10 px-3.5 py-1.5 text-xs font-semibold text-primary-light">
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary-light opacity-60" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-primary-light" />
              </span>
              Dumroo Hackathon 2026 · Deterministic & explainable
            </div>

            <h1 className="mt-7 text-4xl font-extrabold leading-[1.05] tracking-tight text-foreground sm:text-6xl lg:text-7xl">
              Five Factors.
              <br />
              <span className="text-gradient">One Informed Decision.</span>
            </h1>

            <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-body sm:text-lg">
              TradeSignal is a rigorous, rule-based quantitative trading decision system and
              historical backtesting engine for NSE equities. No AI hype, no chatbots — pure
              transparent mathematics.
            </p>

            <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link href="/dashboard" className="btn-primary w-full px-7 py-3.5 text-base sm:w-auto">
                Launch Dashboard
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/methodology" className="btn-secondary w-full px-7 py-3.5 text-base sm:w-auto">
                <BookOpen className="h-4 w-4" />
                Read Methodology
              </Link>
            </div>

            {/* Trust metrics */}
            <dl className="mx-auto mt-14 grid max-w-3xl grid-cols-2 gap-px overflow-hidden rounded-2xl border border-border bg-border sm:grid-cols-5">
              {[
                { label: 'Factors', value: '5' },
                { label: 'Decision thresholds', value: '70 / 45' },
                { label: 'Risk per trade', value: '1%' },
                { label: 'Max drawdown', value: '10%' },
                { label: 'NSE instruments', value: '15' },
              ].map((m) => (
                <div key={m.label} className="bg-card/90 px-4 py-5">
                  <dt className="section-title">{m.label}</dt>
                  <dd className="data-value mt-1.5 text-xl font-extrabold text-foreground">{m.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------------- */}
      {/* Pillars                                                           */}
      {/* ---------------------------------------------------------------- */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="stagger grid grid-cols-1 gap-6 md:grid-cols-3">
          {pillars.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <div key={pillar.title} className="card card-sheen overflow-hidden p-6">
                <div className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-overlay/[0.03] text-primary-light">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="text-lg font-bold text-foreground">{pillar.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-body">{pillar.body}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* ---------------------------------------------------------------- */}
      {/* Factors showcase                                                  */}
      {/* ---------------------------------------------------------------- */}
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="section-title">Weighted composite engine</span>
            <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              The five-factor model
            </h2>
          </div>
          <p className="max-w-md text-sm text-muted">
            Each factor produces a normalized 0–100 score. A weighted sum drives the composite
            signal that the decision engine evaluates.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {factors.map((factor) => {
            const Icon = factor.icon;
            return (
              <div
                key={factor.name}
                className="card group relative overflow-hidden p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-border-strong"
              >
                <div className="flex items-center justify-between">
                  <div className={`inline-flex h-10 w-10 items-center justify-center rounded-xl border ${factor.bg} ${factor.color}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="data-value text-2xl font-extrabold text-foreground">
                    {factor.weight}
                    <span className="text-xs font-normal text-muted">%</span>
                  </span>
                </div>
                <h3 className="mt-4 text-sm font-bold text-foreground">{factor.name}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-muted">{factor.description}</p>
                <div className="mt-4 h-1 w-full overflow-hidden rounded-full bg-overlay/[0.06]">
                  <div className={`h-full rounded-full ${factor.color.replace('text-', 'bg-')}`} style={{ width: `${factor.weight * 4}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* ---------------------------------------------------------------- */}
      {/* Workflow                                                          */}
      {/* ---------------------------------------------------------------- */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="card overflow-hidden p-6 sm:p-8">
          <div className="mb-8 text-center">
            <span className="section-title">How it works</span>
            <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-foreground">
              From raw candles to an auditable decision
            </h2>
          </div>
          <div className="stagger grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {workflow.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.step} className="relative">
                  <div className="mb-4 flex items-center gap-3">
                    <span className="data-value text-3xl font-black text-foreground/[0.12]">{item.step}</span>
                    <div className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-surface text-primary-light">
                      <Icon className="h-4 w-4" />
                    </div>
                  </div>
                  <h3 className="text-sm font-bold text-foreground">{item.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-muted">{item.body}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------------- */}
      {/* CTA                                                               */}
      {/* ---------------------------------------------------------------- */}
      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl border border-primary/20 bg-gradient-to-br from-primary/15 via-card to-card p-8 text-center sm:p-12">
          <div className="pointer-events-none absolute inset-0 grid-pattern opacity-40" />
          <div className="relative">
            <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              Ready to inspect the signal?
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-sm text-body">
              Open the dashboard to see live composite scores, factor breakdowns, risk checks and
              historical backtests for supported NSE equities.
            </p>
            <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link href="/dashboard" className="btn-primary px-7 py-3">
                Open Dashboard
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/backtest" className="btn-secondary px-7 py-3">
                <BarChart3 className="h-4 w-4" />
                Explore Backtests
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
