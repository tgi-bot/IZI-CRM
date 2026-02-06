import React from 'react';
import type { FC } from 'react';
import { useUrlEntity } from '@/src/core';
import { EntityType } from '@/src/entities/types';
import { EntityListItem } from '@/src/components';
import { FormattedDateTime, FormattedEnum } from '@/src/components';
import { useIntl } from 'react-intl';
import type { MessageKey } from '@/src/generated/messages';
import type { PlayerTariffListItemFragment } from '@graphql/generated/graphql';
import { useCurrencyConverters } from '@/src/pages/crm/hooks';
import { PlayerTariffStatus } from '@graphql/generated/graphql';

interface OrderTariffListItemProps {
  orderTariff: PlayerTariffListItemFragment;
}

export const OrderTariffListItem: FC<OrderTariffListItemProps> = ({ orderTariff }) => {
  const { openEntity } = useUrlEntity({
    entityType: EntityType.PLAYER_TARIFF,
  });
  const intl = useIntl();
  const { formatMinor, formatMajor } = useCurrencyConverters();
  const formatAmount = (value: Parameters<typeof formatMinor>[0] | number): string =>
    typeof value === 'number' ? formatMajor(value) : formatMinor(value);
  const t = (id: MessageKey) => intl.formatMessage({ id });

  const handleClick = () => {
    openEntity({ id: orderTariff.id });
  };

  const tariffName = orderTariff.tariff?.name || orderTariff.name;

  return (
    <EntityListItem
      primaryText={tariffName}
      secondaryText={
        orderTariff.createdAt ? <FormattedDateTime value={orderTariff.createdAt} /> : undefined
      }
      rightContent={
        <div className="flex items-center gap-2">
          {orderTariff.playerComboId ? (
            <div className="text-xs text-muted-foreground">
              {t('playersTariffs.listItem.inCombo')}
            </div>
          ) : (
            <div className="font-semibold text-sm">{formatAmount(orderTariff.price)}</div>
          )}
          <FormattedEnum enum={PlayerTariffStatus} value={orderTariff.status} />
        </div>
      }
      onClick={handleClick}
    />
  );
};

OrderTariffListItem.displayName = 'OrderTariffListItem';
