import React, { ErrorInfo } from 'react';
import type { ReactNode } from 'react';
import { AlertTriangle, RefreshCw, Home, Copy } from 'lucide-react';
import { useIntl } from 'react-intl';
import { Button } from '@/src/components';

interface ErrorDisplayProps {
  error: Error;
  errorInfo: ErrorInfo | null;
  onReset: () => void;
}

/**
 * ErrorDisplay
 *
 * Responsibilities:
 * - Displays error UI with error message and stack trace
 * - Provides error recovery actions (reset, reload, go home)
 * - Allows copying error details to clipboard
 *
 * Component boundaries:
 * ✅ Handles error display UI
 * ❌ Does not handle error catching (use ErrorBoundary for that)
 */
export function ErrorDisplay({ error, errorInfo, onReset }: ErrorDisplayProps): ReactNode {
  const intl = useIntl();

  const handleCopy = () => {
    const text = `Error: ${error.toString()}\n${error.stack || ''}\n\nComponent Stack:\n${errorInfo?.componentStack || 'N/A'}`;

    navigator.clipboard.writeText(text);
  };

  return (
    <div className="h-screen flex items-center justify-center bg-background p-8 overflow-hidden">
      <div className="max-w-3xl w-full max-h-full bg-card border border-destructive/50 rounded-2xl p-8 shadow-lg overflow-y-auto">
        <div className="flex items-start gap-4 mb-6">
          <div className="flex-shrink-0 w-12 h-12 rounded-full bg-destructive/10 flex items-center justify-center">
            <AlertTriangle className="w-6 h-6 text-destructive" />
          </div>
          <div className="flex-1">
            <h1 className="text-2xl font-bold text-foreground mb-2">
              {intl.formatMessage({ id: 'errorDisplay.title' })}
            </h1>
            <p className="text-sm text-muted-foreground">
              {intl.formatMessage({ id: 'errorDisplay.description' })}
            </p>
          </div>
        </div>

        <div className="mb-6 p-4 bg-muted/50 rounded-xl border border-border">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-semibold text-foreground">
              {intl.formatMessage({ id: 'errorDisplay.errorMessageLabel' })}
            </span>
            <Button variant="ghost" size="sm" onClick={handleCopy}>
              <Copy className="w-3 h-3" />
              {intl.formatMessage({ id: 'errorDisplay.copy' })}
            </Button>
          </div>
          <code className="text-sm text-destructive font-mono break-all">{error.toString()}</code>
        </div>

        {(error.stack || errorInfo) && (
          <details className="mb-6">
            <summary className="cursor-pointer text-sm font-medium text-foreground mb-3 hover:text-primary transition-colors">
              {intl.formatMessage({ id: 'errorDisplay.detailsTitle' })}
            </summary>
            <div className="mt-3 p-4 bg-muted rounded-xl border border-border space-y-3">
              {error.stack && (
                <div>
                  <p className="text-xs font-semibold text-muted-foreground mb-1">
                    {intl.formatMessage({ id: 'errorDisplay.stackTrace' })}
                  </p>
                  <pre className="text-xs font-mono text-foreground overflow-auto max-h-64 p-3 bg-background rounded border border-border">
                    {error.stack}
                  </pre>
                </div>
              )}
              {errorInfo && (
                <div>
                  <p className="text-xs font-semibold text-muted-foreground mb-1">
                    {intl.formatMessage({ id: 'errorDisplay.componentStack' })}
                  </p>
                  <pre className="text-xs font-mono text-foreground overflow-auto max-h-64 p-3 bg-background rounded border border-border">
                    {errorInfo.componentStack}
                  </pre>
                </div>
              )}
            </div>
          </details>
        )}

        <div className="flex flex-wrap gap-3">
          <Button onClick={onReset}>
            <RefreshCw className="w-4 h-4" />
            {intl.formatMessage({ id: 'errorDisplay.tryAgain' })}
          </Button>
          <Button variant="secondary" onClick={() => window.location.reload()}>
            <RefreshCw className="w-4 h-4" />
            {intl.formatMessage({ id: 'errorDisplay.reloadPage' })}
          </Button>
          <Button variant="outline" onClick={() => (window.location.href = '/')}>
            <Home className="w-4 h-4" />
            {intl.formatMessage({ id: 'errorDisplay.goHome' })}
          </Button>
        </div>
      </div>
    </div>
  );
}
