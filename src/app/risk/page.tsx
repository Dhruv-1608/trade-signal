import React from 'react';
import {
  Banknote,
  CheckCircle2,
  CircleSlash,
  Crosshair,
  Gauge,
  Percent,
  Scale,
  ShieldAlert,
  Target,
  TrendingDown,
} from 'lucide-react';
import { DEFAULT_RISK_CONFIG } from '@/lib/trading/risk';
import { Badge, Card, PageHeader, ProgressBar } from '@/components/ui';
import { cn, formatINR, toneHex } from '@/lib/utils';

const RULES = [
  {
    icon: Crosshair,
    title: 'ATR-based stop-loss',
    body: 'Every position carries a stop at Entry − 2 × ATR, sized from the 14-session Average True Range so exits adapt to prevailing volatility.',
  },
  {
    icon: Target,
    title: 'ATR-based profit target',
    body: 'Take-profit sits at Entry + 3 × ATR, enforcing a disciplined 1 : 1.5 risk-reward ratio on every simulated trade.',
  },
  {
    icon: Scale,
    title: 'Allocation ceiling',
    body: 'Maximum allocation per equity is capped at 25% of total portfolio capital to prevent single-name concentration.',
  },
  {
    icon: CircleSlash,
    title: 'No leverage, no shorting',
    body: 'The engine operates long-only in a binary FLAT / LONG state machine. No margin, no derivatives, no short selling.',
  },
  {
    icon: Banknote,
    title: 'Realistic transaction costs',
    body: 'Brokerage, STT, exchange turnover, GST and stamp duty are deducted on every buy and sell execution.',
  },
];

export default function RiskPage() {
  const capital = DEFAULT_RISK_CONFIG.initialCapital;
  const riskPerTradeAmount = (capital * DEFAULT_RISK_CONFIG.riskPerTradePct) / 100;
  const maxAllocationAmount = (capital * DEFAULT_RISK_CONFIG.maxAllocationPct) / 100;
  const maxDrawdownAmount = (capital * DEFAULT_RISK_CONFIG.maxDrawdownLimitPct) / 100;

  const metrics = [
    {
      label: 'Initial Capital',
      value: formatINR(capital),
      sub: 'Simulated starting account balance',
      icon: Banknote,
      tone: 'primary' as const,
      bar: 100,
    },
    {
      label: 'Risk Per Trade',
      value: `${DEFAULT_RISK_CONFIG.riskPerTradePct}%`,
      sub: `≈ ${formatINR(riskPerTradeAmount)} at risk per entry`,
      icon: Percent,
      tone: 'accent' as const,
      bar: DEFAULT_RISK_CONFIG.riskPerTradePct * 10,
    },
    {
      label: 'Max Allocation',
      value: `${DEFAULT_RISK_CONFIG.maxAllocationPct}%`,
      sub: `Up to ${formatINR(maxAllocationAmount)} per position`,
      icon: Scale,
      tone: 'primary' as const,
      bar: DEFAULT_RISK_CONFIG.maxAllocationPct * 2,
    },
    {
      label: 'Max Drawdown Limit',
      value: `${DEFAULT_RISK_CONFIG.maxDrawdownLimitPct}%`,
      sub: `Circuit breaker at ${formatINR(maxDrawdownAmount)} loss`,
      icon: TrendingDown,
      tone: 'negative' as const,
      bar: DEFAULT_RISK_CONFIG.maxDrawdownLimitPct * 4,
    },
    {
      label: 'Monthly Profit Target',
      value: `${DEFAULT_RISK_CONFIG.monthlyProfitTargetPct}%`,
      sub: 'Reference target for capital deployment pacing',
      icon: Gauge,
      tone: 'positive' as const,
      bar: DEFAULT_RISK_CONFIG.monthlyProfitTargetPct * 10,
    },
  ];

  const toneClass: Record<string, string> = {
    primary: 'border-primary/25 bg-primary/10 text-primary-light',
    accent: 'border-accent/25 bg-accent/10 text-accent',
    negative: 'border-negative/25 bg-negative/10 text-negative',
    positive: 'border-positive/25 bg-positive/10 text-positive',
  };

  return (
    <div className="mx-auto max-w-7xl space-y-7 px-4 py-8 sm:px-6 lg:px-8">
      <PageHeader
        eyebrow="Capital protection"
        title="Risk Management"
        description="Configured simulation parameters and the enforcement rules that guard every TradeSignal decision. Risk checks run before any BUY signal can execute."
        actions={
          <Badge tone="positive" dot>
            Risk engine active
          </Badge>
        }
      />

      {/* Parameter cards */}
      <div className="stagger grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {metrics.map((m) => {
          const Icon = m.icon;
          return (
            <Card key={m.label} className="group transition-all duration-200 hover:-translate-y-0.5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <span className="section-title block">{m.label}</span>
                  <div className="data-value mt-2 text-3xl font-extrabold tracking-tight text-white">
                    {m.value}
                  </div>
                </div>
                <div className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border', toneClass[m.tone])}>
                  <Icon className="h-5 w-5" />
                </div>
              </div>
              <p className="mt-2 text-xs text-muted">{m.sub}</p>
              <ProgressBar
                value={Math.min(100, m.bar)}
                tone={m.tone}
                className="mt-4"
              />
            </Card>
          );
        })}
      </div>

      {/* Enforcement flow */}
      <Card className="p-6">
        <div className="flex items-center gap-2.5">
          <ShieldAlert className="h-5 w-5 text-primary-light" />
          <h2 className="text-base font-bold text-white">Decision Gate Sequence</h2>
        </div>
        <p className="mt-1 text-xs text-muted">
          A candidate signal must pass each gate in order before an order is simulated.
        </p>
        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-4">
          {[
            { step: '1', title: 'Composite score', desc: 'Weighted five-factor score reaches ≥ 70.' },
            { step: '2', title: 'Drawdown gate', desc: 'Portfolio drawdown stays under 10%.' },
            { step: '3', title: 'Position sizing', desc: 'Risk 1% of capital; cap at 25% allocation.' },
            { step: '4', title: 'Execution', desc: 'Enter next open with ATR stop and target.' },
          ].map((s, i, arr) => (
            <div key={s.step} className="relative">
              <div className="flex items-center gap-3">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-primary/25 bg-primary/10 text-xs font-bold text-primary-light">
                  {s.step}
                </span>
                {i < arr.length - 1 && (
                  <div className="hidden h-px flex-1 bg-border md:block" />
                )}
              </div>
              <h3 className="mt-3 text-sm font-semibold text-white">{s.title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-muted">{s.desc}</p>
            </div>
          ))}
        </div>
      </Card>

      {/* Rules list */}
      <Card className="p-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="h-5 w-5 text-positive" />
            <h2 className="text-base font-bold text-white">Enforced Risk Rules</h2>
          </div>
          <Badge tone="neutral">{RULES.length} rules</Badge>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
          {RULES.map((rule) => {
            const Icon = rule.icon;
            return (
              <div
                key={rule.title}
                className="flex items-start gap-3 rounded-xl border border-border bg-surface p-4 transition-colors hover:border-border-strong"
              >
                <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border bg-card text-positive">
                  <Icon className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-white">{rule.title}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-400">{rule.body}</p>
                </div>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}
