import { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('MY WATCH ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FFFFFF] text-[#111111] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-[#F8F7F3] border border-[#111111]/10 rounded-2xl p-8 text-center shadow-sm">
            <p className="text-xs font-medium uppercase tracking-[0.2em] text-[#8E703B]">
              MY WATCH
            </p>
            <h1 className="font-serif text-3xl font-semibold mt-2">
              Something went wrong
            </h1>
            <p className="text-sm text-[#5C5C5C] mt-3 leading-relaxed">
              We encountered a temporary issue loading this view. Refreshing restores your storefront cleanly.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 px-6 py-3 bg-[#111111] hover:bg-[#2A2A2A] text-white text-sm font-medium rounded-full transition-colors"
            >
              Reload Storefront
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
