'use client';

import React, { useMemo, useState } from 'react';
import {
  Banknote,
  Calculator,
  CheckCircle2,
  CircleSlash,
  Crosshair,
  Gauge,
  Percent,
  RotateCcw,
  Scale,
  ShieldAlert,
  Target,
  TrendingDown,
  TrendingUp,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { useApp } from '@/lib/context/AppContext';
import { useMarketData } from '@/lib/hooks/useMarketData';
import { useSymbolParam } from '@/lib/hooks/useSymbolParam';
import { evaluateRisk, resolveRiskConfig } from '@/lib/trading/risk';
import { runBacktestSimulation } from '@/lib/backtest/engine';
import { Breadcrumbs } from '@/components/layout/Breadcrumbs';
import { SymbolSearch } from '@/components/ui/SymbolSearch';
import { Badge, Card, PageHeader, ProgressBar, SymbolErrorState } from '@/components/ui';
import { cn, formatINR, formatPct, pnlTone } from '@/lib/utils';

const RULES = [
  {
    icon: Crosshair,
    title: 'ATR-based stop-loss',
    body: 'Stop at Entry − 2 × ATR by default, sized from the 14-session Average True Range so exits adapt to volatility. Configurable below.',
  },
  {
    icon: Target,
    title: 'ATR-based profit target',
    body: 'Take-profit at Entry + 3 × ATR by default, enforcing a disciplined 1 : 1.5 reward-to-risk ratio.',
  },
  {
    icon: Scale,
    title: 'Allocation ceiling',
    body: 'Maximum allocation per equity is capped at 25% of portfolio capital to prevent single-name concentration.',
  },
  {
    icon: CircleSlash,
    title: 'No leverage, no shorting',
    body: 'Long-only FLAT / LONG state machine. No margin, no derivatives, no short selling.',
  },
  {
    icon: Banknote,
    title: 'Realistic transaction costs',
    body: 'Brokerage, STT, exchange turnover, GST and stamp duty are deducted on every buy and sell execution.',
  },
];

type SliderKey =
  | 'riskPerTradePct'
  | 'maxAllocationPct'
  | 'maxDrawdownLimitPct'
  | 'stopLossAtrMult'
  | 'takeProfitAtrMult'
  | 'slippageBps'
  | 'buyThreshold'
  | 'exitThreshold'
  | 'exitConfirmDays'
  | 'minHoldingDays';

interface SliderConfig {
  key: SliderKey;
  label: string;
  min: number;
  max: number;
  step: number;
  unit: string;
  description: string;
}

const SLIDERS: SliderConfig[] = [
  { key: 'riskPerTradePct', label: 'Risk per trade', min: 0.25, max: 3, step: 0.25, unit: '%', description: 'Capital risked per entry based on stop distance.' },
  { key: 'maxAllocationPct', label: 'Max allocation', min: 5, max: 100, step: 5, unit: '%', description: 'Hard ceiling on capital allocated to one position.' },
  { key: 'maxDrawdownLimitPct', label: 'Max drawdown limit', min: 3, max: 30, step: 1, unit: '%', description: 'Circuit breaker blocks new entries when breached.' },
  { key: 'stopLossAtrMult', label: 'Stop-loss ATR multiple', min: 1, max: 4, step: 0.5, unit: '× ATR', description: 'Distance below entry for the protective stop.' },
  { key: 'takeProfitAtrMult', label: 'Take-profit ATR multiple', min: 1, max: 6, step: 0.5, unit: '× ATR', description: 'Distance above entry for the profit target.' },
  { key: 'slippageBps', label: 'Slippage', min: 0, max: 20, step: 1, unit: ' bps', description: 'Per-fill execution slippage applied to every trade.' },
  { key: 'buyThreshold', label: 'BUY threshold', min: 50, max: 85, step: 1, unit: '', description: 'Composite score required to open a position. Lower = more trades.' },
  { key: 'exitThreshold', label: 'EXIT threshold', min: 25, max: 60, step: 1, unit: '', description: 'Score below which an exit becomes eligible.' },
  { key: 'exitConfirmDays', label: 'Exit confirmation', min: 1, max: 6, step: 1, unit: ' sessions', description: 'Consecutive failing sessions before queuing an exit — filters whipsaw.' },
  { key: 'minHoldingDays', label: 'Minimum holding', min: 0, max: 10, step: 1, unit: ' sessions', description: 'Minimum time in a position before a signal exit can trigger.' },
];

export default function RiskPage() {
  const { state, setRiskConfig, resetRiskConfig, toast } = useApp();
  const { symbol, setSymbol } = useSymbolParam();
  const riskConfig = state.riskConfig;
  const weights = state.weights;

  const { dataset, live, error, refresh } = useMarketData(symbol, '5y');
  const candles = dataset?.candles ?? [];
  const latestClose = candles.length > 0 ? candles[candles.length - 1].close : 0;
  const resolved = resolveRiskConfig(riskConfig);

  /* --------------------------- Position calculator ------------------------ */

  const [capitalInput, setCapitalInput] = useState<number>(resolved.initialCapital);
  const [priceInput, setPriceInput] = useState<number>(() => Math.round(latestClose * 100) / 100);

  // Keep the calculator price in sync when the selected symbol changes.
  React.useEffect(() => {
    if (latestClose > 0) {
      setPriceInput(Math.round(latestClose * 100) / 100);
    }
  }, [symbol, latestClose]);

  const atrProxy = latestClose > 0 ? latestClose * 0.02 : 1;
  const [atrInput, setAtrInput] = useState<number>(0);
  React.useEffect(() => {
    setAtrInput(Math.round(atrProxy * 100) / 100);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [symbol, latestClose]);

  const stopMult = resolved.stopLossAtrMult ?? 2;
  const targetMult = resolved.takeProfitAtrMult ?? 3;
  const stopPrice = Math.max(0.01, priceInput - stopMult * atrInput);
  const targetPrice = priceInput + targetMult * atrInput;
  const sizing = useMemo(
    () =>
      evaluateRisk(capitalInput, capitalInput, priceInput, stopPrice, {
        ...resolved,
        initialCapital: capitalInput,
      }),
    [capitalInput, priceInput, stopPrice, resolved]
  );
  const riskAmount = capitalInput * (resolved.riskPerTradePct / 100);

  /* --------------------------- Live backtest preview ---------------------- */

  const preview = useMemo(() => {
    if (candles.length < 220) return null;
    return runBacktestSimulation(candles, weights, riskConfig);
  }, [candles, weights, riskConfig]);

  const handleSlider = (key: SliderConfig['key'], value: number) => {
    setRiskConfig({ [key]: value });
  };

  const toneClass: Record<string, string> = {
    primary: 'border-primary/25 bg-primary/10 text-primary-light',
    accent: 'border-accent/25 bg-accent/10 text-accent',
    negative: 'border-negative/25 bg-negative/10 text-negative',
    positive: 'border-positive/25 bg-positive/10 text-positive',
  };

  const metrics = [
    {
      label: 'Initial Capital',
      value: formatINR(resolved.initialCapital),
      sub: 'Simulated starting account balance',
      icon: Banknote,
      tone: 'primary' as const,
      bar: 100,
    },
    {
      label: 'Risk Per Trade',
      value: `${resolved.riskPerTradePct}%`,
      sub: `≈ ${formatINR(riskAmount)} at risk per entry`,
      icon: Percent,
      tone: 'accent' as const,
      bar: resolved.riskPerTradePct * 20,
    },
    {
      label: 'Max Allocation',
      value: `${resolved.maxAllocationPct}%`,
      sub: `Up to ${formatINR(capitalInput * (resolved.maxAllocationPct / 100))} per position`,
      icon: Scale,
      tone: 'primary' as const,
      bar: resolved.maxAllocationPct,
    },
    {
      label: 'Max Drawdown Limit',
      value: `${resolved.maxDrawdownLimitPct}%`,
      sub: `Circuit breaker at ${formatINR(capitalInput * (resolved.maxDrawdownLimitPct / 100))} loss`,
      icon: TrendingDown,
      tone: 'negative' as const,
      bar: resolved.maxDrawdownLimitPct * 3,
    },
    {
      label: 'Stop / Target',
      value: `${resolved.stopLossAtrMult}× / ${resolved.takeProfitAtrMult}×`,
      sub: 'ATR multiples for exits',
      icon: Gauge,
      tone: 'positive' as const,
      bar: 60,
    },
    {
      label: 'Slippage',
      value: `${resolved.slippageBps ?? 0} bps`,
      sub: 'Applied per fill',
      icon: TrendingUp,
      tone: 'accent' as const,
      bar: (resolved.slippageBps ?? 0) * 5,
    },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-7 px-4 py-8 sm:px-6 lg:px-8">
      <Breadcrumbs items={[{ label: 'Risk' }]} />

      <PageHeader
        eyebrow="Capital protection"
        title="Risk Management"
        description="Configure the parameters that guard every decision. Changes apply immediately across the dashboard, factors and backtest pages."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <SymbolSearch
              value={symbol}
              selectedName={dataset?.name}
              onSelect={(s) => {
                setSymbol(s);
                toast(`Switched to ${s}`, 'info');
              }}
              compact
            />
            <Badge tone="positive" dot>
              Risk engine active
            </Badge>
            <button
              type="button"
              onClick={() => {
                resetRiskConfig();
                toast('Risk configuration reset to defaults', 'info');
              }}
              className="btn-secondary px-3 py-2 text-xs"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          </div>
        }
      />

      {error && !dataset && (
        <SymbolErrorState symbol={symbol} message={error} onRetry={refresh} />
      )}

      {dataset && (
        <>
      {/* Data provenance strip */}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 rounded-xl border border-border bg-surface/60 px-4 py-2.5 text-[11px] text-muted">
        <span className="flex items-center gap-1.5">
          {live ? (
            <Wifi className="h-3.5 w-3.5 text-positive" />
          ) : (
            <WifiOff className="h-3.5 w-3.5 text-warning" />
          )}
          <span className="font-medium text-body">{dataset?.dataSource}</span>
        </span>
        <span>
          · current reference price <span className="font-mono text-body">{formatINR(latestClose, 2)}</span>
        </span>
        <span>· symbol {symbol}</span>
      </div>

      {/* Parameter cards */}
      <div className="stagger grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {metrics.map((m) => {
          const Icon = m.icon;
          return (
            <Card key={m.label} className="group transition-all duration-200 hover:-translate-y-0.5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <span className="section-title block">{m.label}</span>
                  <div className="data-value mt-2 text-3xl font-extrabold tracking-tight text-foreground">
                    {m.value}
                  </div>
                </div>
                <div className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border', toneClass[m.tone])}>
                  <Icon className="h-5 w-5" />
                </div>
              </div>
              <p className="mt-2 text-xs text-muted">{m.sub}</p>
              <ProgressBar value={Math.min(100, Math.max(0, m.bar))} tone={m.tone} className="mt-4" />
            </Card>
          );
        })}
      </div>

      {/* Interactive config */}
      <Card className="p-6">
        <div className="flex items-center gap-2.5">
          <ShieldAlert className="h-5 w-5 text-primary-light" />
          <h2 className="text-base font-bold text-foreground">Risk Configuration</h2>
        </div>
        <p className="mt-1 text-xs text-muted">
          Drag any slider to stress-test the strategy. The preview below re-runs the full backtest
          on the selected symbol with your updated parameters.
        </p>

        <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2">
          {SLIDERS.map((s) => {
            const value = (resolved as unknown as Record<string, number>)[s.key] ?? 0;
            return (
              <div key={s.key}>
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <label htmlFor={`slider-${s.key}`} className="font-medium text-body">
                    {s.label}
                  </label>
                  <span className="data-value font-semibold text-primary-light">
                    {value}
                    {s.unit}
                  </span>
                </div>
                <input
                  id={`slider-${s.key}`}
                  type="range"
                  min={s.min}
                  max={s.max}
                  step={s.step}
                  value={value}
                  onChange={(e) => handleSlider(s.key, Number(e.target.value))}
                  aria-label={s.label}
                  className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-overlay/[0.08] accent-primary [&::-webkit-slider-thumb]:h-3.5 [&::-webkit-slider-thumb]:w-3.5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-primary-light [&::-webkit-slider-thumb]:shadow-[0_0_0_3px_rgba(59,130,246,0.2)]"
                />
                <p className="mt-1 text-[11px] text-muted">{s.description}</p>
              </div>
            );
          })}
        </div>

        <label className="mt-5 flex items-center gap-2 text-xs text-body">
          <input
            type="checkbox"
            checked={Boolean(resolved.trailingStop)}
            onChange={(e) => setRiskConfig({ trailingStop: e.target.checked })}
            className="h-4 w-4 rounded border-border bg-surface accent-primary"
          />
          Enable trailing stop (ratchets with the highest price since entry)
        </label>
      </Card>

      {/* Live preview */}
      {preview && (
        <Card className="p-6">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <span className="section-title">Live preview · {symbol}</span>
              <h2 className="mt-1 text-base font-bold text-foreground">
                Backtest impact of current configuration
              </h2>
            </div>
            <Badge tone={pnlTone(preview.netReturnPct)}>
              {formatPct(preview.netReturnPct)} net return
            </Badge>
          </div>
          <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {[
              { label: 'Net Return', value: formatPct(preview.netReturnPct) },
              { label: 'Trades', value: preview.totalTrades },
              { label: 'Win Rate', value: `${preview.winRate}%` },
              { label: 'Max Drawdown', value: `${preview.maxDrawdownPct}%` },
              { label: 'Sharpe', value: preview.sharpeRatio },
              { label: 'Profit Factor', value: preview.profitFactor },
            ].map((item) => (
              <div key={item.label} className="rounded-xl border border-border bg-surface px-3.5 py-3">
                <span className="section-title block">{item.label}</span>
                <span className="data-value mt-1.5 block text-lg font-bold text-foreground">
                  {item.value}
                </span>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Decision gate sequence */}
      <Card className="p-6">
        <div className="flex items-center gap-2.5">
          <ShieldAlert className="h-5 w-5 text-primary-light" />
          <h2 className="text-base font-bold text-foreground">Decision Gate Sequence</h2>
        </div>
        <p className="mt-1 text-xs text-muted">
          A candidate signal must pass each gate in order before an order is simulated.
        </p>
        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-4">
          {[
            { step: '1', title: 'Composite score', desc: 'Weighted five-factor score reaches ≥ 70.' },
            { step: '2', title: 'Drawdown gate', desc: `Portfolio drawdown stays under ${resolved.maxDrawdownLimitPct}%.` },
            { step: '3', title: 'Position sizing', desc: `Risk ${resolved.riskPerTradePct}% of capital; cap at ${resolved.maxAllocationPct}% allocation.` },
            { step: '4', title: 'Execution', desc: `Enter next open with ${resolved.stopLossAtrMult}× ATR stop and ${resolved.takeProfitAtrMult}× ATR target.` },
          ].map((s, i, arr) => (
            <div key={s.step} className="relative">
              <div className="flex items-center gap-3">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-primary/25 bg-primary/10 text-xs font-bold text-primary-light">
                  {s.step}
                </span>
                {i < arr.length - 1 && <div className="hidden h-px flex-1 bg-border md:block" />}
              </div>
              <h3 className="mt-3 text-sm font-semibold text-foreground">{s.title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-muted">{s.desc}</p>
            </div>
          ))}
        </div>
      </Card>

      {/* Position sizing calculator */}
      <Card className="p-6">
        <div className="flex items-center gap-2.5">
          <Calculator className="h-5 w-5 text-primary-light" />
          <h2 className="text-base font-bold text-foreground">Position Sizing Calculator</h2>
        </div>
        <p className="mt-1 text-xs text-muted">
          Uses the active risk config to size a hypothetical entry.
        </p>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <label className="block">
            <span className="section-title mb-1.5 block">Capital (₹)</span>
            <input
              type="number"
              value={capitalInput}
              min={1000}
              step={1000}
              onChange={(e) => setCapitalInput(Math.max(1000, Number(e.target.value) || 0))}
              className="input-select w-full"
            />
          </label>
          <label className="block">
            <span className="section-title mb-1.5 block">Entry price (₹)</span>
            <input
              type="number"
              value={priceInput}
              min={0.01}
              step={0.5}
              onChange={(e) => setPriceInput(Math.max(0.01, Number(e.target.value) || 0))}
              className="input-select w-full"
            />
          </label>
          <label className="block">
            <span className="section-title mb-1.5 block">ATR (₹)</span>
            <input
              type="number"
              value={atrInput}
              min={0.01}
              step={0.1}
              onChange={(e) => setAtrInput(Math.max(0.01, Number(e.target.value) || 0))}
              className="input-select w-full"
            />
          </label>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div className="rounded-xl border border-border bg-surface px-4 py-3">
            <span className="section-title block">Position size</span>
            <span className="data-value mt-1.5 block text-xl font-bold text-foreground">
              {sizing.positionSize} shares
            </span>
          </div>
          <div className="rounded-xl border border-border bg-surface px-4 py-3">
            <span className="section-title block">Allocated capital</span>
            <span className="data-value mt-1.5 block text-xl font-bold text-foreground">
              {formatINR(sizing.allocatedCapital)}
            </span>
          </div>
          <div className="rounded-xl border border-positive/25 bg-positive/5 px-4 py-3">
            <span className="section-title block">Stop loss</span>
            <span className="data-value mt-1.5 block text-xl font-bold text-negative">
              {formatINR(stopPrice, 2)}
            </span>
          </div>
          <div className="rounded-xl border border-positive/25 bg-positive/5 px-4 py-3">
            <span className="section-title block">Take profit</span>
            <span className="data-value mt-1.5 block text-xl font-bold text-positive">
              {formatINR(targetPrice, 2)}
            </span>
          </div>
        </div>

        <p className="mt-4 text-xs text-muted">
          {sizing.allowedToTrade
            ? `Capital at risk if stopped out: ${formatINR(Math.max(0, (priceInput - stopPrice) * sizing.positionSize))}. Reward if target hit: ${formatINR(Math.max(0, (targetPrice - priceInput) * sizing.positionSize))}.`
            : sizing.reason}
        </p>
      </Card>

      {/* Rules list */}
      <Card className="p-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="h-5 w-5 text-positive" />
            <h2 className="text-base font-bold text-foreground">Enforced Risk Rules</h2>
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
                  <h3 className="text-sm font-semibold text-foreground">{rule.title}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-body">{rule.body}</p>
                </div>
              </div>
            );
          })}
        </div>
      </Card>
        </>
      )}
    </div>
  );
}
