import React from 'react';
import type { FC } from 'react';
import { EntityField, EntityListItem, EntityMetadata, EntitySection } from '@/src/components';
import { Package, User } from 'lucide-react';
import { useIntl } from 'react-intl';
import type { MessageKey } from '@/src/generated/messages';
import type { PlayerProductFieldsFragment } from '@graphql/generated/graphql';
import { PlayerProductStatus } from '@graphql/generated/graphql';
import {
  PlayerProductPlayerFieldsFragmentDoc,
  PlayerProductProductFieldsFragmentDoc,
  PlayerComboListItemFragmentDoc,
} from '@graphql/generated/graphql';
import { useFragment as getFragmentData } from '@graphql/generated/fragment-masking';
import { useCurrencyConverters } from '@/src/pages/crm/hooks';
import { OrderComboListItem } from '@/src/entities/order-combo/views/OrderComboListItem';
import { useNavStack } from '@/src/core';
import { EntityType } from '@/src/entities/types';
import {
  FormattedDateTime,
  FormattedEnum,
  FormattedPhone,
  FormattedPlayerName,
} from '@/src/components';

interface OrderProductViewProps {
  orderProduct: PlayerProductFieldsFragment;
}

export const OrderProductView: FC<OrderProductViewProps> = ({ orderProduct }) => {
  const intl = useIntl();
  const { formatMinor, formatMajor } = useCurrencyConverters();
  const formatAmount = (value: Parameters<typeof formatMinor>[0] | number): string =>
    typeof value === 'number' ? formatMajor(value) : formatMinor(value);
  const { push } = useNavStack();
  const t = (id: MessageKey) => intl.formatMessage({ id });

  const price = orderProduct.price;

  const playerData = orderProduct.player
    ? getFragmentData(PlayerProductPlayerFieldsFragmentDoc, orderProduct.player)
    : null;
  const productData = orderProduct.product
    ? getFragmentData(PlayerProductProductFieldsFragmentDoc, orderProduct.product)
    : null;
  const comboData = orderProduct.playerCombo
    ? getFragmentData(PlayerComboListItemFragmentDoc, orderProduct.playerCombo)
    : null;

  const getPlayerDisplayText = () => {
    if (!playerData) return null;

    return (
      <FormattedPlayerName
        name={playerData.name}
        surname={playerData.surname}
        fallback={
          <FormattedPhone value={playerData.phone} fallback={playerData.email || playerData.id} />
        }
      />
    );
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4">
        <EntityField
          label={t('playersProducts.view.price')}
          value={<span className="text-sm font-semibold">{formatAmount(price)}</span>}
        />
        <EntityField
          label={t('playersProducts.view.status')}
          value={<FormattedEnum enum={PlayerProductStatus} value={orderProduct.status} />}
        />
      </div>

      {productData && orderProduct.productId && (
        <EntityField
          label={t('playersProducts.view.product')}
          value={
            <EntityListItem
              icon={Package}
              iconSize={14}
              primaryText={productData.name || orderProduct.name}
              onClick={() => push(EntityType.PRODUCT, { id: orderProduct.productId! })}
            />
          }
        />
      )}

      {playerData && playerData.id && (
        <EntityField
          label={t('playersProducts.view.client')}
          value={
            <EntityListItem
              icon={User}
              iconSize={14}
              primaryText={getPlayerDisplayText() || playerData.id}
              onClick={() => push(EntityType.PLAYER, { id: playerData.id })}
            />
          }
        />
      )}

      {orderProduct.order && orderProduct.orderId && (
        <EntityField
          label={t('playersProducts.view.order')}
          value={
            <EntityListItem
              primaryText={`${t('playersProducts.view.orderId')}: ${orderProduct.order.id}`}
              secondaryText={
                orderProduct.order.createdAt ? (
                  <>
                    {t('playersProducts.view.orderCreated')}:{' '}
                    <FormattedDateTime value={orderProduct.order.createdAt} />
                  </>
                ) : undefined
              }
              onClick={() => push(EntityType.ORDER, { id: orderProduct.orderId! })}
            />
          }
        />
      )}

      {orderProduct.playerProductOrder && orderProduct.playerProductOrderId && (
        <EntityField
          label={t('playersProducts.view.playerProductOrder')}
          value={
            <EntityListItem
              primaryText={`${t('playersProducts.view.playerProductOrderId')}: ${orderProduct.playerProductOrder.id}`}
              secondaryText={
                orderProduct.playerProductOrder.createdAt ? (
                  <>
                    {t('playersProducts.view.playerProductOrderCreated')}:{' '}
                    <FormattedDateTime value={orderProduct.playerProductOrder.createdAt} />
                  </>
                ) : undefined
              }
              onClick={() =>
                push(EntityType.PRODUCT_ORDER, { id: orderProduct.playerProductOrderId! })
              }
            />
          }
        />
      )}

      {comboData && (
        <EntitySection title={t('playersProducts.view.playerCombo')}>
          <div className="space-y-2">
            <OrderComboListItem orderCombo={comboData} />
          </div>
        </EntitySection>
      )}

      <EntityMetadata
        items={[
          { label: `${t('playersProducts.view.playerProductId')}:`, value: orderProduct.id },
          ...(orderProduct.preparedAt
            ? [
                {
                  label: `${t('playersProducts.view.preparedAt')}:`,
                  value: <FormattedDateTime value={orderProduct.preparedAt} />,
                },
              ]
            : []),
          ...(orderProduct.deliveredAt
            ? [
                {
                  label: `${t('playersProducts.view.deliveredAt')}:`,
                  value: <FormattedDateTime value={orderProduct.deliveredAt} />,
                },
              ]
            : []),
          ...(orderProduct.createdAt
            ? [
                {
                  label: `${t('playersProducts.view.productCreated')}:`,
                  value: <FormattedDateTime value={orderProduct.createdAt} />,
                },
              ]
            : []),
        ]}
      />
    </div>
  );
};
