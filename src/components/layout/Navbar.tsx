'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Activity,
  BarChart3,
  BookOpen,
  Cpu,
  Layers,
  Menu,
  Search,
  ShieldAlert,
  X,
} from 'lucide-react';
import { useApp } from '@/lib/context/AppContext';
import { cn } from '@/lib/utils';

const navItems = [
  { name: 'Dashboard', href: '/dashboard', icon: Activity },
  { name: 'Factors', href: '/factors', icon: Layers },
  { name: 'Backtest', href: '/backtest', icon: BarChart3 },
  { name: 'Risk', href: '/risk', icon: ShieldAlert },
  { name: 'Research', href: '/research', icon: Cpu },
  { name: 'Methodology', href: '/methodology', icon: BookOpen },
];

export function Navbar() {
  const pathname = usePathname();
  const { state, openCommandPalette } = useApp();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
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
        'sticky top-0 z-50 border-b transition-all duration-300',
        scrolled
          ? 'border-border/80 bg-background/80 backdrop-blur-xl'
          : 'border-transparent bg-background/40 backdrop-blur-md'
      )}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Brand */}
        <Link href="/" className="group flex items-center gap-3" aria-label="TradeSignal home">
          <div className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-brand-gradient shadow-lg shadow-primary/30 transition-transform duration-200 group-hover:scale-105">
            <Activity className="h-4.5 w-4.5 text-white" strokeWidth={2.5} style={{ width: 18, height: 18 }} />
          </div>
          <div className="leading-tight">
            <span className="block text-[15px] font-bold tracking-tight text-white">
              Trade<span className="text-primary-light">Signal</span>
            </span>
            <span className="block text-[10px] font-medium uppercase tracking-[0.16em] text-muted">
              Five factors · one decision
            </span>
          </div>
        </Link>

        {/* Desktop nav */}
        <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.name}
                href={item.href}
                aria-current={isActive ? 'page' : undefined}
                className={cn(
                  'group relative flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-all duration-200',
                  isActive
                    ? 'bg-primary/10 text-primary-light'
                    : 'text-muted hover:bg-white/[0.04] hover:text-white'
                )}
              >
                <Icon
                  className={cn(
                    'h-4 w-4 transition-colors',
                    isActive ? 'text-primary-light' : 'text-muted group-hover:text-white'
                  )}
                />
                <span>{item.name}</span>
                {isActive && (
                  <span className="absolute inset-x-3 -bottom-[9px] h-0.5 rounded-full bg-primary-light" />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Right side */}
        <div className="hidden items-center gap-3 lg:flex">
          <button
            type="button"
            onClick={openCommandPalette}
            className="flex items-center gap-2 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs text-muted transition-colors hover:border-border-strong hover:text-slate-200"
            aria-label="Open command palette"
          >
            <Search className="h-3.5 w-3.5" />
            <span>Search…</span>
            <kbd className="ml-1 rounded border border-border-strong bg-card px-1 py-0.5 text-[10px]">
              ⌘K
            </kbd>
          </button>
          <span className="chip border-border bg-white/[0.03] text-muted">
            <span className="h-1.5 w-1.5 animate-pulse-soft rounded-full bg-positive" />
            Deterministic • NSE
          </span>
          <span className="hidden text-xs text-muted xl:inline" title="Active symbol">
            {state.selectedSymbol}
          </span>
        </div>

        {/* Mobile toggle */}
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-label={open ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={open}
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-card/70 text-slate-200 transition-colors hover:border-border-strong hover:text-white lg:hidden"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile nav */}
      <div
        className={cn(
          'overflow-hidden border-t border-border/60 bg-background/95 backdrop-blur-xl transition-[max-height,opacity] duration-300 lg:hidden',
          open ? 'max-h-[420px] opacity-100' : 'max-h-0 opacity-0'
        )}
      >
        <nav className="mx-auto grid max-w-7xl gap-1 px-4 py-3 sm:px-6" aria-label="Mobile">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.name}
                href={item.href}
                aria-current={isActive ? 'page' : undefined}
                className={cn(
                  'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-primary/10 text-primary-light'
                    : 'text-muted hover:bg-white/[0.04] hover:text-white'
                )}
              >
                <Icon className="h-4 w-4" />
                <span>{item.name}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
