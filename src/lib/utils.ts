import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

/** Merge conditional class names with Tailwind conflict resolution. */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

/** Format a number as Indian Rupees, e.g. ₹1,00,000.00 */
export function formatINR(value: number, decimals: number = 0): string {
  return `₹${value.toLocaleString('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;
}

/** Format large numbers compactly, e.g. 1.2M / 340K / 1.4B */
export function formatCompact(value: number): string {
  return new Intl.NumberFormat('en-IN', {
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(value);
}

/** Signed percentage formatting, e.g. +12.40% / -3.10% */
export function formatPct(value: number, decimals: number = 2): string {
  const sign = value > 0 ? '+' : '';
  return `${sign}${value.toFixed(decimals)}%`;
}

/** Turn camelCase metric keys into readable labels. */
export function humanizeKey(key: string): string {
  const spaced = key
    .replace(/([A-Z])/g, ' $1')
    .replace(/[_-]/g, ' ')
    .trim();
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

/** Clamp a number between min and max. */
export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Return a semantic tone for a numeric score (0-100) or return value. */
export type Tone = 'positive' | 'negative' | 'warning' | 'neutral' | 'primary' | 'accent';

export function scoreTone(score: number): Tone {
  if (score >= 70) return 'positive';
  if (score >= 45) return 'warning';
  return 'negative';
}

export function pnlTone(value: number): Tone {
  if (value > 0) return 'positive';
  if (value < 0) return 'negative';
  return 'neutral';
}

/** Tailwind text color for a tone. */
export const toneText: Record<Tone, string> = {
  positive: 'text-positive',
  negative: 'text-negative',
  warning: 'text-warning',
  neutral: 'text-muted',
  primary: 'text-primary',
  accent: 'text-accent',
};

/** Tailwind background (soft) for a tone. */
export const toneBg: Record<Tone, string> = {
  positive: 'bg-positive/10 border-positive/25',
  negative: 'bg-negative/10 border-negative/25',
  warning: 'bg-warning/10 border-warning/25',
  neutral: 'bg-overlay/[0.04] border-border',
  primary: 'bg-primary/10 border-primary/25',
  accent: 'bg-accent/10 border-accent/25',
};

/** Hex colors for a tone (for SVG/Recharts usage). */
export const toneHex: Record<Tone, string> = {
  positive: '#58a078',
  negative: '#c2615c',
  warning: '#c9924e',
  neutral: '#8b8d93',
  primary: '#c6a15b',
  accent: '#7fa69a',
};
