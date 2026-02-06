import React from 'react';
import type { FC } from 'react';
import { useUrlEntity } from '@/src/core';
import { EntityType } from '@/src/entities/types';
import { EntityListItem } from '@/src/components';
import { FormattedDateTime, FormattedEnum } from '@/src/components';
import { useIntl } from 'react-intl';
import type { MessageKey } from '@/src/generated/messages';
import type { PlayerProductListItemFragment } from '@graphql/generated/graphql';
import { useCurrencyConverters } from '@/src/pages/crm/hooks';
import { PlayerProductStatus } from '@graphql/generated/graphql';

interface OrderProductListItemProps {
  orderProduct: PlayerProductListItemFragment;
}

export const OrderProductListItem: FC<OrderProductListItemProps> = ({ orderProduct }) => {
  const { openEntity } = useUrlEntity({
    entityType: EntityType.PLAYER_PRODUCT,
  });
  const intl = useIntl();
  const { formatMinor, formatMajor } = useCurrencyConverters();
  const formatAmount = (value: Parameters<typeof formatMinor>[0] | number): string =>
    typeof value === 'number' ? formatMajor(value) : formatMinor(value);
  const t = (id: MessageKey) => intl.formatMessage({ id });

  const handleClick = () => {
    openEntity({ id: orderProduct.id });
  };

  const productName = orderProduct.product?.name || orderProduct.name;

  return (
    <EntityListItem
      primaryText={productName}
      secondaryText={
        orderProduct.createdAt ? <FormattedDateTime value={orderProduct.createdAt} /> : undefined
      }
      rightContent={
        <div className="flex items-center gap-2">
          {orderProduct.playerComboId ? (
            <div className="text-xs text-muted-foreground">
              {t('playersProducts.listItem.inCombo')}
            </div>
          ) : (
            <div className="font-semibold text-sm">{formatAmount(orderProduct.price)}</div>
          )}
          <FormattedEnum enum={PlayerProductStatus} value={orderProduct.status} />
        </div>
      }
      onClick={handleClick}
    />
  );
};

OrderProductListItem.displayName = 'OrderProductListItem';
