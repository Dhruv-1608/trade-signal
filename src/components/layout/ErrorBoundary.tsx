'use client';
import React, { Component, ErrorInfo, ReactNode } from 'react';

interface Props { children: ReactNode; }
interface State { hasError: boolean; }

export class ErrorBoundary extends Component<Props, State> {
  public state: State = { hasError: false };
  public static getDerivedStateFromError(_: Error): State { return { hasError: true }; }
  public componentDidCatch(error: Error, errorInfo: ErrorInfo) { console.error('Uncaught error:', error, errorInfo); }
  public render() {
    if (this.state.hasError) return (
        <div className="p-8 text-center text-negative border border-negative rounded-xl bg-card">
            <h2>Critical System Error</h2>
            <p className="text-xs">Application state stabilization failed. Please refresh.</p>
        </div>
    );
    return this.props.children;
  }
}
