import React, { useMemo } from 'react';
import type { FC } from 'react';
import { PageContent } from '@/src/pages/crm/components/PageContent';
import { useCurrentClub } from '@/src/pages/crm/hooks';
import { useUrlEntity } from '@/src/core';
import { EntityType } from '@/src/core';
import { useOrderProductList } from './hooks/useOrderProductList';
import { OrdersProductFiltersBarView } from './views/OrdersProductFiltersBarView';
import { OrdersProductListView } from './views/OrdersProductListView';

export const OrdersProduct: FC = () => {
  const { clubId } = useCurrentClub();
  const useList = useOrderProductList({ clubId });

  const { openEntity } = useUrlEntity({
    entityType: EntityType.PLAYER_PRODUCT,
  });

  const filterBarContent = (
    <OrdersProductFiltersBarView
      filters={useList.filters}
      loadProductsPage={useList.loadProductsPage}
      loadProductOne={useList.loadProductOne}
    />
  );

  const hasActiveFilters = useMemo(() => {
    const filters = useList.filters;

    return (
      filters.playerId.value !== null ||
      filters.productId.value !== null ||
      filters.status.value !== null ||
      filters.dateFrom.value !== null ||
      filters.dateTo.value !== null ||
      filters.priceFrom.value !== null ||
      filters.priceTo.value !== null
    );
  }, [useList.filters]);

  return (
    <PageContent filters={filterBarContent} scrollable={false}>
      <div className="h-full flex flex-col min-h-0">
        <OrdersProductListView
          orderProducts={useList.orderProducts}
          totalCount={useList.totalCount}
          loading={useList.loading}
          page={useList.page}
          pageSize={useList.pageSize}
          onPageChange={useList.onPageChange}
          onPageSizeChange={useList.onPageSizeChange}
          onRowClick={(orderProduct) => openEntity(orderProduct)}
          hasActiveFilters={hasActiveFilters}
        />
      </div>
    </PageContent>
  );
};
