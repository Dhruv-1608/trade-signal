'use client';

import React, { useMemo } from 'react';
import { useChartPalette } from '@/lib/hooks/useChartPalette';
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
  const palette = useChartPalette();

  const color = tone === 'positive' ? palette.positive : tone === 'negative' ? palette.negative : palette.primary;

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
      <defs>
        <clipPath id={`spark-reveal-${width}-${height}`}>
          <rect width={width} height={height}>
            <animate
              attributeName="width"
              from="0"
              to={width}
              dur="0.9s"
              fill="freeze"
              calcMode="spline"
              keySplines="0.2 0.7 0.2 1"
            />
          </rect>
        </clipPath>
      </defs>
      <path
        d={path}
        fill="none"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        clipPath={`url(#spark-reveal-${width}-${height})`}
      />
    </svg>
  );
}
