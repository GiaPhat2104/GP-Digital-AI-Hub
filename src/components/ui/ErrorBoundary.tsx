import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState = {
    hasError: false,
    errorMessage: '',
  };

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'Unexpected application error',
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    console.error('ErrorBoundary caught an error:', error, errorInfo);
  }

  private handleReload = (): void => {
    window.location.reload();
  };

  private handleReset = (): void => {
    this.setState({ hasError: false, errorMessage: '' });
  };

  public render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen w-full bg-[#030712] text-slate-100 flex items-center justify-center p-6">
          <div className="w-full max-w-md rounded-2xl border border-white/[0.08] bg-[#080D22]/90 backdrop-blur-xl p-8 text-center shadow-[0_0_50px_rgba(0,240,255,0.08)]">
            <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl border border-rose-500/30 bg-rose-500/10 text-rose-400">
              <AlertTriangle className="h-7 w-7" />
            </div>
            <h1 className="text-xl font-semibold tracking-tight text-white">
              Đã xảy ra lỗi giao diện
            </h1>
            <p className="mt-2 text-sm text-slate-400 leading-relaxed">
              GP Digital AI Assistant Hub gặp sự cố không mong muốn. Vui lòng tải lại trang để tiếp tục.
            </p>
            {this.state.errorMessage && (
              <div className="mt-4 rounded-xl border border-white/[0.06] bg-black/40 px-4 py-3 text-left font-mono text-xs text-rose-300/90 break-words">
                {this.state.errorMessage}
              </div>
            )}
            <div className="mt-6 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={this.handleReset}
                className="rounded-xl border border-white/[0.1] bg-white/[0.04] px-4 py-2.5 text-sm font-medium text-slate-200 transition hover:bg-white/[0.08] cursor-pointer"
              >
                Thử lại
              </button>
              <button
                type="button"
                onClick={this.handleReload}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#00f0ff] to-sky-400 px-5 py-2.5 text-sm font-semibold text-[#030712] shadow-[0_0_24px_rgba(0,240,255,0.28)] transition hover:brightness-110 cursor-pointer"
              >
                <RefreshCw className="h-4 w-4" />
                Tải lại trang
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
