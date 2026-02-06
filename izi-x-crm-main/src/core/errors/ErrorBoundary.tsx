import { Component, ErrorInfo, ReactNode } from 'react';
import { logger } from '@/src/core/logger';
import { ErrorDisplay, AppLoading } from '@/src/components';
import { getGraphQLErrorCode } from './error-utils';
import { ErrorCodes } from '@graphql/generated/graphql';

interface Props {
  children: ReactNode;
}
interface State {
  error: Error | null;
  errorInfo: ErrorInfo | null;
  resetKey: number;
}
/**
 * ErrorBoundary
 *
 * Responsibilities:
 * - Catches React component errors and displays error UI
 * - Logs errors for debugging
 * - Provides error recovery options
 * - Shows loader for Unauthorized errors (redirect handled by Apollo errorLink)
 *
 * Component boundaries:
 * ✅ Handles React component errors
 */
class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    error: null,
    errorInfo: null,
    resetKey: 0,
  };
  public static getDerivedStateFromError(error: Error): Partial<State> {
    return { error, errorInfo: null };
  }
  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    logger.error('Uncaught error in ErrorBoundary', 'ErrorBoundary', error);
    logger.error('ErrorInfo', 'ErrorBoundary', undefined, errorInfo);
    this.setState({ error, errorInfo });
  }
  private handleReset = () => {
    this.setState((prevState) => ({
      error: null,
      errorInfo: null,
      resetKey: prevState.resetKey + 1,
    }));
  };
  public render() {
    if (this.state.error) {
      // Check if this is an Unauthorized error - show loader (redirect handled by Apollo errorLink)
      const errorCode = getGraphQLErrorCode(this.state.error);

      if (errorCode === ErrorCodes.Unauthorized) {
        return <AppLoading />;
      }

      return (
        <ErrorDisplay
          error={this.state.error}
          errorInfo={this.state.errorInfo}
          onReset={this.handleReset}
        />
      );
    }

    return (
      <div key={this.state.resetKey} className="h-full">
        {this.props.children}
      </div>
    );
  }
}
export { ErrorBoundary };
export default ErrorBoundary;
