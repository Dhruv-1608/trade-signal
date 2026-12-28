import React from 'react';
import { cn, Tone, toneBg, toneHex, toneText } from '@/lib/utils';

/* -------------------------------------------------------------------------- */
/*  Card                                                                      */
/* -------------------------------------------------------------------------- */

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  interactive?: boolean;
  sheen?: boolean;
}

export function Card({ className, interactive, sheen, children, ...props }: CardProps) {
  return (
    <div
      className={cn(
        'card p-5 sm:p-6',
        interactive && 'transition-all duration-200 hover:border-border-strong hover:bg-card',
        sheen && 'overflow-hidden card-sheen',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Badge / Chip                                                              */
/* -------------------------------------------------------------------------- */

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  tone?: Tone;
  dot?: boolean;
}

export function Badge({ tone = 'neutral', dot, className, children, ...props }: BadgeProps) {
  return (
    <span className={cn('chip', toneBg[tone], toneText[tone], className)} {...props}>
      {dot && (
        <span
          className="h-1.5 w-1.5 rounded-full"
          style={{ backgroundColor: toneHex[tone] }}
        />
      )}
      {children}
    </span>
  );
}

/* -------------------------------------------------------------------------- */
/*  Section heading                                                           */
/* -------------------------------------------------------------------------- */

interface SectionHeadingProps {
  eyebrow?: string;
  title: string;
  description?: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  icon,
  action,
  className,
}: SectionHeadingProps) {
  return (
    <div className={cn('flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between', className)}>
      <div className="min-w-0">
        {eyebrow && <span className="section-title block">{eyebrow}</span>}
        <h2 className="mt-1 flex items-center gap-2 text-lg font-bold text-foreground">
          {icon}
          {title}
        </h2>
        {description && <p className="mt-1 text-sm text-muted">{description}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Page header                                                               */
/* -------------------------------------------------------------------------- */

interface PageHeaderProps {
  eyebrow?: string;
  title: React.ReactNode;
  description?: string;
  actions?: React.ReactNode;
  className?: string;
}

export function PageHeader({ eyebrow, title, description, actions, className }: PageHeaderProps) {
  return (
    <div
      className={cn(
        'card overflow-hidden p-6 sm:p-7',
        'bg-gradient-to-br from-card/90 via-card/70 to-surface/60',
        className
      )}
    >
      <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
        <div className="min-w-0 space-y-1.5">
          {eyebrow && <span className="section-title">{eyebrow}</span>}
          <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">{title}</h1>
          {description && <p className="max-w-2xl text-sm text-muted">{description}</p>}
        </div>
        {actions && <div className="flex shrink-0 items-center gap-3">{actions}</div>}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Symbol selector                                                           */
/* -------------------------------------------------------------------------- */

interface SymbolSelectProps {
  symbols: string[];
  value: string;
  onChange: (value: string) => void;
  label?: string;
}

export function SymbolSelect({ symbols, value, onChange, label = 'Instrument' }: SymbolSelectProps) {
  return (
    <label className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted">
      <span className="hidden sm:inline">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="input-select"
      >
        {symbols.map((sym) => (
          <option key={sym} value={sym}>
            {sym}
          </option>
        ))}
      </select>
    </label>
  );
}

/* -------------------------------------------------------------------------- */
/*  Progress bar                                                              */
/* -------------------------------------------------------------------------- */

interface ProgressBarProps {
  value: number; // 0-100
  tone?: Tone;
  showLabel?: boolean;
  className?: string;
}

export function ProgressBar({ value, tone = 'primary', showLabel = false, className }: ProgressBarProps) {
  const pct = Math.max(0, Math.min(100, value));
  return (
    <div className={cn('flex items-center gap-3', className)}>
      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-overlay/[0.06]">
        <div
          className="h-full rounded-full transition-all duration-700 ease-out"
          style={{ width: `${pct}%`, backgroundColor: toneHex[tone] }}
        />
      </div>
      {showLabel && (
        <span className={cn('data-value w-10 text-right text-xs font-semibold', toneText[tone])}>
          {pct.toFixed(0)}
        </span>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Score ring (SVG circular gauge)                                           */
/* -------------------------------------------------------------------------- */

interface ScoreRingProps {
  value: number; // 0-100
  tone?: Tone;
  size?: number;
  strokeWidth?: number;
  label?: string;
  sublabel?: string;
}

export function ScoreRing({
  value,
  tone = 'primary',
  size = 132,
  strokeWidth = 10,
  label,
  sublabel,
}: ScoreRingProps) {
  const clamped = Math.max(0, Math.min(100, value));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dash = (clamped / 100) * circumference;
  const color = toneHex[tone];

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(148,163,184,0.14)"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={`${dash} ${circumference - dash}`}
          style={{
            transition: 'stroke-dasharray 900ms cubic-bezier(0.16, 1, 0.3, 1)',
            filter: `drop-shadow(0 0 10px ${color}66)`,
          }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="data-value text-3xl font-extrabold text-foreground">
          {clamped.toFixed(0)}
        </span>
        {label && <span className="mt-0.5 text-[10px] font-semibold uppercase tracking-widest text-muted">{label}</span>}
        {sublabel && <span className="text-[10px] text-muted">{sublabel}</span>}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Stat card                                                                 */
/* -------------------------------------------------------------------------- */

interface StatCardProps {
  label: string;
  value: React.ReactNode;
  sub?: React.ReactNode;
  icon?: React.ReactNode;
  tone?: Tone;
  className?: string;
}

export function StatCard({ label, value, sub, icon, tone = 'neutral', className }: StatCardProps) {
  return (
    <div className={cn('card card-sheen overflow-hidden p-5', className)}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <span className="section-title block">{label}</span>
          <div className={cn('data-value mt-2 text-3xl font-extrabold tracking-tight', toneText[tone])}>
            {value}
          </div>
          {sub && <div className="mt-2 text-xs text-muted">{sub}</div>}
        </div>
        {icon && (
          <div
            className={cn(
              'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border',
              toneBg[tone],
              toneText[tone]
            )}
          >
            {icon}
          </div>
        )}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Empty state                                                               */
/* -------------------------------------------------------------------------- */

interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}

export function EmptyState({ icon, title, description, action, className }: EmptyStateProps) {
  return (
    <div className={cn('flex flex-col items-center justify-center rounded-2xl border border-dashed border-border px-6 py-14 text-center', className)}>
      {icon && (
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-card text-muted">
          {icon}
        </div>
      )}
      <h3 className="text-base font-semibold text-foreground">{title}</h3>
      {description && <p className="mt-2 max-w-md text-sm text-muted">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Symbol error panel                                                        */
/* -------------------------------------------------------------------------- */

interface SymbolErrorProps {
  symbol: string;
  message: string;
  onRetry?: () => void;
  className?: string;
}

export function SymbolErrorState({ symbol, message, onRetry, className }: SymbolErrorProps) {
  return (
    <div
      className={cn(
        'card flex flex-col items-center justify-center gap-4 px-6 py-16 text-center',
        className
      )}
      role="alert"
    >
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-negative/25 bg-negative/10 text-negative">
        <span className="text-lg font-black">!</span>
      </div>
      <div>
        <h3 className="text-base font-bold text-foreground">Couldn't load {symbol}</h3>
        <p className="mt-1.5 max-w-md text-sm text-muted">
          {message}. Check the ticker or search for the company again — try an NSE/BSE listing such
          as <span className="text-body">RELIANCE</span>, <span className="text-body">INFY</span>{' '}
          or <span className="text-body">^NSEI</span>.
        </p>
      </div>
      {onRetry && (
        <button type="button" onClick={onRetry} className="btn-secondary">
          Try again
        </button>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Skeleton                                                                  */
/* -------------------------------------------------------------------------- */

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        'animate-pulse rounded-lg bg-overlay/[0.05]',
        className
      )}
    />
  );
}

/* -------------------------------------------------------------------------- */
/*  Pill metric row                                                           */
/* -------------------------------------------------------------------------- */

interface MetricRowProps {
  metrics: Record<string, number | string>;
  className?: string;
}

export function MetricGrid({ metrics, className }: MetricRowProps) {
  const entries = Object.entries(metrics);
  return (
    <div className={cn('grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-4', className)}>
      {entries.map(([key, value]) => (
        <div key={key} className="bg-surface px-3.5 py-3">
          <span className="block text-[10px] font-semibold uppercase tracking-wider text-muted">
            {key.replace(/([A-Z])/g, ' $1').replace(/[_-]/g, ' ').trim()}
          </span>
          <span className="data-value mt-1 block text-sm font-bold text-foreground">{String(value)}</span>
        </div>
      ))}
    </div>
  );
}
