import React, { Component, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'An unexpected error occurred.' };
  }

  componentDidCatch(error: Error) {
    console.error('Application ErrorBoundary:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F6F4EF] text-[#12233B] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-white border border-[#12233B]/15 p-8 rounded-xl">
            <p className="text-xs font-mono-tabular text-[#C85A17] mb-2">Application Notice</p>
            <h1 className="text-2xl font-display font-bold mb-3">Something interrupted this view</h1>
            <p className="text-sm text-[#52627A] mb-6 leading-relaxed">
              We could not complete the last request cleanly. You can reload the page or return home.
            </p>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => window.location.assign('/')}
                className="px-4 py-2 text-sm font-medium bg-[#0E2340] text-[#F6F4EF] rounded-lg hover:bg-[#153156] transition-colors"
              >
                Return Home
              </button>
              <button
                type="button"
                onClick={() => this.setState({ hasError: false, message: '' })}
                className="px-4 py-2 text-sm font-medium border border-[#12233B]/20 text-[#12233B] rounded-lg hover:bg-[#F6F4EF] transition-colors"
              >
                Try Again
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
