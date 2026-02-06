import React from 'react';
import type { FC } from 'react';
import { useUrlEntity } from '@/src/core';
import { EntityType } from '@/src/entities/types';
import { EntityListItem } from '@/src/components';
import { FormattedDateTime, FormattedEnum } from '@/src/components';
import type { PlayerComboListItemFragment } from '@graphql/generated/graphql';
import { useCurrencyConverters } from '@/src/pages/crm/hooks';
import { OrderStatus } from '@graphql/generated/graphql';

interface OrderComboListItemProps {
  orderCombo: PlayerComboListItemFragment;
}

export const OrderComboListItem: FC<OrderComboListItemProps> = ({ orderCombo }) => {
  const { openEntity } = useUrlEntity({
    entityType: EntityType.PLAYER_COMBO,
  });
  const { formatMinor, formatMajor } = useCurrencyConverters();
  const formatAmount = (value: Parameters<typeof formatMinor>[0] | number): string =>
    typeof value === 'number' ? formatMajor(value) : formatMinor(value);

  const handleClick = () => {
    openEntity({ id: orderCombo.id });
  };

  const comboName = orderCombo.combo?.name || orderCombo.name;

  return (
    <EntityListItem
      primaryText={comboName}
      secondaryText={
        orderCombo.createdAt ? <FormattedDateTime value={orderCombo.createdAt} /> : undefined
      }
      rightContent={
        <div className="flex items-center gap-2">
          <div className="font-semibold text-sm">{formatAmount(orderCombo.price)}</div>
          <FormattedEnum enum={OrderStatus} value={orderCombo.status} />
        </div>
      }
      onClick={handleClick}
    />
  );
};

OrderComboListItem.displayName = 'OrderComboListItem';
