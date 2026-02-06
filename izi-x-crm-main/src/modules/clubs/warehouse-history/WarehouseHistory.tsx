import React from 'react';
import type { FC } from 'react';
import { PageContent } from '@/src/pages/crm/components/PageContent';
import { useCurrentClub } from '@/src/pages/crm/hooks';
import { useWarehouseOperations } from './hooks/useWarehouseOperations';
import { useWarehouseHistoryFilters } from './hooks/useWarehouseHistoryFilters';
import { WarehouseHistoryView } from './views/WarehouseHistoryView';
import { WarehouseHistoryFilters } from './views/WarehouseHistoryFilters';

export const WarehouseHistory: FC = () => {
  const { clubId } = useCurrentClub();
  const useFilters = useWarehouseHistoryFilters();
  const { operations, pagination, loading } = useWarehouseOperations({
    clubId,
    filters: useFilters.filters.values,
    pagination: useFilters.pagination,
  });
  const filterBarContent = (
    <WarehouseHistoryFilters
      filters={useFilters.filters}
      onResetFilters={useFilters.handlers.onResetFilters}
    />
  );

  return (
    <PageContent filters={filterBarContent} scrollable={true}>
      <div className="h-full flex flex-col min-h-0">
        <WarehouseHistoryView
          operations={operations}
          pagination={pagination}
          onPageChange={useFilters.handlers.onPageChange}
          onLimitChange={useFilters.handlers.onLimitChange}
          loading={loading}
        />
      </div>
    </PageContent>
  );
};
