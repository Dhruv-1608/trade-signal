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
    grid: '#1e2228',
    axis: '#7c7f86',
    axisLine: '#262b33',
    tooltipBg: '#14161a',
    tooltipBorder: '#363c46',
    tooltipText: '#f2f0ea',
    tooltipMuted: '#8b8d93',
    primary: '#c6a15b',
    primarySoft: '#d9b877',
    positive: '#58a078',
    negative: '#c2615c',
    warning: '#c9924e',
    neutral: '#6e7178',
    cursor: '#4a4f59',
    areaFrom: '#c6a15b',
    areaTo: '#c6a15b',
  },
  light: {
    grid: '#e7e3d9',
    axis: '#7a776e',
    axisLine: '#d5d0c4',
    tooltipBg: '#ffffff',
    tooltipBorder: '#cdc7b9',
    tooltipText: '#1b1a17',
    tooltipMuted: '#7a776e',
    primary: '#8a6a2a',
    primarySoft: '#a8843f',
    positive: '#3f7a5a',
    negative: '#a8443f',
    warning: '#9a7026',
    neutral: '#9a968c',
    cursor: '#b5b0a4',
    areaFrom: '#8a6a2a',
    areaTo: '#8a6a2a',
  },
  'high-contrast': {
    grid: '#3f3f46',
    axis: '#e4e4e7',
    axisLine: '#52525b',
    tooltipBg: '#09090b',
    tooltipBorder: '#ffffff',
    tooltipText: '#ffffff',
    tooltipMuted: '#d4d4d8',
    primary: '#e8c56a',
    primarySoft: '#f5d98c',
    positive: '#6ee7a0',
    negative: '#ff8a80',
    warning: '#fbbf24',
    neutral: '#a1a1aa',
    cursor: '#a1a1aa',
    areaFrom: '#e8c56a',
    areaTo: '#e8c56a',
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
