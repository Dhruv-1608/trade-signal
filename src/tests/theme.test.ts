import { describe, it, expect } from 'vitest';
import {
  CHART_PALETTES,
  DEFAULT_THEME,
  isThemeName,
  THEMES,
  THEME_LABELS,
  THEME_STORAGE_KEY,
  THEME_INIT_SCRIPT,
} from '../lib/theme';

describe('Theme configuration', () => {
  it('ships dark, light and high-contrast themes', () => {
    expect(THEMES).toEqual(['dark', 'light', 'high-contrast']);
    expect(DEFAULT_THEME).toBe('dark');
    expect(THEMES.every((t) => typeof THEME_LABELS[t] === 'string')).toBe(true);
  });

  it('validates theme names', () => {
    expect(isThemeName('dark')).toBe(true);
    expect(isThemeName('light')).toBe(true);
    expect(isThemeName('high-contrast')).toBe(true);
    expect(isThemeName('neon')).toBe(false);
    expect(isThemeName(null)).toBe(false);
    expect(isThemeName(undefined)).toBe(false);
  });

  it('provides a full chart palette for every theme', () => {
    const required = [
      'grid',
      'axis',
      'axisLine',
      'tooltipBg',
      'tooltipBorder',
      'tooltipText',
      'tooltipMuted',
      'primary',
      'primarySoft',
      'positive',
      'negative',
      'warning',
      'neutral',
      'cursor',
      'areaFrom',
      'areaTo',
    ];
    for (const theme of THEMES) {
      const palette = CHART_PALETTES[theme];
      for (const key of required) {
        expect(palette[key as keyof typeof palette]).toBeTruthy();
      }
    }
  });

  it('uses distinct colours across themes', () => {
    expect(CHART_PALETTES.dark.grid).not.toBe(CHART_PALETTES.light.grid);
    expect(CHART_PALETTES.light.primary).not.toBe(CHART_PALETTES['high-contrast'].primary);
  });

  it('has an init script that references the storage key', () => {
    expect(THEME_INIT_SCRIPT).toContain(THEME_STORAGE_KEY);
    expect(THEME_INIT_SCRIPT).toContain('data-theme');
  });
});
