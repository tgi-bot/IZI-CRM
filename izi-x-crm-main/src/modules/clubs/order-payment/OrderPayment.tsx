import React, { useCallback } from 'react';
import type { FC } from 'react';
import { useIntl } from 'react-intl';
import { PageContent } from '@/src/pages/crm/components/PageContent';
import { useCurrentClub } from '@/src/pages/crm/hooks';
import { useUnpaidOrders } from './hooks/useUnpaidOrders';
import { UnpaidOrdersListView } from './components/UnpaidOrdersListView';
import type { OrderFieldsFragment } from '@graphql/generated/graphql';
import type { MessageKey } from '@/src/generated/messages';
import { EntityType, useNavStack } from '@/src/core';

export const OrderPayment: FC = () => {
  const { clubId } = useCurrentClub();
  const intl = useIntl();
  const t = (id: MessageKey) => intl.formatMessage({ id });
  const nav = useNavStack();

  const { orders, totalCount, loading, page, pageSize, onPageChange, onPageSizeChange } =
    useUnpaidOrders({ clubId });

  const handleOrderSelect = useCallback(
    (order: OrderFieldsFragment) => {
      nav.push(EntityType.ORDER, { id: order.id });
    },
    [nav]
  );

  return (
    <>
      <PageContent>
        <div className="space-y-4">
          <div>
            <h1 className="text-2xl font-semibold mb-2">{t('orderPayment.page.title')}</h1>
            <p className="text-sm text-muted-foreground">{t('orderPayment.page.description')}</p>
          </div>
          <UnpaidOrdersListView
            orders={orders}
            totalCount={totalCount}
            loading={loading}
            page={page}
            pageSize={pageSize}
            onPageChange={onPageChange}
            onPageSizeChange={onPageSizeChange}
            onOrderSelect={handleOrderSelect}
          />
        </div>
      </PageContent>
    </>
  );
};
