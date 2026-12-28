'use client';

import React from 'react';
import Link from 'next/link';
import { ChevronRight, Home } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface Crumb {
  label: string;
  href?: string;
}

export function Breadcrumbs({ items, className }: { items: Crumb[]; className?: string }) {
  return (
    <nav aria-label="Breadcrumb" className={cn('flex items-center gap-1.5 text-xs text-muted', className)}>
      <Link
        href="/"
        className="flex items-center gap-1 rounded px-1 py-0.5 transition-colors hover:text-foreground"
        aria-label="Home"
      >
        <Home className="h-3.5 w-3.5" />
      </Link>
      {items.map((item, i) => (
        <React.Fragment key={`${item.label}-${i}`}>
          <ChevronRight className="h-3.5 w-3.5 text-border-strong" aria-hidden="true" />
          {item.href ? (
            <Link href={item.href} className="rounded px-1 py-0.5 transition-colors hover:text-foreground">
              {item.label}
            </Link>
          ) : (
            <span aria-current="page" className="px-1 py-0.5 font-medium text-body">
              {item.label}
            </span>
          )}
        </React.Fragment>
      ))}
    </nav>
  );
}
