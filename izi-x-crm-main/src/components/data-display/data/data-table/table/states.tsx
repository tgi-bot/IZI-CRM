import React from 'react';
import type { FC, ReactNode } from 'react';
import { Table as TableIcon, RefreshCw } from 'lucide-react';
import { useIntl } from 'react-intl';
import { Spin } from 'antd';
import { Button, FieldError } from '@/src/components';
import { EmptyState } from '../../../states/empty-state/EmptyState';
import { TableBody, TableCell, TableRow } from './Table';

interface TableLoadingStateProps {
  colSpan: number;
  message?: string;
}

export const TableLoadingState: FC<TableLoadingStateProps> = ({ colSpan, message }) => {
  const intl = useIntl();
  const localizedMessage = message ?? intl.formatMessage({ id: 'common.loading' });

  return (
    <TableBody>
      <TableRow>
        <TableCell colSpan={colSpan} className="text-center py-12">
          <div className="flex flex-col items-center gap-2">
            <Spin size="default" />
            <p className="text-sm text-muted-foreground">{localizedMessage}</p>
          </div>
        </TableCell>
      </TableRow>
    </TableBody>
  );
};

TableLoadingState.displayName = 'TableLoadingState';

interface TableErrorStateProps {
  colSpan: number;
  error?: Error | null;
  defaultMessage?: string;
  onRetry?: () => void;
}

export const TableErrorState: FC<TableErrorStateProps> = ({
  colSpan,
  error,
  defaultMessage,
  onRetry,
}) => {
  const intl = useIntl();
  const localizedMessage = defaultMessage ?? intl.formatMessage({ id: 'dataTable.error' });

  return (
    <TableBody>
      <TableRow>
        <TableCell colSpan={colSpan} className="text-center py-12">
          <div className="flex flex-col items-center gap-4">
            <FieldError>{error?.message || localizedMessage}</FieldError>
            {onRetry && (
              <Button variant="outline" size="sm" onClick={onRetry} className="gap-2">
                <RefreshCw className="h-4 w-4" />
                {intl.formatMessage({ id: 'common.loading' }) || 'Перезагрузить'}
              </Button>
            )}
          </div>
        </TableCell>
      </TableRow>
    </TableBody>
  );
};

TableErrorState.displayName = 'TableErrorState';

interface TableEmptyStateProps {
  colSpan: number;
  message?: string;
  title?: string;
  description?: string;
  action?: ReactNode;
}

export const TableEmptyState: FC<TableEmptyStateProps> = ({
  colSpan,
  message,
  title,
  description,
  action,
}) => {
  const intl = useIntl();
  const localizedMessage = message ?? intl.formatMessage({ id: 'dataTable.empty' });

  return (
    <TableBody>
      <TableRow>
        <TableCell colSpan={colSpan} className="p-0 text-center">
          <div className="py-8 flex justify-center">
            <EmptyState
              icon={TableIcon}
              title={title || localizedMessage}
              description={description}
              action={action}
            />
          </div>
        </TableCell>
      </TableRow>
    </TableBody>
  );
};

TableEmptyState.displayName = 'TableEmptyState';

interface TableBodyWithStatesProps {
  colSpan: number;
  loading?: boolean;
  error?: Error | null;
  empty?: boolean;
  loadingMessage?: string;
  errorMessage?: string;
  emptyMessage?: string;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: ReactNode;
  onRetry?: () => void;
  children: ReactNode;
}

export const TableBodyWithStates: FC<TableBodyWithStatesProps> = ({
  colSpan,
  loading = false,
  error = null,
  empty = false,
  loadingMessage,
  errorMessage,
  emptyMessage,
  emptyTitle,
  emptyDescription,
  emptyAction,
  onRetry,
  children,
}) => {
  const intl = useIntl();
  const localizedLoadingMessage = loadingMessage ?? intl.formatMessage({ id: 'common.loading' });
  const localizedErrorMessage = errorMessage ?? intl.formatMessage({ id: 'dataTable.error' });
  const localizedEmptyMessage = emptyMessage ?? intl.formatMessage({ id: 'dataTable.empty' });

  if (loading) {
    return <TableLoadingState colSpan={colSpan} message={localizedLoadingMessage} />;
  }

  if (error) {
    return (
      <TableErrorState
        colSpan={colSpan}
        error={error}
        defaultMessage={localizedErrorMessage}
        onRetry={onRetry}
      />
    );
  }

  if (empty) {
    return (
      <TableEmptyState
        colSpan={colSpan}
        message={localizedEmptyMessage}
        title={emptyTitle}
        description={emptyDescription}
        action={emptyAction}
      />
    );
  }

  return <TableBody>{children}</TableBody>;
};

TableBodyWithStates.displayName = 'TableBodyWithStates';
