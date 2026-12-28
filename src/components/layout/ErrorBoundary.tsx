'use client';

import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = { hasError: false, message: null };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error?.message ?? 'Unknown error' };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="mx-auto my-16 max-w-xl px-4">
          <div className="card overflow-hidden p-8 text-center">
            <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl border border-negative/25 bg-negative/10 text-negative">
              <AlertTriangle className="h-7 w-7" />
            </div>
            <h2 className="text-xl font-bold text-foreground">Something went wrong</h2>
            <p className="mt-2 text-sm text-muted">
              The application hit an unexpected state. Your data is simulated and safe — reload to
              recompute the deterministic engine.
            </p>
            {this.state.message && (
              <p className="mt-4 rounded-xl border border-border bg-surface px-4 py-3 font-mono text-xs text-negative">
                {this.state.message}
              </p>
            )}
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="btn-primary mx-auto mt-6"
            >
              <RotateCcw className="h-4 w-4" />
              Reload application
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
