import { Component, ErrorInfo, ReactNode } from 'react';
import { Button } from '@/src/components';
import { logger } from '../logger';
import { useNavStack } from './NavStackContext';
import { detectErrorType, ErrorType } from '../errors';

interface Props {
  children: ReactNode;
}
interface State {
  error: Error | null;
}
/**
 * EntityErrorBoundary
 * Simplified error boundary for nav-stack entities
 * Shows "entity not found" message for GraphQL errors
 * Shows full error details for other errors
 */
class EntityErrorBoundaryClass extends Component<Props, State> {
  public state: State = {
    error: null,
  };
  public static getDerivedStateFromError(error: Error): State {
    return { error };
  }
  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    logger.error('Error in EntityErrorBoundary', 'EntityErrorBoundary', error, errorInfo);
  }
  public render() {
    if (this.state.error) {
      return <EntityErrorFallback error={this.state.error} />;
    }

    return this.props.children;
  }
}
interface EntityErrorFallbackProps {
  error: Error;
}
function EntityErrorFallback({ error }: EntityErrorFallbackProps): ReactNode {
  const { pop } = useNavStack();
  const errorType = detectErrorType(error);
  const isGraphQLError = errorType === ErrorType.GRAPHQL;
  const handleClose = () => {
    pop();
  };

  // Show "entity not found" only for GraphQL errors (Apollo requests)
  if (isGraphQLError) {
    return (
      <div className="space-y-6">
        <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
          <p className="text-lg font-semibold text-foreground mb-2">Сущность не найдена</p>
          <p className="text-sm text-muted-foreground mb-6">
            Запрошенная сущность не существует или была удалена
          </p>
          <Button onClick={handleClose} variant="outline">
            Закрыть
          </Button>
        </div>
      </div>
    );
  }

  // Show full error for other errors
  return (
    <div className="space-y-6">
      <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
        <p className="text-lg font-semibold text-foreground mb-2">Произошла ошибка</p>
        <div className="mb-4 p-4 bg-muted/50 rounded-xl border border-border max-w-full">
          <p className="text-sm text-destructive font-mono break-all">{error.message}</p>
          {error.stack && (
            <details className="mt-3">
              <summary className="cursor-pointer text-xs text-muted-foreground hover:text-foreground">
                Подробности
              </summary>
              <pre className="mt-2 text-xs font-mono text-muted-foreground overflow-auto max-h-64 p-3 bg-background rounded border border-border">
                {error.stack}
              </pre>
            </details>
          )}
        </div>
        <Button onClick={handleClose} variant="outline">
          Закрыть
        </Button>
      </div>
    </div>
  );
}

export const EntityErrorBoundary = EntityErrorBoundaryClass;
