import React from 'react';
import type { FC } from 'react';
import { useUrlEntity } from '@/src/core';
import { EntityType } from '@/src/entities/types';
import { EntityListItem } from '@/src/components';
import { ShoppingBag } from 'lucide-react';
import type { OrderListItemFragment } from '@graphql/generated/graphql';
import { useCurrencyConverters } from '@/src/pages/crm/hooks';
import { useIntl } from 'react-intl';
import type { MessageKey } from '@/src/generated/messages';
import { FormattedDateTime, FormattedEnum } from '@/src/components';
import { OrderStatus } from '@graphql/generated/graphql';

interface OrderListItemProps {
  order: OrderListItemFragment;
  title?: string;
}

export const OrderListItem: FC<OrderListItemProps> = ({ order, title }) => {
  const { openEntity } = useUrlEntity({
    entityType: EntityType.ORDER,
  });
  const intl = useIntl();
  const { formatMinor, formatMajor } = useCurrencyConverters();
  const formatAmount = (value: Parameters<typeof formatMinor>[0] | number): string =>
    typeof value === 'number' ? formatMajor(value) : formatMinor(value);
  const t = (id: MessageKey) => intl.formatMessage({ id });

  const handleClick = () => {
    openEntity({ id: order.id });
  };

  const totalAmount = order.totalAmount;

  const primaryText = order.createdAt ? (
    <>
      {t('orders.listItem.orderPrefix')} <FormattedDateTime value={order.createdAt} />
    </>
  ) : (
    `${t('orders.listItem.orderNumberPrefix')}${order.id.slice(-8)}`
  );

  return (
    <EntityListItem
      title={title}
      icon={title ? ShoppingBag : undefined}
      primaryText={title ? primaryText : <FormattedDateTime value={order.createdAt} />}
      rightContent={
        <div className="flex items-center gap-2">
          <FormattedEnum enum={OrderStatus} value={order.status} />
          <div className="font-semibold text-sm">{formatAmount(totalAmount)}</div>
        </div>
      }
      onClick={handleClick}
    />
  );
};
