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
        interactive && 'transition-colors duration-200 hover:border-border-strong',
        sheen && 'overflow-hidden',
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
    <div className={cn('flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between', className)}>
      <div className="min-w-0">
        {eyebrow && <span className="section-title block">{eyebrow}</span>}
        <h2 className="mt-1.5 flex items-center gap-2 text-xl font-semibold text-foreground sm:text-[22px]">
          {icon}
          {title}
        </h2>
        {description && <p className="mt-1.5 max-w-2xl text-[13px] leading-relaxed text-muted">{description}</p>}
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
    <div className={cn('border-b border-border pb-6', className)}>
      <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0 space-y-2">
          {eyebrow && <span className="section-title block">{eyebrow}</span>}
          <h1 className="text-[26px] font-semibold leading-[1.15] tracking-tight text-foreground sm:text-[34px]">
            {title}
          </h1>
          {description && (
            <p className="max-w-2xl text-[13px] leading-relaxed text-muted sm:text-sm">{description}</p>
          )}
        </div>
        {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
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
    <label className="flex items-center gap-2 text-xs font-medium text-muted">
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
      <div className="h-[3px] flex-1 overflow-hidden rounded-full bg-border/80">
        <div
          className="h-full rounded-full transition-all duration-500 ease-out"
          style={{ width: `${pct}%`, backgroundColor: toneHex[tone] }}
        />
      </div>
      {showLabel && (
        <span className={cn('data-value w-9 text-right text-[11px] font-semibold', toneText[tone])}>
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
  strokeWidth = 6,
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
          stroke="rgb(var(--c-border) / 1)"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="butt"
          strokeDasharray={`${dash} ${circumference - dash}`}
          style={{
            transition: 'stroke-dasharray 700ms cubic-bezier(0.2, 0.7, 0.2, 1)',
          }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="data-value text-[32px] font-semibold leading-none text-foreground">
          {clamped.toFixed(0)}
        </span>
        {label && (
          <span className="mt-1.5 text-[9.5px] font-medium uppercase tracking-[0.16em] text-muted">
            {label}
          </span>
        )}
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
    <div className={cn('card overflow-hidden p-4 sm:p-5', className)}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <span className="section-title block">{label}</span>
          <div
            className={cn(
              'data-value mt-2 text-[26px] font-semibold leading-none tracking-tight',
              tone === 'neutral' ? 'text-foreground' : toneText[tone]
            )}
          >
            {value}
          </div>
          {sub && <div className="mt-2.5 text-[11.5px] leading-snug text-muted">{sub}</div>}
        </div>
        {icon && (
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border text-muted">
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
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-xl border border-dashed border-border px-6 py-12 text-center',
        className
      )}
    >
      {icon && (
        <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg border border-border text-muted">
          {icon}
        </div>
      )}
      <h3 className="text-base font-semibold text-foreground">{title}</h3>
      {description && <p className="mt-2 max-w-md text-[13px] leading-relaxed text-muted">{description}</p>}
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
        'card flex flex-col items-center justify-center gap-4 px-6 py-14 text-center',
        className
      )}
      role="alert"
    >
      <div className="flex h-10 w-10 items-center justify-center rounded-full border border-negative/30 text-negative">
        <span className="text-base font-semibold">!</span>
      </div>
      <div>
        <h3 className="text-base font-semibold text-foreground">Couldn't load {symbol}</h3>
        <p className="mt-1.5 max-w-md text-[13px] leading-relaxed text-muted">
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
    <div
      className={cn(
        'grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-4',
        className
      )}
    >
      {entries.map(([key, value]) => (
        <div key={key} className="bg-surface px-3.5 py-3">
          <span className="block text-[10px] font-medium uppercase tracking-[0.12em] text-muted">
            {key.replace(/([A-Z])/g, ' $1').replace(/[_-]/g, ' ').trim()}
          </span>
          <span className="data-value mt-1.5 block text-[13px] font-semibold text-foreground">
            {String(value)}
          </span>
        </div>
      ))}
    </div>
  );
}
