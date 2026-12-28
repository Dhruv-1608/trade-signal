'use client';

import { useMemo } from 'react';
import { useApp } from '@/lib/context/AppContext';
import { CHART_PALETTES, ChartPalette } from '@/lib/theme';

/**
 * Returns the chart colour palette for the active theme.
 *
 * Recharts and inline SVG need concrete colour values rather than Tailwind
 * classes, so charts read from this hook instead of hardcoding hex values.
 */
export function useChartPalette(): ChartPalette {
  const { state } = useApp();
  return useMemo(() => CHART_PALETTES[state.theme], [state.theme]);
}
