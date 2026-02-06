import React, { useMemo } from 'react';
import type { FC } from 'react';
import { PageContent } from '@/src/pages/crm/components/PageContent';
import { useCurrentClub } from '@/src/pages/crm/hooks';
import { useUrlEntity } from '@/src/core';
import { EntityType } from '@/src/core';
import { useOrderComboList } from './hooks/useOrderComboList';
import { OrdersComboFiltersBarView } from './views/OrdersComboFiltersBarView';
import { OrdersComboListView } from './views/OrdersComboListView';

export const OrdersCombo: FC = () => {
  const { clubId } = useCurrentClub();
  const useList = useOrderComboList({ clubId });

  const { openEntity } = useUrlEntity({
    entityType: EntityType.PLAYER_COMBO,
  });

  const filterBarContent = (
    <OrdersComboFiltersBarView
      filters={useList.filters}
      loadCombosPage={useList.loadCombosPage}
      loadComboOne={useList.loadComboOne}
    />
  );

  const hasActiveFilters = useMemo(() => {
    const filters = useList.filters;

    return (
      filters.playerId.value !== null ||
      filters.comboId.value !== null ||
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
        <OrdersComboListView
          orderCombos={useList.orderCombos}
          totalCount={useList.totalCount}
          loading={useList.loading}
          page={useList.page}
          pageSize={useList.pageSize}
          onPageChange={useList.onPageChange}
          onPageSizeChange={useList.onPageSizeChange}
          onRowClick={(orderCombo) => openEntity(orderCombo)}
          hasActiveFilters={hasActiveFilters}
        />
      </div>
    </PageContent>
  );
};
