'use client';

import React from 'react';
import { RotateCcw, SlidersHorizontal } from 'lucide-react';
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
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="h-4 w-4 text-primary-light" />
          <h3 className="text-sm font-bold text-foreground">Factor Weights</h3>
        </div>
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-muted transition-colors hover:bg-overlay/[0.04] hover:text-foreground"
        >
          <RotateCcw className="h-3 w-3" />
          Reset
        </button>
      </div>
      <p className="mt-1 text-[11px] text-muted">
        Weights are normalized automatically. Moving a slider recomputes the composite score live.
      </p>

      <div className="mt-4 space-y-3.5">
        {FACTOR_KEYS.map((key) => {
          const raw = weights[key];
          return (
            <div key={key}>
              <div className="mb-1.5 flex items-center justify-between text-xs">
                <label htmlFor={`weight-${key}`} className="font-medium text-body">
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
                className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-overlay/[0.08] accent-primary [&::-webkit-slider-thumb]:h-3.5 [&::-webkit-slider-thumb]:w-3.5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-primary-light [&::-webkit-slider-thumb]:shadow-[0_0_0_3px_rgba(59,130,246,0.2)]"
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}
