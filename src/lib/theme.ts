export type ThemeName = 'dark' | 'light' | 'high-contrast';

export const THEMES: ThemeName[] = ['dark', 'light', 'high-contrast'];

export const THEME_LABELS: Record<ThemeName, string> = {
  dark: 'Dark',
  light: 'Light',
  'high-contrast': 'High contrast',
};

/**
 * Chart palettes per theme.
 *
 * Recharts and inline SVG cannot read Tailwind classes, so every chart pulls
 * its colours from here. Keep these in sync with the CSS variables in
 * `globals.css`.
 */
export interface ChartPalette {
  grid: string;
  axis: string;
  axisLine: string;
  tooltipBg: string;
  tooltipBorder: string;
  tooltipText: string;
  tooltipMuted: string;
  /** Primary series colour. */
  primary: string;
  primarySoft: string;
  positive: string;
  negative: string;
  warning: string;
  neutral: string;
  /** Diagonal crosshair / cursor line. */
  cursor: string;
  /** Transparent-ish fill for the area under a line. */
  areaFrom: string;
  areaTo: string;
}

export const CHART_PALETTES: Record<ThemeName, ChartPalette> = {
  dark: {
    grid: '#1e293b',
    axis: '#64748b',
    axisLine: '#1e293b',
    tooltipBg: '#0f172a',
    tooltipBorder: '#2b3a52',
    tooltipText: '#e2e8f0',
    tooltipMuted: '#94a3b8',
    primary: '#3b82f6',
    primarySoft: '#60a5fa',
    positive: '#10b981',
    negative: '#f43f5e',
    warning: '#f59e0b',
    neutral: '#64748b',
    cursor: '#475569',
    areaFrom: '#3b82f6',
    areaTo: '#3b82f6',
  },
  light: {
    grid: '#e2e8f0',
    axis: '#64748b',
    axisLine: '#cbd5e1',
    tooltipBg: '#ffffff',
    tooltipBorder: '#cbd5e1',
    tooltipText: '#0f172a',
    tooltipMuted: '#64748b',
    primary: '#2563eb',
    primarySoft: '#3b82f6',
    positive: '#059669',
    negative: '#e11d48',
    warning: '#d97706',
    neutral: '#94a3b8',
    cursor: '#94a3b8',
    areaFrom: '#3b82f6',
    areaTo: '#3b82f6',
  },
  'high-contrast': {
    grid: '#3f3f46',
    axis: '#e4e4e7',
    axisLine: '#52525b',
    tooltipBg: '#09090b',
    tooltipBorder: '#ffffff',
    tooltipText: '#ffffff',
    tooltipMuted: '#d4d4d8',
    primary: '#38bdf8',
    primarySoft: '#7dd3fc',
    positive: '#4ade80',
    negative: '#fb7185',
    warning: '#fbbf24',
    neutral: '#a1a1aa',
    cursor: '#a1a1aa',
    areaFrom: '#38bdf8',
    areaTo: '#38bdf8',
  },
};

export const DEFAULT_THEME: ThemeName = 'dark';

export const THEME_STORAGE_KEY = 'tradesignal:theme';

export function isThemeName(value: unknown): value is ThemeName {
  return typeof value === 'string' && (THEMES as string[]).includes(value);
}

/**
 * Inline script injected into <head> to apply the stored theme before first
 * paint, avoiding a flash of the wrong theme.
 */
export const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem('${THEME_STORAGE_KEY}');if(t!=='light'&&t!=='high-contrast'){t='dark';}document.documentElement.setAttribute('data-theme',t);}catch(e){}})();`;
