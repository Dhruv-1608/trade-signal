'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';

/**
 * Fades route content in on navigation. Keyed by pathname so App Router
 * re-mounts the wrapper and replays the animation. Suppressed when the user
 * prefers reduced motion (handled globally in globals.css).
 */
export function PageTransition({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return (
    <div key={pathname} className={cn('animate-page-in')}>
      {children}
    </div>
  );
}
