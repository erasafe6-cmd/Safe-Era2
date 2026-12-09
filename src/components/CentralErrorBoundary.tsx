import React, { Component, type ReactNode } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class CentralErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('Safe Era Centralized Error Log:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div dir="ltr" className="min-h-screen bg-[#0B1120] text-slate-100 flex items-center justify-center p-6">
          <div className="rounded-2xl bg-[#111C2E] border-2 border-rose-500/50 max-w-lg w-full p-8 text-center space-y-5 shadow-2xl">
            <div className="w-14 h-14 rounded-2xl bg-rose-500/20 border border-rose-500/40 flex items-center justify-center text-rose-400 mx-auto">
              <AlertTriangle className="w-7 h-7" />
            </div>

            <div className="space-y-2">
              <h1 className="text-xl font-extrabold text-white">System Notice / Error Captured</h1>
              <p className="text-xs text-slate-300 leading-relaxed">
                Safe Era encountered a runtime exception or verification boundary fault. Our centralized monitoring service has logged this event.
              </p>
              {this.state.error && (
                <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 text-xs font-mono text-rose-400 text-left overflow-x-auto">
                  {this.state.error.message}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-3 rounded-xl bg-[#0B5D4B] hover:bg-[#094d3e] text-xs font-bold text-white inline-flex items-center gap-2 cursor-pointer shadow-md transition-colors mx-auto"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Reload Safe Era Platform</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
