import React from 'react';
import type { FC } from 'react';
import { EntityField, EntityListItem, EntityMetadata, EntitySection } from '@/src/components';
import { Package, User } from 'lucide-react';
import { useIntl } from 'react-intl';
import type { MessageKey } from '@/src/generated/messages';
import type { PlayerComboFieldsFragment } from '@graphql/generated/graphql';
import { OrderStatus } from '@graphql/generated/graphql';
import {
  PlayerComboPlayerFieldsFragmentDoc,
  PlayerComboComboFieldsFragmentDoc,
  PlayerTariffListItemFragmentDoc,
  PlayerProductListItemFragmentDoc,
} from '@graphql/generated/graphql';
import { useFragment as getFragmentData } from '@graphql/generated/fragment-masking';
import { useCurrencyConverters } from '@/src/pages/crm/hooks';
import { useNavStack } from '@/src/core';
import { EntityType } from '@/src/entities/types';
import {
  FormattedDateTime,
  FormattedEnum,
  FormattedPhone,
  FormattedPlayerName,
} from '@/src/components';

interface OrderComboViewProps {
  orderCombo: PlayerComboFieldsFragment;
}

export const OrderComboView: FC<OrderComboViewProps> = ({ orderCombo }) => {
  const intl = useIntl();
  const { formatMinor, formatMajor } = useCurrencyConverters();
  const formatAmount = (value: Parameters<typeof formatMinor>[0] | number): string =>
    typeof value === 'number' ? formatMajor(value) : formatMinor(value);
  const { push } = useNavStack();
  const t = (id: MessageKey) => intl.formatMessage({ id });

  const price = orderCombo.price;

  const playerData = orderCombo.player
    ? getFragmentData(PlayerComboPlayerFieldsFragmentDoc, orderCombo.player)
    : null;
  const comboData = orderCombo.combo
    ? getFragmentData(PlayerComboComboFieldsFragmentDoc, orderCombo.combo)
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
          label={t('playersCombos.view.price')}
          value={<span className="text-sm font-semibold">{formatAmount(price)}</span>}
        />
        <EntityField
          label={t('playersCombos.view.status')}
          value={<FormattedEnum enum={OrderStatus} value={orderCombo.status} />}
        />
      </div>

      {comboData && orderCombo.comboId && (
        <EntityField
          label={t('playersCombos.view.combo')}
          value={
            <EntityListItem
              icon={Package}
              iconSize={14}
              primaryText={comboData.name}
              onClick={() => push(EntityType.COMBO, { id: orderCombo.comboId! })}
            />
          }
        />
      )}

      {playerData && playerData.id && (
        <EntityField
          label={t('playersCombos.view.client')}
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

      {orderCombo.order && orderCombo.orderId && (
        <EntityField
          label={t('playersCombos.view.order')}
          value={
            <EntityListItem
              primaryText={`${t('playersCombos.view.orderId')}: ${orderCombo.order.id}`}
              secondaryText={
                orderCombo.order.createdAt ? (
                  <>
                    {t('playersCombos.view.orderCreated')}:{' '}
                    <FormattedDateTime value={orderCombo.order.createdAt} />
                  </>
                ) : undefined
              }
              onClick={() => push(EntityType.ORDER, { id: orderCombo.orderId! })}
            />
          }
        />
      )}

      {orderCombo.playerTariffs && orderCombo.playerTariffs.length > 0 && (
        <EntitySection title={t('playersCombos.view.playerTariffs')}>
          <div className="space-y-2">
            {orderCombo.playerTariffs.map((tariff) => {
              const tariffData = getFragmentData(PlayerTariffListItemFragmentDoc, tariff);

              return (
                <EntityListItem
                  key={tariffData.id}
                  primaryText={
                    <div className="space-y-1">
                      <div>
                        {tariffData.tariff?.name ||
                          intl.formatMessage({ id: 'common.notAvailable' })}
                      </div>
                      {tariffData.zone && (
                        <div className="text-xs text-muted-foreground">
                          {t('playersCombos.view.zone')}: {tariffData.zone.name}
                        </div>
                      )}
                      {tariffData.purchaseMultiplier && tariffData.purchaseMultiplier > 1 && (
                        <div className="text-xs text-muted-foreground">
                          {t('playersCombos.view.purchaseMultiplier')}:{' '}
                          {tariffData.purchaseMultiplier}x
                        </div>
                      )}
                    </div>
                  }
                  secondaryText={
                    tariffData.createdAt ? (
                      <>
                        {t('playersCombos.view.created')}:{' '}
                        <FormattedDateTime value={tariffData.createdAt} />
                      </>
                    ) : undefined
                  }
                  rightContent={
                    <div className="flex items-center gap-2">
                      <div className="text-xs text-muted-foreground">
                        {t('playersCombos.view.inCombo')}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {formatAmount(tariffData.price)}
                      </div>
                    </div>
                  }
                  onClick={() => push(EntityType.PLAYER_TARIFF, { id: tariffData.id })}
                />
              );
            })}
          </div>
        </EntitySection>
      )}

      {orderCombo.playerProducts && orderCombo.playerProducts.length > 0 && (
        <EntitySection title={t('playersCombos.view.playerProducts')}>
          <div className="space-y-2">
            {orderCombo.playerProducts.map((product) => {
              const productData = getFragmentData(PlayerProductListItemFragmentDoc, product);

              return (
                <EntityListItem
                  key={productData.id}
                  primaryText={
                    productData.product?.name || intl.formatMessage({ id: 'common.notAvailable' })
                  }
                  secondaryText={
                    productData.createdAt ? (
                      <>
                        {t('playersCombos.view.created')}:{' '}
                        <FormattedDateTime value={productData.createdAt} />
                      </>
                    ) : undefined
                  }
                  rightContent={
                    <div className="flex items-center gap-2">
                      <div className="text-xs text-muted-foreground">
                        {t('playersCombos.view.inCombo')}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {formatAmount(productData.price)}
                      </div>
                    </div>
                  }
                  onClick={() => push(EntityType.PLAYER_PRODUCT, { id: productData.id })}
                />
              );
            })}
          </div>
        </EntitySection>
      )}

      <EntityMetadata
        items={[
          { label: `${t('playersCombos.view.playerComboId')}:`, value: orderCombo.id },
          ...(orderCombo.createdAt
            ? [
                {
                  label: `${t('playersCombos.view.comboCreated')}:`,
                  value: <FormattedDateTime value={orderCombo.createdAt} />,
                },
              ]
            : []),
        ]}
      />
    </div>
  );
};
