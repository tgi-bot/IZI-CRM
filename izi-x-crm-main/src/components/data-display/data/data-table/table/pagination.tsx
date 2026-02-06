import React, { useRef } from 'react';
import type { FC } from 'react';
import { Pagination } from 'antd';
import { useIntl } from 'react-intl';
import { cn } from '@/src/components';

export interface TablePaginationProps {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  pageSize?: number;
  onPageSizeChange?: (pageSize: number) => void;
  pageSizeOptions?: number[];
  className?: string;
  total?: number;
}

export const TablePagination: FC<TablePaginationProps> = ({
  page,
  totalPages,
  onPageChange,
  pageSize = 20,
  onPageSizeChange,
  pageSizeOptions = [20, 50, 100],
  className,
  total,
}) => {
  const intl = useIntl();
  const lastValidTotalRef = useRef<number | undefined>(total);

  // Update ref when total is defined (including 0)
  if (total !== undefined) {
    lastValidTotalRef.current = total;
  }

  // Use total directly if defined, otherwise fallback to ref or calculated value
  const totalItems =
    total !== undefined ? total : (lastValidTotalRef.current ?? totalPages * pageSize);

  if (
    totalItems <= 0 &&
    totalPages <= 0 &&
    total === undefined &&
    lastValidTotalRef.current === undefined
  )
    return null;

  // Use totalItems directly (it can be 0)
  const displayTotal = totalItems;

  return (
    <div className={cn('flex justify-center py-4', className)}>
      <Pagination
        current={page}
        total={displayTotal}
        pageSize={pageSize}
        showSizeChanger={!!onPageSizeChange}
        pageSizeOptions={pageSizeOptions.map((size) => String(size))}
        onChange={onPageChange}
        onShowSizeChange={(_, size) => {
          onPageSizeChange?.(size);
          onPageChange(1);
        }}
        showTotal={(total, range) =>
          intl.formatMessage(
            { id: 'dataTable.pagination.total' },
            { from: range[0], to: range[1], total }
          )
        }
        hideOnSinglePage={false}
      />
    </div>
  );
};
