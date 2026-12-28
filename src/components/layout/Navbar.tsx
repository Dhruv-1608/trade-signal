'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, Search, X } from 'lucide-react';
import { useApp } from '@/lib/context/AppContext';
import { ThemeToggle } from '@/components/layout/ThemeToggle';
import { cn } from '@/lib/utils';

const navItems = [
  { name: 'Dashboard', href: '/dashboard' },
  { name: 'Factors', href: '/factors' },
  { name: 'Backtest', href: '/backtest' },
  { name: 'Risk', href: '/risk' },
  { name: 'Research', href: '/research' },
  { name: 'Methodology', href: '/methodology' },
];

export function Navbar() {
  const pathname = usePathname();
  const { openCommandPalette } = useApp();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 4);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Close the mobile menu whenever the route changes.
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  return (
    <header
      className={cn(
        'sticky top-0 z-50 border-b transition-colors duration-200',
        scrolled || open
          ? 'border-border bg-background/92 backdrop-blur-xl'
          : 'border-border/60 bg-background/80 backdrop-blur-md'
      )}
    >
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        {/* Brand */}
        <Link
          href="/"
          className="group flex shrink-0 items-center gap-2.5"
          aria-label="TradeSignal home"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-border-strong bg-card font-serif text-[15px] font-semibold leading-none text-primary-light transition-colors group-hover:border-primary/60">
            T
          </span>
          <span className="flex flex-col leading-none">
            <span className="font-serif text-[16px] font-semibold tracking-tight text-foreground">
              TradeSignal
            </span>
            <span className="mt-1 hidden text-[9.5px] font-medium uppercase tracking-[0.18em] text-muted sm:block">
              Five factors · one decision
            </span>
          </span>
        </Link>

        {/* Desktop nav */}
        <nav className="hidden items-center gap-0.5 lg:flex" aria-label="Primary">
          {navItems.map((item) => {
            const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.name}
                href={item.href}
                aria-current={isActive ? 'page' : undefined}
                className={cn(
                  'relative px-3 py-2 text-[13px] font-medium transition-colors',
                  isActive ? 'text-foreground' : 'text-muted hover:text-foreground'
                )}
              >
                {item.name}
                {isActive && (
                  <span className="absolute inset-x-3 -bottom-[13px] h-px origin-left animate-fade-in bg-primary" />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Right side */}
        <div className="hidden items-center gap-2 lg:flex">
          <button
            type="button"
            onClick={openCommandPalette}
            className="flex items-center gap-2 rounded-lg border border-border bg-surface px-2.5 py-1.5 text-[12px] text-muted transition-colors hover:border-border-strong hover:text-body"
            aria-label="Open command palette"
          >
            <Search className="h-3.5 w-3.5" />
            <span className="hidden xl:inline">Search</span>
            <kbd className="rounded border border-border bg-card px-1 py-0.5 font-mono text-[10px] text-muted">
              ⌘K
            </kbd>
          </button>
          <ThemeToggle />
        </div>

        {/* Mobile controls */}
        <div className="flex items-center gap-1.5 lg:hidden">
          <button
            type="button"
            onClick={openCommandPalette}
            aria-label="Open command palette"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-card/70 text-body transition-colors hover:text-foreground"
          >
            <Search className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-label={open ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={open}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-card/70 text-body transition-colors hover:text-foreground"
          >
            {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile nav */}
      <div
        className={cn(
          'overflow-hidden border-t border-border bg-background transition-[max-height,opacity] duration-300 ease-out lg:hidden',
          open ? 'max-h-[460px] opacity-100' : 'max-h-0 border-t-0 opacity-0'
        )}
      >
        <nav className="mx-auto max-w-7xl px-4 py-3 sm:px-6" aria-label="Mobile">
          <ul className={cn('divide-y divide-border/70', open && 'drawer-open')}>
            {navItems.map((item, index) => {
              const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <li key={item.name}>
                  <Link
                    href={item.href}
                    aria-current={isActive ? 'page' : undefined}
                    className={cn(
                      'group flex items-center justify-between py-3 text-sm font-medium transition-colors',
                      isActive ? 'text-primary-light' : 'text-body hover:text-foreground'
                    )}
                  >
                    <span className="flex items-center gap-3">
                      <span className="index-num">{String(index + 1).padStart(2, '0')}</span>
                      {item.name}
                    </span>
                    {isActive && <span className="h-1 w-1 rounded-full bg-primary" />}
                  </Link>
                </li>
              );
            })}
          </ul>
          <div className="mt-3 flex items-center justify-between border-t border-border pt-3">
            <span className="text-[10.5px] uppercase tracking-[0.15em] text-muted">Theme</span>
            <ThemeToggle />
          </div>
        </nav>
      </div>
    </header>
  );
}
