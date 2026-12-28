import type { Metadata, Viewport } from 'next';
import './globals.css';
import { Navbar } from '@/components/layout/Navbar';
import { AppProvider } from '@/lib/context/AppContext';
import { ErrorBoundary } from '@/components/layout/ErrorBoundary';
import { ToastHost } from '@/components/layout/ToastHost';
import { CommandPalette } from '@/components/layout/CommandPalette';

export const metadata: Metadata = {
  title: {
    default: 'TradeSignal | Five Factors. One Informed Decision.',
    template: '%s | TradeSignal',
  },
  description:
    'Deterministic, rule-based, explainable quantitative trading decision system and backtest platform for NSE equities.',
  keywords: ['NSE', 'quantitative trading', 'backtesting', 'factor analysis', 'TradeSignal'],
};

export const viewport: Viewport = {
  themeColor: '#070b14',
  colorScheme: 'dark',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="flex min-h-screen flex-col bg-background text-slate-100 antialiased">
        <AppProvider>
          <ErrorBoundary>
            {/* Ambient background grid */}
            <div
              aria-hidden="true"
              className="pointer-events-none fixed inset-0 -z-10 grid-pattern opacity-60"
            />
            <Navbar />
            <main className="flex-1">{children}</main>
            <footer className="mt-16 border-t border-border/70 bg-background/60 backdrop-blur">
              <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-7 text-xs text-muted sm:flex-row sm:px-6 lg:px-8">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-6 w-6 items-center justify-center rounded-md bg-brand-gradient text-[10px] font-black text-white">
                    TS
                  </span>
                  <span>
                    <span className="font-semibold text-slate-200">TradeSignal</span>
                    <span className="mx-1.5 text-border-strong">/</span>
                    Dumroo Hackathon 2026
                  </span>
                </div>
                <span className="text-center sm:text-right">
                  Simulated quantitative trading system · Educational use · No real money
                </span>
              </div>
            </footer>
            <ToastHost />
            <CommandPalette />
          </ErrorBoundary>
        </AppProvider>
      </body>
    </html>
  );
}
