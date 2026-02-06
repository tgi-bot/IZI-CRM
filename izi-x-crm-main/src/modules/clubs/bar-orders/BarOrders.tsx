import React from 'react';
import type { FC } from 'react';
import { PageContent } from '@/src/pages/crm/components/PageContent';
import { useCurrentClub } from '@/src/pages/crm/hooks';
import { useUrlEntity } from '@/src/core';
import { EntityType } from '@/src/core';
import { useBarOrderList } from './hooks/useBarOrderList';
import { BarOrdersFiltersBarView } from './views/BarOrdersFiltersBarView';
import { BarOrdersListView } from './views/BarOrdersListView';

export const BarOrders: FC = () => {
  const { clubId } = useCurrentClub();
  const useList = useBarOrderList({ clubId });
  const { openEntity } = useUrlEntity({
    entityType: EntityType.PRODUCT_ORDER,
  });
  const filterBarContent = (
    <BarOrdersFiltersBarView
      filters={useList.filters}
      hasActiveFilters={useList.hasActiveFilters}
      onReset={useList.filters.onReset}
    />
  );

  return (
    <PageContent filters={filterBarContent} scrollable={false}>
      <div className="h-full flex flex-col min-h-0">
        <BarOrdersListView
          orders={useList.orders}
          totalCount={useList.totalCount}
          loading={useList.loading}
          page={useList.page}
          pageSize={useList.pageSize}
          onPageChange={useList.onPageChange}
          onPageSizeChange={useList.onPageSizeChange}
          onRowClick={(order) => openEntity(order)}
          hasActiveFilters={useList.hasActiveFilters}
        />
      </div>
    </PageContent>
  );
};
