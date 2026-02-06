import React from 'react';
import type { FC } from 'react';
import {
  EntityField,
  EntityListItem,
  EntityMetadata,
  EntitySummary,
  EntitySection,
} from '@/src/components';
import type { OrderFieldsFragment } from '@graphql/generated/graphql';
import { OrderPaymentStatus, OrderStatus } from '@graphql/generated/graphql';
import {
  OrderPlayerFieldsFragmentDoc,
  TransactionFieldsFragmentDoc,
  PlayerTariffListItemFragmentDoc,
  PlayerProductListItemFragmentDoc,
  PlayerComboListItemFragmentDoc,
} from '@graphql/generated/graphql';
import { useFragment as getFragmentData } from '@graphql/generated/fragment-masking';
import { TransactionListItem } from '@/src/entities/transaction/views/TransactionListItem';
import { OrderTariffListItem } from '@/src/entities/order-tariff/views/OrderTariffListItem';
import { OrderProductListItem } from '@/src/entities/order-product/views/OrderProductListItem';
import { OrderComboListItem } from '@/src/entities/order-combo/views/OrderComboListItem';
import { User } from 'lucide-react';
import { useIntl } from 'react-intl';
import type { MessageKey } from '@/src/generated/messages';
import { useNavStack } from '@/src/core';
import { EntityType } from '@/src/entities/types';
import {
  FormattedDateTime,
  FormattedEnum,
  FormattedPhone,
  FormattedPlayerName,
} from '@/src/components';

interface OrderViewProps {
  order: OrderFieldsFragment;
}

export const OrderView: FC<OrderViewProps> = ({ order }) => {
  const intl = useIntl();
  const { push } = useNavStack();
  const t = (id: MessageKey) => intl.formatMessage({ id });

  const remainingMinor = Number(order.totalAmount.minor) - Number(order.paidAmount.minor);
  const remainingAmount = remainingMinor > 0 ? { minor: remainingMinor } : undefined;

  const playerData = order.player
    ? getFragmentData(OrderPlayerFieldsFragmentDoc, order.player)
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
          label={t('orders.view.status')}
          value={<FormattedEnum enum={OrderStatus} value={order.status} />}
        />
        <EntityField
          label={t('orders.view.paymentStatus')}
          value={<FormattedEnum enum={OrderPaymentStatus} value={order.paymentStatus} />}
        />
      </div>

      {playerData && playerData.id && (
        <EntityField
          label={t('orders.view.client')}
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

      {order.playerCombos && order.playerCombos.length > 0 && (
        <EntitySection title={t('orders.view.playerCombos')}>
          <div className="space-y-2">
            {order.playerCombos.map((combo) => {
              const comboData = getFragmentData(PlayerComboListItemFragmentDoc, combo);

              return <OrderComboListItem key={comboData.id} orderCombo={comboData} />;
            })}
          </div>
        </EntitySection>
      )}

      {order.playerProducts &&
        order.playerProducts.filter((pp) => {
          const productData = getFragmentData(PlayerProductListItemFragmentDoc, pp);

          return !productData.playerComboId;
        }).length > 0 && (
          <EntitySection title={t('orders.view.playerProducts')}>
            <div className="space-y-2">
              {order.playerProducts
                .filter((pp) => {
                  const productData = getFragmentData(PlayerProductListItemFragmentDoc, pp);

                  return !productData.playerComboId;
                })
                .map((product) => {
                  const productData = getFragmentData(PlayerProductListItemFragmentDoc, product);

                  return <OrderProductListItem key={productData.id} orderProduct={productData} />;
                })}
            </div>
          </EntitySection>
        )}

      {order.playerTariffs &&
        order.playerTariffs.filter((pt) => {
          const tariffData = getFragmentData(PlayerTariffListItemFragmentDoc, pt);

          return !tariffData.playerComboId;
        }).length > 0 && (
          <EntitySection title={t('orders.view.playerTariffs')}>
            <div className="space-y-2">
              {order.playerTariffs
                .filter((pt) => {
                  const tariffData = getFragmentData(PlayerTariffListItemFragmentDoc, pt);

                  return !tariffData.playerComboId;
                })
                .map((tariff) => {
                  const tariffData = getFragmentData(PlayerTariffListItemFragmentDoc, tariff);

                  return <OrderTariffListItem key={tariffData.id} orderTariff={tariffData} />;
                })}
            </div>
          </EntitySection>
        )}

      {order.transactions && order.transactions.length > 0 && (
        <EntitySection title={t('orders.view.transactions')}>
          <div className="space-y-2">
            {order.transactions.map((transaction) => {
              const transactionData = getFragmentData(TransactionFieldsFragmentDoc, transaction);

              return <TransactionListItem key={transactionData.id} transaction={transactionData} />;
            })}
          </div>
        </EntitySection>
      )}

      <EntitySummary
        total={order.totalAmount}
        paid={order.paidAmount}
        remaining={remainingAmount}
      />

      <EntityMetadata
        items={[
          { label: `${t('orders.view.orderId')}:`, value: order.id },
          ...(order.createdAt
            ? [
                {
                  label: `${t('orders.view.created')}:`,
                  value: <FormattedDateTime value={order.createdAt} />,
                },
              ]
            : []),
          ...(order.updatedAt
            ? [
                {
                  label: `${t('orders.view.updated')}:`,
                  value: <FormattedDateTime value={order.updatedAt} />,
                },
              ]
            : []),
        ]}
      />
    </div>
  );
};
