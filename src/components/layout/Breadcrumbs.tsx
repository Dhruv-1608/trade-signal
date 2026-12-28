'use client';

import React from 'react';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface Crumb {
  label: string;
  href?: string;
}

export function Breadcrumbs({ items, className }: { items: Crumb[]; className?: string }) {
  return (
    <nav aria-label="Breadcrumb" className={cn('flex items-center gap-1.5 text-[11.5px] text-muted', className)}>
      <Link
        href="/"
        className="rounded px-1 py-0.5 transition-colors hover:text-foreground"
        aria-label="Home"
      >
        Home
      </Link>
      {items.map((item, i) => (
        <React.Fragment key={`${item.label}-${i}`}>
          <ChevronRight className="h-3 w-3 text-border-strong" aria-hidden="true" />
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
