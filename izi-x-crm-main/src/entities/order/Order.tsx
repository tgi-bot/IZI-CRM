import React, { useCallback, useState } from 'react';
import type { FC } from 'react';
import { useApolloClient } from '@apollo/client/react';
import { useCurrentEntity, useNavStack } from '@/src/core';
import { EntityType } from '../types';
import type { OrderFieldsFragment } from '@graphql/generated/graphql';
import { useSnackbar } from '@/src/components';
import { OrderView } from './views/OrderView';
import { OrderPaymentContent } from './payment/components/OrderPaymentContent';
import { useOrderPayment } from './payment/hooks/useOrderPayment';
import { PaymentMethodKind } from '@/src/core';
import { GetClubPlayerForPaymentDocument } from '@graphql/generated/graphql';
import { useIntl } from 'react-intl';
import { useCurrentClubSafe } from '@/src/pages/crm/hooks';
import { useCurrentOrganization } from '@/src/pages/crm/hooks';
import { useRequireShiftOpen } from '@/src/modules/clubs/shifts/hooks/useRequireShiftOpen';
import { OrderPlayerFieldsFragmentDoc } from '@graphql/generated/graphql';
import { useFragment as getFragmentData } from '@graphql/generated/fragment-masking';
import { useCashbox } from '@/src/core';
import { simulateCashboxHandshake } from '@/src/modules/clubs/shifts/utils/cashboxSimulation';

export const Order: FC = () => {
  const snackbar = useSnackbar();
  const order = useCurrentEntity(EntityType.ORDER) as OrderFieldsFragment;
  const intl = useIntl();
  const { requireShiftOpen, ShiftOpenConfirmDialog } = useRequireShiftOpen();
  const apolloClient = useApolloClient();
  const { push } = useNavStack();
  const clubCtx = useCurrentClubSafe();
  const orgCtx = useCurrentOrganization();
  const { cashbox } = useCashbox();
  const [isLoading, setIsLoading] = useState(false);
  const [isCashboxProcessing, setIsCashboxProcessing] = useState(false);
  const totalMinor = Number(order.totalAmount?.minor ?? 0);
  const paidMinor = Number(order.paidAmount?.minor ?? 0);
  const isPaid = order.paymentStatus === 'PAID' || (paidMinor >= totalMinor && totalMinor > 0);
  const paymentState = useOrderPayment(isPaid ? null : order, 0);
  const handlePay = useCallback(
    async (_paymentMethod: PaymentMethodKind) => {
      if (
        !paymentState.isValid ||
        paymentState.exceedsMax ||
        isLoading ||
        isCashboxProcessing
      ) {
        return;
      }

      setIsCashboxProcessing(true);
      try {
        const ok = await requireShiftOpen();
        if (!ok) {
          return;
        }

        await simulateCashboxHandshake('payment');

        setIsLoading(true);
        const itemsWithQty = paymentState.items.map((item) => ({
          ...item,
          quantity: paymentState.quantities[item.id] ?? item.quantity,
        }));
        let result;

        try {
          result = await cashbox.pay({
            orderId: order.id,
            clubId: order.clubId,
            club: {
              name: clubCtx?.club.name ?? '',
              currency: clubCtx?.club.currency ?? null,
              organizationName: orgCtx.organization.name,
              address: clubCtx?.club.address ?? '',
            },
            player: order.player
              ? getFragmentData(OrderPlayerFieldsFragmentDoc, order.player)
              : null,
            cashierName: clubCtx?.cashboxConfig?.cashier?.value ?? null,
            countryCode: clubCtx?.cashboxConfig?.countryCode ?? null,
            items: itemsWithQty,
            bonusAmounts: paymentState.bonusAmounts,
            paymentMethod: PaymentMethodKind.Balance,
          });
        } catch {
          return;
        }

        const orderData = result.order;

        if (orderData.playerId && orderData.clubId) {
          const cacheId = apolloClient.cache.identify({
            __typename: 'ClubPlayer',
            playerId: orderData.playerId,
            clubId: orderData.clubId,
          });

          if (cacheId) {
            apolloClient.cache.evict({ id: cacheId });
            apolloClient.cache.gc();
          }

          apolloClient.cache.evict({
            fieldName: 'clubPlayer',
            args: {
              clubId: orderData.clubId,
              playerId: orderData.playerId,
            },
          });
        }

        await Promise.all([
          apolloClient.refetchQueries({ include: ['GetOrders'] }),
          apolloClient.query({
            query: GetClubPlayerForPaymentDocument,
            variables: {
              filters: {
                clubId: orderData.clubId,
                players: { playerIds: [orderData.playerId] },
              },
            },
            fetchPolicy: 'network-only',
          }),
        ]);
        snackbar.success(intl.formatMessage({ id: 'orderPayment.success' }));
        push(EntityType.ORDER, { id: order.id });
      } finally {
        setIsLoading(false);
        setIsCashboxProcessing(false);
      }
    },
    [
      order,
      paymentState,
      isLoading,
      isCashboxProcessing,
      requireShiftOpen,
      intl,
      apolloClient,
      push,
      cashbox,
      clubCtx?.club.currencyMultiplier,
      clubCtx?.cashboxConfig?.adapter,
      clubCtx?.club.name,
      clubCtx?.club.currency,
      clubCtx?.club.address,
      clubCtx?.cashboxConfig?.cashier?.value,
      clubCtx?.cashboxConfig?.countryCode,
      orgCtx.organization.name,
    ]
  );

  if (!isPaid) {
    return (
      <>
        <OrderPaymentContent
          order={order}
          items={paymentState.items}
          quantities={paymentState.quantities}
          bonusAmounts={paymentState.bonusAmounts}
          maxBonuses={paymentState.maxBonuses}
          maxTotalBonus={paymentState.maxTotalBonus}
          totalBonus={paymentState.totalBonus}
          totalCash={paymentState.totalCash}
          totalAmount={paymentState.totalAmount}
          isValid={paymentState.isValid}
          exceedsMax={paymentState.exceedsMax}
          isUnknownGuest={paymentState.isUnknownGuest}
          client={paymentState.client}
          clientGameBalance={paymentState.clientGameBalance}
          clientBonusBalance={paymentState.clientBonusBalance}
          hasSufficientBalance={paymentState.hasSufficientBalance}
          onItemBonusChange={paymentState.setItemBonus}
          onTotalBonusChange={paymentState.setTotalBonus}
          onPay={handlePay}
          loading={isLoading}
          isShiftOpening={isCashboxProcessing}
        />
        <ShiftOpenConfirmDialog />
      </>
    );
  }

  return <OrderView order={order} />;
};
