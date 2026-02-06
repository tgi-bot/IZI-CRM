import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { FC, MouseEvent } from 'react';
import { Input } from 'antd';
import type { TextAreaRef } from 'antd/es/input/TextArea';
import { cn } from '@/src/components';
import {
  User,
  Clock,
  MessageSquare,
  CheckCircle2,
  RotateCcw,
  PackageCheck,
  Play,
} from 'lucide-react';
import { Button, EntityList } from '@/src/components';
import type { PlayerProductOrderFieldsFragment } from '@graphql/generated/graphql';
import {
  BarOrderPlayerFieldsFragmentDoc,
  BarOrderPlayerProductFieldsFragmentDoc,
  BarOrderProductFieldsFragmentDoc,
  BarOrderUserFieldsFragmentDoc,
} from '@graphql/generated/graphql';
import { useFragment as getFragmentData } from '@graphql/generated/fragment-masking';
import { useIntl } from 'react-intl';
import type { MessageKey } from '@/src/generated/messages';
import { BarOrderColumnStatus } from '../types';
import { BarOrderProcessingAction } from '../../bar-orders/types';
import { PlayerProductOrderStatus } from '@graphql/generated/graphql';
import { useCurrencyConverters } from '@/src/pages/crm/hooks';
import { FormattedDateTime, FormattedPhone, FormattedPlayerName } from '@/src/components';

interface BarOrderCardProps {
  order: PlayerProductOrderFieldsFragment;
  onClick: () => void;
  onDeliverProduct: (productId: string) => void;
  onRevertProduct: (productId: string) => void;
  onMarkPrepared: (productId: string) => void;
  onRevertPrepared: (productId: string) => void;
  onDeliverAll: () => void;
  onRevertAll?: () => void;
  onStartOrder: () => void;
  onReturnToPending: () => void;
  onConfirmOrderIssued?: () => void;
  onUpdateProductComment?: (productId: string, comment: string | null) => Promise<void>;
  maxDeliveryTimeMinutes?: number;
  currentTime?: number;
  column: BarOrderColumnStatus;
  processingProductId?: string | null;
  processingAction?: BarOrderProcessingAction | null;
  isDeliveringAll?: boolean;
  isRevertingAll?: boolean;
  isAnyActionLoading?: boolean;
  takeToWorkLoading?: boolean;
  returnToPendingLoading?: boolean;
}

export const BarOrderCard: FC<BarOrderCardProps> = ({
  order,
  onClick,
  onDeliverProduct,
  onRevertProduct,
  onMarkPrepared,
  onRevertPrepared,
  onDeliverAll,
  onRevertAll,
  onStartOrder,
  onReturnToPending,
  onConfirmOrderIssued,
  onUpdateProductComment,
  maxDeliveryTimeMinutes,
  currentTime = Date.now(),
  column,
  processingProductId = null,
  processingAction = null,
  isDeliveringAll = false,
  isRevertingAll = false,
  isAnyActionLoading = false,
  takeToWorkLoading = false,
  returnToPendingLoading = false,
}) => {
  const intl = useIntl();
  const t = (id: MessageKey) => intl.formatMessage({ id });
  const { formatMinor, formatMajor } = useCurrencyConverters();
  const formatAmount = (value: Parameters<typeof formatMinor>[0] | number): string =>
    typeof value === 'number' ? formatMajor(value) : formatMinor(value);

  const player = order.player
    ? getFragmentData(BarOrderPlayerFieldsFragmentDoc, order.player)
    : null;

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

    return products.sort((a, b) => a.id.localeCompare(b.id));
  }, [order.playerProducts]);

  const getTimerDisplay = () => {
    if (column === BarOrderColumnStatus.Pending) {
      const createdAt = new Date(order.createdAt).getTime();
      const elapsedTime = Math.max(0, currentTime - createdAt);
      const elapsedMinutes = Math.floor(elapsedTime / (60 * 1000));
      const elapsedSeconds = Math.floor((elapsedTime % (60 * 1000)) / 1000);

      return (
        <span className="text-sm font-medium font-mono">
          {elapsedMinutes > 0 ? `${elapsedMinutes}м ${elapsedSeconds}с` : `${elapsedSeconds}с`}
        </span>
      );
    }

    if (column === BarOrderColumnStatus.InProgress && order.takenToWorkAt) {
      const takenToWorkAt = new Date(order.takenToWorkAt).getTime();
      const allProductsDelivered = playerProducts.every(
        (pp) => pp.deliveredAt !== null && pp.deliveredAt !== undefined
      );

      let inProgressTime: number;

      if (allProductsDelivered && order.deliveredAt) {
        const deliveredAt = new Date(order.deliveredAt).getTime();

        inProgressTime = Math.max(0, deliveredAt - takenToWorkAt);
      } else {
        inProgressTime = Math.max(0, currentTime - takenToWorkAt);
      }

      const elapsedMinutes = Math.floor(inProgressTime / (60 * 1000));
      const elapsedSeconds = Math.floor((inProgressTime % (60 * 1000)) / 1000);
      const exceedsLimit =
        maxDeliveryTimeMinutes !== undefined &&
        maxDeliveryTimeMinutes > 0 &&
        elapsedMinutes > maxDeliveryTimeMinutes;

      return (
        <span
          className={`text-sm font-medium font-mono ${exceedsLimit ? 'text-red-600 font-bold' : ''}`}
        >
          {elapsedMinutes > 0 ? `${elapsedMinutes}м ${elapsedSeconds}с` : `${elapsedSeconds}с`}
        </span>
      );
    }

    return null;
  };

  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [editProductCommentValue, setEditProductCommentValue] = useState<string>('');
  const productCommentTextareaRef = useRef<TextAreaRef>(null);

  useEffect(() => {
    if (editingProductId && productCommentTextareaRef.current) {
      productCommentTextareaRef.current.focus();
      const textArea = productCommentTextareaRef.current.resizableTextArea?.textArea;

      if (textArea) {
        textArea.select();
      }
    }
  }, [editingProductId]);

  const handleStartEditProductComment = (
    e: MouseEvent,
    productId: string,
    currentComment?: string
  ) => {
    e.stopPropagation();
    setEditingProductId(productId);
    setEditProductCommentValue(currentComment || '');
  };

  const handleSaveProductComment = async () => {
    if (!editingProductId) {
      setEditingProductId(null);
      setEditProductCommentValue('');

      return;
    }

    if (!onUpdateProductComment) {
      setEditingProductId(null);
      setEditProductCommentValue('');

      return;
    }

    const comment = editProductCommentValue.trim() || null;

    try {
      await onUpdateProductComment(editingProductId, comment);
      setEditingProductId(null);
      setEditProductCommentValue('');
    } catch {
      // Keep edit mode and user input on error (e.g. offline).
    }
  };

  const handleCancelProductComment = () => {
    setEditingProductId(null);
    setEditProductCommentValue('');
  };

  const handleDeliverProduct = (e: MouseEvent, productId: string) => {
    e.stopPropagation();
    onDeliverProduct(productId);
  };

  const handleRevertProduct = (e: MouseEvent, productId: string) => {
    e.stopPropagation();
    onRevertProduct(productId);
  };

  const handleMarkPrepared = (e: MouseEvent, productId: string) => {
    e.stopPropagation();
    onMarkPrepared(productId);
  };

  const handleRevertPrepared = (e: MouseEvent, productId: string) => {
    e.stopPropagation();
    onRevertPrepared(productId);
  };

  const handleDeliverAll = (e: MouseEvent) => {
    e.stopPropagation();
    onDeliverAll();
  };

  const handleStartOrder = (e: MouseEvent) => {
    e.stopPropagation();
    onStartOrder();
  };

  const handleReturnToPending = (e: MouseEvent) => {
    e.stopPropagation();
    onReturnToPending();
  };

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

  const shouldShowPlayer =
    Boolean(player) && Boolean(player?.name || player?.surname || player?.phone || player?.email);
  const hasPlayerName = Boolean(player?.name || player?.surname);

  return (
    <div
      onClick={onClick}
      className={cn(
        'bg-card border border-border rounded-lg p-4 cursor-pointer hover:shadow-md transition-all',
        'hover:border-primary/50'
      )}
    >
      <div className="flex items-start justify-between mb-3">
        <div className="flex-1 min-w-0">
          {shouldShowPlayer && player ? (
            <div className="flex items-center gap-2 min-w-0">
              <User className="w-4 h-4 text-muted-foreground flex-shrink-0" />
              <div className="min-w-0">
                <p className="text-sm font-medium truncate">
                  <FormattedPlayerName
                    name={player.name}
                    surname={player.surname}
                    fallback={
                      <FormattedPhone
                        value={player.phone ?? undefined}
                        fallback={player.email || '—'}
                      />
                    }
                  />
                </p>
                {hasPlayerName && player.phone && (
                  <p className="text-xs text-muted-foreground truncate">
                    <FormattedPhone value={player.phone ?? undefined} />
                  </p>
                )}
              </div>
            </div>
          ) : null}
        </div>
        <div className="flex-shrink-0 flex flex-col items-end gap-2">
          <div className="flex items-center gap-2">{getTimerDisplay()}</div>
          <div className="flex items-center gap-1.5">
            <Clock className="w-3 h-3 text-muted-foreground flex-shrink-0" />
            <span className="text-xs text-muted-foreground">
              <FormattedDateTime value={order.createdAt} />
            </span>
          </div>
        </div>
      </div>

      {playerProducts.length > 0 && (
        <div className="mt-3 pt-3 border-t border-border" onClick={(e) => e.stopPropagation()}>
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-medium">{t('barOrdersMap.products')}</h3>
            {column === BarOrderColumnStatus.Pending ? (
              <Button
                variant="brand"
                size="sm"
                onClick={handleStartOrder}
                className="h-7 px-2 text-xs"
                loading={takeToWorkLoading}
                disabled={isAnyActionLoading}
              >
                <Play className="w-3 h-3 mr-1" />
                {t('barOrders.actions.takeToWork')}
              </Button>
            ) : column === BarOrderColumnStatus.InProgress && hasUndeliveredProducts ? (
              <div className="flex items-center gap-2">
                {canReturnToPending && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleReturnToPending}
                    className="h-7 px-2 text-xs"
                    loading={returnToPendingLoading}
                    disabled={hasAnyPreparedProducts || isAnyActionLoading}
                    title={
                      hasAnyPreparedProducts
                        ? t('barOrders.actions.returnToPendingDisabled')
                        : undefined
                    }
                  >
                    <RotateCcw className="w-3 h-3 mr-1.5" />
                    {t('barOrders.actions.returnToPending')}
                  </Button>
                )}
                {order.status === PlayerProductOrderStatus.Prepared && hasUndeliveredProducts && (
                  <Button
                    variant="brand"
                    size="sm"
                    onClick={handleDeliverAll}
                    className="h-7 px-2 text-xs"
                    loading={isDeliveringAll}
                    disabled={isAnyActionLoading && !isDeliveringAll}
                  >
                    <PackageCheck className="w-3 h-3 mr-1" />
                    {t('barOrders.actions.deliverAll')}
                  </Button>
                )}
                {hasAnyDeliveredProducts && onRevertAll && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={onRevertAll}
                    className="h-7 px-2 text-xs"
                    loading={isRevertingAll}
                    disabled={isAnyActionLoading && !isRevertingAll}
                  >
                    <RotateCcw className="w-3 h-3 mr-1" />
                    {t('barOrders.actions.revertAll')}
                  </Button>
                )}
              </div>
            ) : column === BarOrderColumnStatus.ReadyToPickup ? (
              <Button
                variant="brand"
                size="sm"
                onClick={onConfirmOrderIssued}
                className="h-7 px-2 text-xs"
                loading={isDeliveringAll}
                disabled={isAnyActionLoading && !isDeliveringAll}
              >
                <PackageCheck className="w-3 h-3 mr-1" />
                {t('barOrdersMap.confirmIssued.title')}
              </Button>
            ) : null}
          </div>
          <EntityList
            title=""
            showCount={false}
            items={playerProducts.map((product) => {
              const isPrepared = product.preparedAt !== null && product.preparedAt !== undefined;
              const isDelivered = product.deliveredAt !== null && product.deliveredAt !== undefined;

              return {
                id: product.id,
                primaryText:
                  product.product?.name || `${t('barOrdersMap.product')} #${product.id.slice(-6)}`,
                className: cn(
                  column === BarOrderColumnStatus.Pending && 'bg-card border-border',
                  column === BarOrderColumnStatus.InProgress &&
                    isPrepared &&
                    !isDelivered &&
                    'bg-accent/50 border-accent',
                  (column === BarOrderColumnStatus.InProgress ||
                    column === BarOrderColumnStatus.ReadyToPickup) &&
                    isDelivered &&
                    'bg-muted/50 border-muted',
                  isDelivered && 'opacity-80'
                ),
                secondaryText: (
                  <div className="flex flex-col gap-1">
                    {product.deliveredAt && (
                      <span className="flex items-center gap-1 text-xs text-muted-foreground">
                        <CheckCircle2 className="w-3 h-3" />
                        {t('formatters.playerProductOrderStatus.delivered')}:{' '}
                        <FormattedDateTime value={product.deliveredAt} />
                      </span>
                    )}
                    {product.preparedAt && !isDelivered && (
                      <span className="flex items-center gap-1 text-xs text-muted-foreground">
                        {t('formatters.playerProductOrderStatus.prepared')}:{' '}
                        <FormattedDateTime value={product.preparedAt} />
                      </span>
                    )}
                    {editingProductId === product.id ? (
                      <div className="mt-1 space-y-2">
                        <Input.TextArea
                          ref={productCommentTextareaRef}
                          value={editProductCommentValue}
                          onChange={(e) => setEditProductCommentValue(e.target.value)}
                          rows={2}
                          placeholder={t('barOrdersMap.comment.placeholder')}
                          onClick={(e) => e.stopPropagation()}
                          className="text-xs"
                        />
                        <div className="flex gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              handleCancelProductComment();
                            }}
                            className="h-7 px-2 text-xs"
                          >
                            {t('actions.cancel')}
                          </Button>
                          <Button
                            variant="brand"
                            size="sm"
                            onClick={() => {
                              void handleSaveProductComment();
                            }}
                            className="h-7 px-2 text-xs"
                          >
                            {t('actions.confirm')}
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div
                        className="flex items-center gap-1.5 mt-1 min-w-0"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleStartEditProductComment(
                            e,
                            product.id,
                            product.comment || undefined
                          );
                        }}
                      >
                        <MessageSquare className="w-3 h-3 text-muted-foreground flex-shrink-0 mt-0.5" />
                        <span
                          className={cn(
                            'text-xs cursor-text hover:bg-accent rounded px-1 py-0.5 -mx-1 transition-colors min-w-0 break-words [overflow-wrap:anywhere]',
                            product.comment ? 'text-foreground' : 'text-muted-foreground italic'
                          )}
                          title={t('barOrdersMap.comment.clickToEdit')}
                        >
                          {product.comment && product.comment.trim().length > 0
                            ? product.comment
                            : t('barOrdersMap.comment.optional')}
                        </span>
                      </div>
                    )}
                    <div className="pt-2 mt-2 border-t border-border">
                      <div className="flex items-center justify-between gap-3">
                        {product.product?.price !== undefined && (
                          <div className="font-semibold text-sm">
                            {formatAmount(product.product.price)}
                          </div>
                        )}
                        {column !== BarOrderColumnStatus.Pending && (
                          <div className="flex items-center gap-2">
                            {isDelivered ? (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleRevertProduct(e, product.id);
                                }}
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
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleRevertPrepared(e, product.id);
                                  }}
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
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleDeliverProduct(e, product.id);
                                  }}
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
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleMarkPrepared(e, product.id);
                                }}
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
                        )}
                      </div>
                    </div>
                  </div>
                ),
                rightContent: undefined,
                onClick: undefined,
              };
            })}
            emptyMessage={t('barOrders.product.empty')}
          />
        </div>
      )}

      {order.createdByUser && (
        <div className="mt-3 pt-3 border-t border-border">
          <p className="text-xs text-muted-foreground">
            {t('barOrdersMap.createdBy')}:{' '}
            {getFragmentData(BarOrderUserFieldsFragmentDoc, order.createdByUser).name}
          </p>
        </div>
      )}
    </div>
  );
};
