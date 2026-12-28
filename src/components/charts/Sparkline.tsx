'use client';

import React, { useMemo } from 'react';
import { cn } from '@/lib/utils';

interface SparklineProps {
  values: number[];
  width?: number;
  height?: number;
  tone?: 'positive' | 'negative' | 'primary';
  strokeWidth?: number;
  className?: string;
  ariaLabel?: string;
}

const TONE_COLOR = {
  positive: '#10b981',
  negative: '#f43f5e',
  primary: '#3b82f6',
} as const;

/** Lightweight dependency-free sparkline rendered as an inline SVG. */
export function Sparkline({
  values,
  width = 120,
  height = 36,
  tone = 'primary',
  strokeWidth = 1.8,
  className,
  ariaLabel,
}: SparklineProps) {
  const path = useMemo(() => {
    if (values.length < 2) return '';
    const min = Math.min(...values);
    const max = Math.max(...values);
    const span = max - min || 1;
    const stepX = width / (values.length - 1);
    const pad = 2;

    return values
      .map((v, i) => {
        const x = i * stepX;
        const y = pad + (1 - (v - min) / span) * (height - pad * 2);
        return `${i === 0 ? 'M' : 'L'}${x.toFixed(2)},${y.toFixed(2)}`;
      })
      .join(' ');
  }, [values, width, height]);

  if (!path) return null;

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className={cn('overflow-visible', className)}
      role="img"
      aria-label={ariaLabel ?? 'Trend sparkline'}
    >
      <path
        d={path}
        fill="none"
        stroke={TONE_COLOR[tone]}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
