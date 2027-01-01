import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred while loading the gallery.',
    };
  }

  public componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('UYIRPPU ErrorBoundary:', error, info);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-white px-6 py-16">
          <div className="max-w-lg w-full border border-[#E6E4DE] p-8 text-center">
            <p className="text-xs font-mono tracking-wider text-[#5E5C57] uppercase mb-3">
              UYIRPPU Gallery Notice
            </p>
            <h1 className="font-serif text-3xl font-medium text-[#141413] mb-3">
              Something interrupted your view
            </h1>
            <p className="text-sm text-[#5E5C57] leading-relaxed mb-6 break-words">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                window.location.reload();
              }}
              className="px-5 py-2.5 text-sm font-medium bg-[#1E3A8A] text-white hover:bg-[#172E6E] transition-colors cursor-pointer"
            >
              Reload Gallery
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
