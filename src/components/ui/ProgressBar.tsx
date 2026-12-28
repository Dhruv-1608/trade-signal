'use client';

import React, { useEffect, useState } from 'react';
import { cn, Tone, toneHex, toneText } from '@/lib/utils';

interface ProgressBarProps {
  value: number; // 0-100
  tone?: Tone;
  showLabel?: boolean;
  className?: string;
}

/** Thin progress rule that grows in on mount and eases between values. */
export function ProgressBar({ value, tone = 'primary', showLabel = false, className }: ProgressBarProps) {
  const pct = Math.max(0, Math.min(100, value));
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const id = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(id);
  }, []);

  return (
    <div className={cn('flex items-center gap-3', className)}>
      <div className="h-[3px] flex-1 overflow-hidden rounded-full bg-border/80">
        <div
          className="h-full rounded-full"
          style={{
            width: `${mounted ? pct : 0}%`,
            backgroundColor: toneHex[tone],
            transition: 'width 700ms cubic-bezier(0.2, 0.7, 0.2, 1)',
          }}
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
