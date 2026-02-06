import React from 'react';
import type { FC } from 'react';
import { Pagination } from 'antd';
import { useIntl } from 'react-intl';
import { AppLoading } from '@/src/components';
import { WarehouseOperationsTable } from './WarehouseOperationsTable';
import type { WarehouseOperationFieldsFragment } from '@graphql/generated/graphql';

interface WarehouseHistoryViewProps {
  operations: WarehouseOperationFieldsFragment[];
  pagination: {
    page: number;
    limit: number;
    totalPages: number;
    total: number;
  };
  onPageChange: (page: number) => void;
  onLimitChange?: (limit: number) => void;
  loading?: boolean;
}

export const WarehouseHistoryView: FC<WarehouseHistoryViewProps> = ({
  operations,
  pagination,
  onPageChange,
  onLimitChange,
  loading = false,
}) => {
  const intl = useIntl();

  if (loading) {
    return <AppLoading fullscreen={false} />;
  }

  return (
    <div className="space-y-4">
      <WarehouseOperationsTable operations={operations} loading={loading} />

      {pagination.totalPages > 1 && (
        <div className="flex justify-center pb-4">
          <Pagination
            current={pagination.page}
            total={pagination.total}
            pageSize={pagination.limit}
            onChange={onPageChange}
            onShowSizeChange={onLimitChange ? (_current, size) => onLimitChange(size) : undefined}
            showSizeChanger={!!onLimitChange}
            pageSizeOptions={['50', '100', '200']}
            showTotal={(total, range) =>
              intl.formatMessage(
                { id: 'warehouseHistory.pagination.total' },
                {
                  start: range[0],
                  end: range[1],
                  total,
                }
              )
            }
          />
        </div>
      )}
    </div>
  );
};
