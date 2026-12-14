import { Component, ErrorInfo, ReactNode } from 'react';
import Button from './Button';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

// Error boundaries have no hooks equivalent — React only recognizes
// getDerivedStateFromError/componentDidCatch on a class component.
class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Unhandled error in Sorora:', error, info.componentStack);
  }

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-8 text-center">
        <svg width="72" height="40" viewBox="0 0 72 40" fill="none" className="mb-4" aria-hidden="true">
          <circle cx="24" cy="20" r="14" fill="#DCEDE8" />
          <circle cx="48" cy="20" r="14" fill="#F2E6C6" />
          <circle cx="36" cy="20" r="6" fill="#296F62" />
        </svg>
        <h2 className="text-2xl font-display font-semibold mb-5 text-jade-800">
          Something went wrong
        </h2>
        <Button onClick={this.handleReload}>Reload</Button>
      </div>
    );
  }
}

export default ErrorBoundary;
