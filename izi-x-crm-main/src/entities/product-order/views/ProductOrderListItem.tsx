import React from 'react';
import type { FC } from 'react';
import { EntityType } from '@/src/entities/types';
import { useUrlEntity } from '@/src/core';
import { EntityListItem } from '@/src/components';
import { ShoppingBag } from 'lucide-react';
import type { PlayerProductOrderFieldsFragment } from '@graphql/generated/graphql';
import { useIntl } from 'react-intl';
import type { MessageKey } from '@/src/generated/messages';
import { FormattedDateTime, FormattedEnum } from '@/src/components';
import { PlayerProductOrderStatus } from '@graphql/generated/graphql';

interface ProductOrderListItemProps {
  barOrder: PlayerProductOrderFieldsFragment;
  title?: string;
}

export const ProductOrderListItem: FC<ProductOrderListItemProps> = ({ barOrder, title }) => {
  const intl = useIntl();
  const t = (id: MessageKey) => intl.formatMessage({ id });
  const { openEntity } = useUrlEntity({
    entityType: EntityType.PRODUCT_ORDER,
  });

  const handleClick = () => {
    openEntity({ id: barOrder.id });
  };

  return (
    <EntityListItem
      title={title}
      icon={title ? ShoppingBag : undefined}
      primaryText={title ? undefined : t('barOrders.listItem.title')}
      secondaryText={<FormattedDateTime value={barOrder.createdAt} />}
      rightContent={<FormattedEnum enum={PlayerProductOrderStatus} value={barOrder.status} />}
      onClick={handleClick}
    />
  );
};
