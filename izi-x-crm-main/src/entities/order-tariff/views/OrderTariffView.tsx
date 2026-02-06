import React from 'react';
import type { FC } from 'react';
import { EntityField, EntityListItem, EntityMetadata, EntitySection } from '@/src/components';
import { Clock, User } from 'lucide-react';
import { useIntl } from 'react-intl';
import type { MessageKey } from '@/src/generated/messages';
import type { PlayerTariffFieldsFragment } from '@graphql/generated/graphql';
import { PlayerTariffStatus } from '@graphql/generated/graphql';
import {
  PlayerTariffPlayerFieldsFragmentDoc,
  PlayerTariffTariffFieldsFragmentDoc,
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
import { FormattedDuration } from '@/src/components';

interface OrderTariffViewProps {
  orderTariff: PlayerTariffFieldsFragment;
}

export const OrderTariffView: FC<OrderTariffViewProps> = ({ orderTariff }) => {
  const intl = useIntl();
  const { formatMinor, formatMajor } = useCurrencyConverters();
  const formatAmount = (value: Parameters<typeof formatMinor>[0] | number): string =>
    typeof value === 'number' ? formatMajor(value) : formatMinor(value);
  const { push } = useNavStack();
  const t = (id: MessageKey) => intl.formatMessage({ id });

  const price = orderTariff.price;

  const playerData = orderTariff.player
    ? getFragmentData(PlayerTariffPlayerFieldsFragmentDoc, orderTariff.player)
    : null;
  const tariffData = orderTariff.tariff
    ? getFragmentData(PlayerTariffTariffFieldsFragmentDoc, orderTariff.tariff)
    : null;
  const playerComboData = orderTariff.playerCombo
    ? getFragmentData(PlayerComboListItemFragmentDoc, orderTariff.playerCombo)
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
          label={t('playersTariffs.view.price')}
          value={<span className="text-sm font-semibold">{formatAmount(price)}</span>}
        />
        <EntityField
          label={t('playersTariffs.view.status')}
          value={<FormattedEnum enum={PlayerTariffStatus} value={orderTariff.status} />}
        />
      </div>

      {tariffData && orderTariff.tariffId && (
        <EntityField
          label={t('playersTariffs.view.tariff')}
          value={
            <EntityListItem
              icon={Clock}
              iconSize={14}
              primaryText={tariffData.name || orderTariff.name}
              onClick={() => push(EntityType.CLUB_TARIFF, { id: orderTariff.tariffId! })}
            />
          }
        />
      )}

      {playerData && playerData.id && (
        <EntityField
          label={t('playersTariffs.view.client')}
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

      {orderTariff.order && orderTariff.orderId && (
        <EntityField
          label={t('playersTariffs.view.order')}
          value={
            <EntityListItem
              primaryText={`${t('playersTariffs.view.orderId')}: ${orderTariff.order.id}`}
              secondaryText={
                orderTariff.order.createdAt ? (
                  <>
                    {t('playersTariffs.view.orderCreated')}:{' '}
                    <FormattedDateTime value={orderTariff.order.createdAt} />
                  </>
                ) : undefined
              }
              onClick={() => push(EntityType.ORDER, { id: orderTariff.orderId! })}
            />
          }
        />
      )}

      {playerComboData && (
        <EntitySection title={t('playersTariffs.view.playerCombo')}>
          <div className="space-y-2">
            <OrderComboListItem orderCombo={playerComboData} />
          </div>
        </EntitySection>
      )}

      {orderTariff.zone && orderTariff.zoneId && (
        <EntityField
          label={t('playersTariffs.view.zone')}
          value={
            <EntityListItem
              primaryText={orderTariff.zone.name}
              onClick={() => push(EntityType.ZONE, { id: orderTariff.zoneId! })}
            />
          }
        />
      )}

      {orderTariff.purchaseMultiplier && orderTariff.purchaseMultiplier > 1 && (
        <EntityField
          label={t('playersTariffs.view.purchaseMultiplier')}
          value={<span className="text-sm">{orderTariff.purchaseMultiplier}x</span>}
        />
      )}

      {orderTariff.startSchedule && (
        <EntityField
          label={t('playersTariffs.view.startSchedule')}
          value={<span className="text-sm">{orderTariff.startSchedule.name}</span>}
        />
      )}

      {orderTariff.extraFinishSchedule && (
        <EntityField
          label={t('playersTariffs.view.extraFinishSchedule')}
          value={<span className="text-sm">{orderTariff.extraFinishSchedule.name}</span>}
        />
      )}

      {orderTariff.activatedAt && (
        <EntityField
          label={t('playersTariffs.view.activatedAt')}
          value={
            <span className="text-sm">
              <FormattedDateTime value={orderTariff.activatedAt} />
            </span>
          }
        />
      )}

      {orderTariff.expiresAt && (
        <EntityField
          label={t('playersTariffs.view.expiresAt')}
          value={
            <span className="text-sm">
              <FormattedDateTime value={orderTariff.expiresAt} />
            </span>
          }
        />
      )}

      {orderTariff.usageSecondsLimit !== null && orderTariff.usageSecondsLimit !== undefined && (
        <EntityField
          label={t('playersTariffs.view.usageSecondsLimit')}
          value={
            <span className="text-sm">
              <FormattedDuration value={orderTariff.usageSecondsLimit} />
            </span>
          }
        />
      )}

      {orderTariff.usageCountLimit !== null && orderTariff.usageCountLimit !== undefined && (
        <EntityField
          label={t('playersTariffs.view.usageCountLimit')}
          value={
            <span className="text-sm">
              {intl.formatNumber(orderTariff.usageCountLimit)} {t('playersTariffs.view.uses')}
            </span>
          }
        />
      )}

      {orderTariff.sessionId && (
        <EntityField
          label={t('playersTariffs.view.sessionId')}
          value={
            <span className="text-sm">
              {t('playersTariffs.view.sessionNumberPrefix')}
              {orderTariff.sessionId.slice(-8)}
            </span>
          }
        />
      )}

      <EntityMetadata
        items={[
          { label: `${t('playersTariffs.view.playerTariffId')}:`, value: orderTariff.id },
          ...(orderTariff.createdAt
            ? [
                {
                  label: `${t('playersTariffs.view.tariffCreated')}:`,
                  value: <FormattedDateTime value={orderTariff.createdAt} />,
                },
              ]
            : []),
        ]}
      />
    </div>
  );
};
