'use client';

import React from 'react';
import { Contrast, Moon, Sun } from 'lucide-react';
import { useApp } from '@/lib/context/AppContext';
import { THEME_LABELS, THEMES, ThemeName } from '@/lib/theme';
import { cn } from '@/lib/utils';

const ICONS: Record<ThemeName, React.ComponentType<{ className?: string }>> = {
  dark: Moon,
  light: Sun,
  'high-contrast': Contrast,
};

/** Compact three-state theme switcher (Dark / Light / High contrast). */
export function ThemeToggle({ className }: { className?: string }) {
  const { state, setTheme } = useApp();

  return (
    <div
      role="group"
      aria-label="Theme"
      className={cn(
        'flex items-center gap-0.5 rounded-lg border border-border bg-surface p-0.5',
        className
      )}
    >
      {THEMES.map((theme) => {
        const Icon = ICONS[theme];
        const active = state.theme === theme;
        return (
          <button
            key={theme}
            type="button"
            onClick={() => setTheme(theme)}
            aria-pressed={active}
            aria-label={`${THEME_LABELS[theme]} theme`}
            title={`${THEME_LABELS[theme]} theme`}
            className={cn(
              'rounded-md p-1.5 transition-colors',
              active
                ? 'bg-primary/15 text-primary-light'
                : 'text-muted hover:text-foreground'
            )}
          >
            <Icon className="h-3.5 w-3.5" />
          </button>
        );
      })}
    </div>
  );
}
