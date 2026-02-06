import React, { useMemo, useState } from 'react';
import type { FC } from 'react';
import { Plus } from 'lucide-react';
import { useIntl } from 'react-intl';
import { Button } from '@/src/components';
import { PageContent } from '@/src/pages/crm/components/PageContent';
import { useCurrentClub } from '@/src/pages/crm/hooks';
import { useUrlEntity } from '@/src/core';
import { EntityType } from '@/src/core';
import { useOrderList } from './hooks/useOrderList';
import { OrdersFiltersBarView } from './views/OrdersFiltersBarView';
import { OrdersListView } from './views/OrdersListView';
import { PlaceOrderModalView } from '../place-order/views/PlaceOrderModalView';
import type { MessageKey } from '@/src/generated/messages';

export const Orders: FC = () => {
  const intl = useIntl();
  const t = (id: MessageKey) => intl.formatMessage({ id });
  const { clubId } = useCurrentClub();
  const useList = useOrderList({ clubId });
  const [isPlaceOrderModalOpen, setIsPlaceOrderModalOpen] = useState(false);
  const { openEntity } = useUrlEntity({
    entityType: EntityType.ORDER,
  });
  const filterBarContent = <OrdersFiltersBarView filters={useList.filters} />;
  const hasActiveFilters = useMemo(() => {
    const filters = useList.filters;

    return (
      filters.playerId.value !== null ||
      filters.status.value !== null ||
      filters.paymentStatus.value !== null ||
      filters.dateFrom.value !== null ||
      filters.dateTo.value !== null
    );
  }, [useList.filters]);

  return (
    <>
      <PageContent
        filters={filterBarContent}
        actions={
          <div className="flex items-center gap-2">
            <Button variant="brand" onClick={() => setIsPlaceOrderModalOpen(true)}>
              <Plus size={16} className="mr-2" />
              {t('orders.actions.addOrder')}
            </Button>
          </div>
        }
        scrollable={false}
      >
        <div className="h-full flex flex-col min-h-0">
          <OrdersListView
            orders={useList.orders}
            totalCount={useList.totalCount}
            loading={useList.loading}
            page={useList.page}
            pageSize={useList.pageSize}
            onPageChange={useList.onPageChange}
            onPageSizeChange={useList.onPageSizeChange}
            onRowClick={(order) => openEntity(order)}
            hasActiveFilters={hasActiveFilters}
          />
        </div>
      </PageContent>
      <PlaceOrderModalView
        isOpen={isPlaceOrderModalOpen}
        onClose={() => setIsPlaceOrderModalOpen(false)}
        onOrderCreated={(order) => {
          setIsPlaceOrderModalOpen(false);
          openEntity({ id: order.id });
        }}
      />
    </>
  );
};
