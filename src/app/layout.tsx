import type { Metadata, Viewport } from 'next';
import './globals.css';
import { Navbar } from '@/components/layout/Navbar';
import { AppProvider } from '@/lib/context/AppContext';
import { ErrorBoundary } from '@/components/layout/ErrorBoundary';
import { ToastHost } from '@/components/layout/ToastHost';
import { CommandPalette } from '@/components/layout/CommandPalette';
import { PageTransition } from '@/components/layout/PageTransition';
import { THEME_INIT_SCRIPT } from '@/lib/theme';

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
  themeColor: [
    { media: '(prefers-color-scheme: dark)', color: '#0b0c0e' },
    { media: '(prefers-color-scheme: light)', color: '#f7f5f0' },
  ],
  colorScheme: 'dark light',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning>
      <head>
        {/* Apply the stored theme before first paint to avoid a theme flash. */}
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="flex min-h-screen flex-col bg-background text-foreground antialiased">
        <AppProvider>
          <ErrorBoundary>
            <a
              href="#main-content"
              className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[120] focus:rounded-lg focus:border focus:border-border-strong focus:bg-card focus:px-4 focus:py-2 focus:text-sm focus:text-foreground"
            >
              Skip to content
            </a>
            <Navbar />
            <main id="main-content" className="flex-1">
              <PageTransition>{children}</PageTransition>
            </main>
            <footer className="mt-20 border-t border-border">
              <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-8 text-xs text-muted sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
                <div className="flex items-center gap-3">
                  <span className="flex h-6 w-6 items-center justify-center rounded border border-border-strong font-mono text-[10px] font-semibold text-primary-light">
                    TS
                  </span>
                  <span>
                    <span className="font-medium text-body">TradeSignal</span>
                    <span className="mx-2 text-border-strong">/</span>
                    Open-source NSE analytics
                  </span>
                </div>
                <span className="leading-relaxed sm:text-right">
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
