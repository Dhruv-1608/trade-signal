'use client';

import React from 'react';
import { RotateCcw } from 'lucide-react';
import {
  FACTOR_KEYS,
  FACTOR_LABELS,
  FactorWeights,
  weightPercentages,
} from '@/lib/trading/scoring';
import { cn } from '@/lib/utils';

interface FactorWeightControlsProps {
  weights: FactorWeights;
  onChange: (weights: Partial<FactorWeights>) => void;
  onReset: () => void;
  className?: string;
}

/**
 * Live factor-weight editor. Sliders edit relative weights; the display shows
 * normalized percentages that always sum to 100.
 */
export function FactorWeightControls({
  weights,
  onChange,
  onReset,
  className,
}: FactorWeightControlsProps) {
  const percentages = weightPercentages(weights);

  return (
    <div className={cn('card p-5', className)}>
      <div className="flex items-center justify-between gap-2 border-b border-border pb-3">
        <h3 className="section-title">Factor weights</h3>
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-[11px] font-medium text-muted transition-colors hover:bg-raised hover:text-foreground"
        >
          <RotateCcw className="h-3 w-3" />
          Reset
        </button>
      </div>
      <p className="mt-3 text-[11.5px] leading-relaxed text-muted">
        Weights normalize automatically; moving a slider recomputes the composite score live.
      </p>

      <div className="mt-5 space-y-4">
        {FACTOR_KEYS.map((key) => {
          const raw = weights[key];
          return (
            <div key={key}>
              <div className="mb-2 flex items-center justify-between text-[12px]">
                <label htmlFor={`weight-${key}`} className="text-body">
                  {FACTOR_LABELS[key]}
                </label>
                <span className="data-value font-semibold text-primary-light">
                  {percentages[key]}%
                </span>
              </div>
              <input
                id={`weight-${key}`}
                type="range"
                min={0}
                max={100}
                step={1}
                value={Math.round(raw * 100)}
                onChange={(e) => onChange({ [key]: Number(e.target.value) / 100 })}
                aria-label={`${FACTOR_LABELS[key]} weight`}
                className="range"
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}
