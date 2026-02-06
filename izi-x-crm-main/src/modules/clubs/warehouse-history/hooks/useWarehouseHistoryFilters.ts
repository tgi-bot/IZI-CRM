import { useState } from 'react';
import { WarehouseOperationType } from '@graphql/generated/graphql';

export function useWarehouseHistoryFilters() {
  const [typeFilter, setTypeFilter] = useState<WarehouseOperationType | undefined>(undefined);
  const [dateRangeFilter, setDateRangeFilter] = useState<{ from: string; to: string } | null>(null);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(50);

  const handleTypeChange = (value: WarehouseOperationType | undefined) => {
    setTypeFilter(value);
    setPage(1);
  };

  const handleDateRangeChange = (value: { from: string; to: string } | null) => {
    setDateRangeFilter(value);
    setPage(1);
  };

  const handleResetFilters = () => {
    setTypeFilter(undefined);
    setDateRangeFilter(null);
    setPage(1);
  };

  const handlePageChange = (newPage: number) => {
    setPage(newPage);
  };

  const handleLimitChange = (newLimit: number) => {
    setLimit(newLimit);
    setPage(1);
  };

  return {
    filters: {
      type: {
        value: typeFilter,
        onChange: handleTypeChange,
      },
      dateRange: {
        value: dateRangeFilter,
        onChange: handleDateRangeChange,
      },
      values: {
        type: typeFilter,
        dateRange: dateRangeFilter,
      },
    },
    pagination: {
      page,
      limit,
    },
    handlers: {
      onResetFilters: handleResetFilters,
      onPageChange: handlePageChange,
      onLimitChange: handleLimitChange,
    },
  };
}
