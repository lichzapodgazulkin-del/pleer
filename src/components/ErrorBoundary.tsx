import { Component, type ErrorInfo, type ReactNode } from "react";

interface Props {
  children: ReactNode;
}

interface State {
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error("Pleer render error:", error, info.componentStack);
  }

  render(): ReactNode {
    const { error } = this.state;
    if (!error) return this.props.children;
    return (
      <div className="flex h-full items-center justify-center p-10">
        <div className="surface max-w-lg rounded-2xl p-8 text-center">
          <h1 className="text-xl font-bold text-white">Что-то пошло не так</h1>
          <p className="mt-2 text-sm text-sc-muted">{error.message}</p>
          <button
            type="button"
            onClick={() => this.setState({ error: null })}
            className="press mt-5 rounded-full bg-accent px-5 py-2 text-sm font-semibold text-white"
          >
            Попробовать снова
          </button>
        </div>
      </div>
    );
  }
}