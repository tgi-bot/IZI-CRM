import React, { useMemo, useState } from 'react';
import type { FC, MouseEvent } from 'react';
import { useNavStack } from '@/src/core';
import { EntityType } from '../../types';
import { Separator, EntityList, Button, EntityListItem } from '@/src/components';
import { EntityMetadata } from '@/src/components';
import { CheckCircle2, RotateCcw, PackageCheck, Play, ChefHat, User } from 'lucide-react';
import type { PlayerProductOrderFieldsFragment } from '@graphql/generated/graphql';
import {
  BarOrderPlayerFieldsFragmentDoc,
  BarOrderPlayerProductFieldsFragmentDoc,
  BarOrderProductFieldsFragmentDoc,
  PlayerProductOrderStatus,
} from '@graphql/generated/graphql';
import { useFragment as getFragmentData } from '@graphql/generated/fragment-masking';
import { useCurrencyConverters } from '@/src/pages/crm/hooks';
import { OrderInfoSection } from '../bar-orders/views/OrderInfoSection';
import { useOrderTimer } from '../bar-orders/hooks/useOrderTimer';
import { useBarOrderDeliver } from '../bar-orders/hooks/useBarOrderDeliver';
import { useBarOrderRevert } from '../bar-orders/hooks/useBarOrderRevert';
import { useBarOrderMarkPrepared } from '../bar-orders/hooks/useBarOrderMarkPrepared';
import { useBarOrderRevertPrepared } from '../bar-orders/hooks/useBarOrderRevertPrepared';
import { useBarOrderTakeToWork } from '../bar-orders/hooks/useBarOrderTakeToWork';
import { useBarOrderReturnToPending } from '../bar-orders/hooks/useBarOrderReturnToPending';
import { BarOrderProcessingAction } from '../bar-orders/types';
import { useIntl } from 'react-intl';
import type { MessageKey } from '@/src/generated/messages';
import { useUrlEntity } from '@/src/core';
import { useSnackbar } from '@/src/components';
import { FormattedDateTime, FormattedPhone, FormattedPlayerName } from '@/src/components';

interface ProductOrderViewProps {
  order: PlayerProductOrderFieldsFragment;
}

export const ProductOrderView: FC<ProductOrderViewProps> = ({ order }) => {
  const snackbar = useSnackbar();
  const intl = useIntl();
  const t = (id: MessageKey) => intl.formatMessage({ id });
  const { push } = useNavStack();
  const { openEntity } = useUrlEntity({ entityType: EntityType.PLAYER });
  const { formatMinor, formatMajor } = useCurrencyConverters();
  const formatAmount = (value: Parameters<typeof formatMinor>[0] | number): string =>
    typeof value === 'number' ? formatMajor(value) : formatMinor(value);

  const elapsedTime = useOrderTimer(order);
  const deliverHook = useBarOrderDeliver({ clubId: order.clubId });
  const revertHook = useBarOrderRevert({ clubId: order.clubId });
  const markPreparedHook = useBarOrderMarkPrepared({ clubId: order.clubId });
  const revertPreparedHook = useBarOrderRevertPrepared({ clubId: order.clubId });
  const takeToWorkHook = useBarOrderTakeToWork({ clubId: order.clubId });
  const returnToPendingHook = useBarOrderReturnToPending({ clubId: order.clubId });

  const [processingProductId, setProcessingProductId] = useState<string | null>(null);
  const [processingAction, setProcessingAction] = useState<BarOrderProcessingAction | null>(null);
  const [isDeliveringAll, setIsDeliveringAll] = useState(false);
  const [isRevertingAll, setIsRevertingAll] = useState(false);

  const isAnyActionLoading =
    processingProductId !== null ||
    isDeliveringAll ||
    isRevertingAll ||
    takeToWorkHook.loading ||
    returnToPendingHook.loading;

  const player = order.player
    ? getFragmentData(BarOrderPlayerFieldsFragmentDoc, order.player)
    : null;

  // Stabilize order of products to prevent "jumping" after mutations
  const playerProducts = useMemo(() => {
    const products = (order.playerProducts || []).map((pp) => {
      const productData = getFragmentData(BarOrderPlayerProductFieldsFragmentDoc, pp);
      const product = productData.product
        ? getFragmentData(BarOrderProductFieldsFragmentDoc, productData.product)
        : null;

      return {
        ...productData,
        product,
      };
    });

    // Sort by id to maintain stable order
    return products.sort((a, b) => a.id.localeCompare(b.id));
  }, [order.playerProducts]);

  const hasUndeliveredProducts = playerProducts.some(
    (pp) => pp.deliveredAt === null || pp.deliveredAt === undefined
  );

  const hasAnyDeliveredProducts = playerProducts.some(
    (pp) => pp.deliveredAt !== null && pp.deliveredAt !== undefined
  );

  const hasAnyPreparedProducts = playerProducts.some(
    (pp) => pp.preparedAt !== null && pp.preparedAt !== undefined
  );

  const canReturnToPending =
    order.status !== PlayerProductOrderStatus.Pending &&
    !hasAnyDeliveredProducts &&
    playerProducts.every(
      (pp) =>
        pp.preparedAt === null ||
        pp.preparedAt === undefined ||
        pp.deliveredAt === null ||
        pp.deliveredAt === undefined
    );

  const handleProductClick = (playerProductId: string) => {
    const product = playerProducts.find((pp) => pp.id === playerProductId);

    if (product?.productId) {
      push(EntityType.PRODUCT, { id: product.productId });
    }
  };

  const handleDeliverProduct = async (playerProductId: string, e: MouseEvent) => {
    e.stopPropagation();
    setProcessingProductId(playerProductId);
    setProcessingAction(BarOrderProcessingAction.Deliver);
    try {
      const product = playerProducts.find((pp) => pp.id === playerProductId);
      const productName = product?.product?.name || t('barOrders.product.unknown');

      await deliverHook.submit(playerProductId, { productName });
    } finally {
      setProcessingProductId(null);
      setProcessingAction(null);
    }
  };

  const handleRevertProduct = async (playerProductId: string, e: MouseEvent) => {
    e.stopPropagation();
    setProcessingProductId(playerProductId);
    setProcessingAction(BarOrderProcessingAction.Revert);
    try {
      const product = playerProducts.find((pp) => pp.id === playerProductId);
      const productName = product?.product?.name || t('barOrders.product.unknown');

      await revertHook.submit(playerProductId, { productName });
    } finally {
      setProcessingProductId(null);
      setProcessingAction(null);
    }
  };

  const handleMarkPrepared = async (playerProductId: string, e: MouseEvent) => {
    e.stopPropagation();
    setProcessingProductId(playerProductId);
    setProcessingAction(BarOrderProcessingAction.MarkPrepared);
    try {
      const product = playerProducts.find((pp) => pp.id === playerProductId);
      const productName = product?.product?.name || t('barOrders.product.unknown');

      await markPreparedHook.submit(playerProductId, { productName });
    } finally {
      setProcessingProductId(null);
      setProcessingAction(null);
    }
  };

  const handleRevertPrepared = async (playerProductId: string, e: MouseEvent) => {
    e.stopPropagation();
    setProcessingProductId(playerProductId);
    setProcessingAction(BarOrderProcessingAction.RevertPrepared);
    try {
      const product = playerProducts.find((pp) => pp.id === playerProductId);
      const productName = product?.product?.name || t('barOrders.product.unknown');

      await revertPreparedHook.submit(playerProductId, { productName });
    } finally {
      setProcessingProductId(null);
      setProcessingAction(null);
    }
  };

  const handleTakeToWork = async (e: MouseEvent) => {
    e.stopPropagation();
    await takeToWorkHook.submit(order.id);
  };

  const handleReturnToPending = async (e: MouseEvent) => {
    e.stopPropagation();
    await returnToPendingHook.submit(order.id);
  };

  const handleDeliverAll = async (e: MouseEvent) => {
    e.stopPropagation();

    const undeliveredProducts = playerProducts.filter(
      (pp) =>
        pp.preparedAt !== null &&
        pp.preparedAt !== undefined &&
        (pp.deliveredAt === null || pp.deliveredAt === undefined)
    );

    setIsDeliveringAll(true);
    try {
      await Promise.all(
        undeliveredProducts.map((product) => deliverHook.submit(product.id, { skipSnackbar: true }))
      );

      // Show single snackbar with count for bulk action
      snackbar.success(
        intl.formatMessage(
          { id: 'barOrders.success.deliverAll' },
          { count: undeliveredProducts.length }
        )
      );
    } finally {
      setIsDeliveringAll(false);
    }
  };

  const handleRevertAll = async (e: MouseEvent) => {
    e.stopPropagation();

    const deliveredProducts = playerProducts.filter(
      (pp) => pp.deliveredAt !== null && pp.deliveredAt !== undefined
    );

    setIsRevertingAll(true);
    try {
      await Promise.all(
        deliveredProducts.map((product) => revertHook.submit(product.id, { skipSnackbar: true }))
      );

      // Show single snackbar with count for bulk action
      snackbar.success(
        intl.formatMessage(
          { id: 'barOrders.success.revertAll' },
          { count: deliveredProducts.length }
        )
      );
    } finally {
      setIsRevertingAll(false);
    }
  };

  return (
    <div className="space-y-6">
      <OrderInfoSection order={order} elapsedTime={elapsedTime} />

      <Separator />

      {player && (
        <EntityListItem
          title={t('barOrders.order.client')}
          icon={User}
          primaryText={
            <FormattedPlayerName name={player.name} surname={player.surname} fallback={player.id} />
          }
          secondaryText={
            <FormattedPhone value={player.phone} fallback={player.email || undefined} />
          }
          onClick={() => openEntity({ playerId: player.id, clubId: order.clubId })}
        />
      )}

      <Separator />

      {order.status === PlayerProductOrderStatus.Pending && (
        <div className="flex gap-2">
          <Button
            variant="brand"
            size="sm"
            onClick={handleTakeToWork}
            loading={takeToWorkHook.loading}
            disabled={isAnyActionLoading}
          >
            <Play className="w-3 h-3 mr-1.5" />
            {t('barOrders.actions.takeToWork')}
          </Button>
        </div>
      )}

      {order.status === PlayerProductOrderStatus.Preparing && canReturnToPending && (
        <div className="flex gap-2">
          <Button
            variant="brand"
            size="sm"
            onClick={handleReturnToPending}
            loading={returnToPendingHook.loading}
            disabled={hasAnyPreparedProducts || isAnyActionLoading}
            title={
              hasAnyPreparedProducts ? t('barOrders.actions.returnToPendingDisabled') : undefined
            }
          >
            <RotateCcw className="w-3 h-3 mr-1.5" />
            {t('barOrders.actions.returnToPending')}
          </Button>
        </div>
      )}

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-medium">{t('barOrders.order.purchasedProducts')}</h3>
          <div className="flex gap-2">
            {order.status === PlayerProductOrderStatus.Prepared && hasUndeliveredProducts && (
              <Button
                variant="brand"
                size="sm"
                onClick={handleDeliverAll}
                className="h-8 px-3 text-xs"
                loading={isDeliveringAll}
                disabled={isAnyActionLoading && !isDeliveringAll}
              >
                <PackageCheck className="w-3 h-3 mr-1.5" />
                {t('barOrders.actions.deliverAll')}
              </Button>
            )}
            {hasAnyDeliveredProducts && (
              <Button
                variant="outline"
                size="sm"
                onClick={handleRevertAll}
                className="h-8 px-3 text-xs"
                loading={isRevertingAll}
                disabled={isAnyActionLoading && !isRevertingAll}
              >
                <RotateCcw className="w-3 h-3 mr-1.5" />
                {t('barOrders.actions.revertAll')}
              </Button>
            )}
          </div>
        </div>
        <EntityList
          title=""
          showCount={false}
          items={playerProducts.map((product) => {
            const isDelivered = product.deliveredAt !== null && product.deliveredAt !== undefined;
            const isPrepared = product.preparedAt !== null && product.preparedAt !== undefined;

            return {
              id: product.id,
              primaryText:
                product.product?.name ||
                `${t('common.entityTitles.product')} #${product.id.slice(-6)}`,
              secondaryText: (
                <div className="flex items-center gap-3 flex-wrap">
                  {isDelivered && product.deliveredAt && (
                    <span className="flex items-center gap-1 text-xs text-muted-foreground">
                      <CheckCircle2 className="w-3 h-3" />
                      {t('formatters.playerProductOrderStatus.delivered')}:{' '}
                      <FormattedDateTime value={product.deliveredAt} />
                    </span>
                  )}
                  {isPrepared && product.preparedAt && !isDelivered && (
                    <span className="flex items-center gap-1 text-xs text-muted-foreground">
                      <ChefHat className="w-3 h-3" />
                      {t('formatters.playerProductOrderStatus.prepared')}:{' '}
                      <FormattedDateTime value={product.preparedAt} />
                    </span>
                  )}
                </div>
              ),
              rightContent: (
                <div className="text-right flex items-center gap-3">
                  {product.product?.price !== undefined && (
                    <div className="font-semibold">{formatAmount(product.product.price)}</div>
                  )}
                  <div className="mt-1">
                    {isDelivered ? (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={(e) => handleRevertProduct(product.id, e)}
                        className="h-7 px-2 text-xs"
                        title={t('barOrders.actions.revert')}
                        loading={
                          processingProductId === product.id &&
                          processingAction === BarOrderProcessingAction.Revert
                        }
                        disabled={
                          isAnyActionLoading &&
                          (processingProductId !== product.id ||
                            processingAction !== BarOrderProcessingAction.Revert)
                        }
                      >
                        <RotateCcw className="w-3 h-3 mr-1" />
                        {t('barOrders.actions.revert')}
                      </Button>
                    ) : isPrepared ? (
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={(e) => handleRevertPrepared(product.id, e)}
                          className="h-7 px-2 text-xs"
                          title={t('barOrders.actions.revertPrepared')}
                          loading={
                            processingProductId === product.id &&
                            processingAction === BarOrderProcessingAction.RevertPrepared
                          }
                          disabled={
                            isAnyActionLoading &&
                            (processingProductId !== product.id ||
                              processingAction !== BarOrderProcessingAction.RevertPrepared)
                          }
                        >
                          <RotateCcw className="w-3 h-3" />
                        </Button>
                        <Button
                          variant="brand"
                          size="sm"
                          onClick={(e) => handleDeliverProduct(product.id, e)}
                          className="h-7 px-3 text-xs"
                          loading={
                            processingProductId === product.id &&
                            processingAction === BarOrderProcessingAction.Deliver
                          }
                          disabled={
                            isAnyActionLoading &&
                            (processingProductId !== product.id ||
                              processingAction !== BarOrderProcessingAction.Deliver)
                          }
                        >
                          {t('barOrders.actions.deliver')}
                        </Button>
                      </div>
                    ) : order.status === PlayerProductOrderStatus.Preparing ? (
                      <Button
                        variant="brand"
                        size="sm"
                        onClick={(e) => handleMarkPrepared(product.id, e)}
                        className="h-7 px-3 text-xs"
                        loading={
                          processingProductId === product.id &&
                          processingAction === BarOrderProcessingAction.MarkPrepared
                        }
                        disabled={
                          isAnyActionLoading &&
                          (processingProductId !== product.id ||
                            processingAction !== BarOrderProcessingAction.MarkPrepared)
                        }
                      >
                        {t('barOrders.actions.markPrepared')}
                      </Button>
                    ) : null}
                  </div>
                </div>
              ),
              onClick: () => handleProductClick(product.id),
            };
          })}
          emptyMessage={t('barOrders.product.empty')}
        />
      </div>

      <Separator />

      <EntityMetadata
        items={[
          { label: t('barOrders.order.id'), value: order.id },
          ...(order.updatedAt && order.updatedAt !== order.createdAt
            ? [
                {
                  label: t('barOrders.order.lastUpdate'),
                  value: <FormattedDateTime value={order.updatedAt} />,
                },
              ]
            : []),
        ]}
      />
    </div>
  );
};
