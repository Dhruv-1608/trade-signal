'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Activity, BarChart2, ShieldAlert, Cpu, BookOpen, Layers } from 'lucide-react';

export function Navbar() {
  const pathname = usePathname();

  const navItems = [
    { name: 'Dashboard', href: '/dashboard', icon: Activity },
    { name: 'Factors', href: '/factors', icon: Layers },
    { name: 'Backtest', href: '/backtest', icon: BarChart2 },
    { name: 'Risk', href: '/risk', icon: ShieldAlert },
    { name: 'Research', href: '/research', icon: Cpu },
    { name: 'Methodology', href: '/methodology', icon: BookOpen },
  ];

  return (
    <header className="border-b border-border bg-card/50 backdrop-blur sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <Link href="/" className="flex items-center space-x-2">
            <div className="w-9 h-9 rounded-lg bg-primary flex items-center justify-center font-bold text-white text-lg">
              TS
            </div>
            <div>
              <span className="font-bold text-lg text-white">TradeSignal</span>
              <span className="block text-xs text-muted">Five Factors. One Decision.</span>
            </div>
          </Link>
        </div>
        <nav className="hidden md:flex space-x-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.name}
                href={item.href}
                className={`flex items-center space-x-2 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-primary/10 text-primary border border-primary/20'
                    : 'text-muted hover:text-white hover:bg-card'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{item.name}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
