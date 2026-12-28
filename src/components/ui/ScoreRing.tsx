'use client';

import React, { useEffect, useState } from 'react';
import { Tone, toneHex } from '@/lib/utils';

interface ScoreRingProps {
  value: number; // 0-100
  tone?: Tone;
  size?: number;
  strokeWidth?: number;
  label?: string;
  sublabel?: string;
}

/** Circular score gauge that sweeps from empty to the target on mount. */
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
  const color = toneHex[tone];
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const id = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(id);
  }, []);

  const offset = mounted ? 100 - clamped : 100;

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
          pathLength={100}
          strokeDasharray={100}
          strokeDashoffset={offset}
          style={{
            transition: 'stroke-dashoffset 900ms cubic-bezier(0.2, 0.7, 0.2, 1)',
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
