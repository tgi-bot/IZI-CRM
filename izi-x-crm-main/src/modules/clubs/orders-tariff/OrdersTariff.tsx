import React, { useMemo } from 'react';
import type { FC } from 'react';
import { PageContent } from '@/src/pages/crm/components/PageContent';
import { useCurrentClub } from '@/src/pages/crm/hooks';
import { useUrlEntity } from '@/src/core';
import { EntityType } from '@/src/core';
import { useOrderTariffList } from './hooks/useOrderTariffList';
import { OrdersTariffFiltersBarView } from './views/OrdersTariffFiltersBarView';
import { OrdersTariffListView } from './views/OrdersTariffListView';

export const OrdersTariff: FC = () => {
  const { clubId } = useCurrentClub();
  const useList = useOrderTariffList({ clubId });

  const { openEntity } = useUrlEntity({
    entityType: EntityType.PLAYER_TARIFF,
  });

  const filterBarContent = (
    <OrdersTariffFiltersBarView
      filters={useList.filters}
      loadTariffsPage={useList.loadTariffsPage}
      loadTariffOne={useList.loadTariffOne}
    />
  );

  const hasActiveFilters = useMemo(() => {
    const filters = useList.filters;

    return (
      filters.playerId.value !== null ||
      filters.tariffId.value !== null ||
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
        <OrdersTariffListView
          orderTariffs={useList.orderTariffs}
          totalCount={useList.totalCount}
          loading={useList.loading}
          page={useList.page}
          pageSize={useList.pageSize}
          onPageChange={useList.onPageChange}
          onPageSizeChange={useList.onPageSizeChange}
          onRowClick={(orderTariff) => openEntity(orderTariff)}
          hasActiveFilters={hasActiveFilters}
        />
      </div>
    </PageContent>
  );
};
