import type { Metadata } from 'next';
import './globals.css';
import { Navbar } from '@/components/layout/Navbar';
import { AppProvider } from '@/lib/context/AppContext';
import { ErrorBoundary } from '@/components/layout/ErrorBoundary';

export const metadata: Metadata = {
  title: 'TradeSignal | Five Factors. One Informed Decision.',
  description: 'Deterministic, rule-based, explainable quantitative trading decision system and backtest platform for NSE equities.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="bg-background text-gray-100 min-h-screen flex flex-col">
        <AppProvider>
          <ErrorBoundary>
            <Navbar />
            <main className="flex-1">{children}</main>
            <footer className="border-t border-border py-6 text-center text-xs text-muted">
              TradeSignal &bull; Dumroo Hackathon 2026 &bull; Simulated Quantitative Trading System (No Real Money)
            </footer>
          </ErrorBoundary>
        </AppProvider>
      </body>
    </html>
  );
}
