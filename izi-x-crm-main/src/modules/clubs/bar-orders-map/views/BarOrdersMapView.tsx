import React from 'react';
import type { FC } from 'react';
import { BarOrderCard } from './BarOrderCard';
import { Pagination } from 'antd';
import type { PlayerProductOrderFieldsFragment } from '@graphql/generated/graphql';
import { useIntl } from 'react-intl';
import type { MessageKey } from '@/src/generated/messages';
import { BarOrderColumnStatus } from '../types';
import { BarOrderProcessingAction } from '../../bar-orders/types';
import { AppLoading } from '@/src/components';

interface BarOrdersMapViewProps {
  pendingOrders: PlayerProductOrderFieldsFragment[];
  preparingOrders: PlayerProductOrderFieldsFragment[];
  preparedOrders: PlayerProductOrderFieldsFragment[];
  loading?: boolean;
  totalCount: number;
  page: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
  onOrderClick: (order: PlayerProductOrderFieldsFragment) => void;
  onDeliverProduct: (orderId: string, productId: string) => void;
  onRevertProduct: (orderId: string, productId: string) => void;
  onMarkPrepared: (orderId: string, productId: string) => void;
  onRevertPrepared: (orderId: string, productId: string) => void;
  onDeliverAll: (orderId: string) => void;
  onStartOrder: (orderId: string) => void;
  onReturnToPending: (orderId: string) => void;
  onConfirmOrderIssued?: (orderId: string) => void;
  onRevertAll?: (orderId: string) => void;
  onUpdateProductComment?: (productId: string, comment: string | null) => Promise<void>;
  maxDeliveryTimeMinutes?: number;
  currentTime?: number;
  processingOrderId?: string | null;
  processingProductId?: string | null;
  processingAction?: BarOrderProcessingAction | null;
  isDeliveringAll?: Record<string, boolean>;
  isRevertingAll?: Record<string, boolean>;
  isAnyActionLoading?: boolean;
  takeToWorkLoading?: boolean;
  returnToPendingLoading?: boolean;
}

export const BarOrdersMapView: FC<BarOrdersMapViewProps> = ({
  pendingOrders,
  preparingOrders,
  preparedOrders,
  loading,
  totalCount,
  page,
  pageSize,
  onPageChange,
  onPageSizeChange,
  onOrderClick,
  onDeliverProduct,
  onRevertProduct,
  onMarkPrepared,
  onRevertPrepared,
  onDeliverAll,
  onStartOrder,
  onReturnToPending,
  onConfirmOrderIssued,
  onRevertAll,
  onUpdateProductComment,
  maxDeliveryTimeMinutes,
  currentTime,
  processingOrderId,
  processingProductId,
  processingAction,
  isDeliveringAll = {},
  isRevertingAll = {},
  isAnyActionLoading = false,
  takeToWorkLoading = false,
  returnToPendingLoading = false,
}) => {
  const intl = useIntl();
  const t = (id: MessageKey) => intl.formatMessage({ id });

  const renderOrderCard = (
    order: PlayerProductOrderFieldsFragment,
    column: BarOrderColumnStatus
  ) => {
    const isOrderProcessing = processingOrderId === order.id;

    return (
      <BarOrderCard
        key={order.id}
        order={order}
        onClick={() => onOrderClick(order)}
        onDeliverProduct={(productId) => onDeliverProduct(order.id, productId)}
        onRevertProduct={(productId) => onRevertProduct(order.id, productId)}
        onMarkPrepared={(productId) => onMarkPrepared(order.id, productId)}
        onRevertPrepared={(productId) => onRevertPrepared(order.id, productId)}
        onDeliverAll={() => onDeliverAll(order.id)}
        onRevertAll={onRevertAll ? () => onRevertAll(order.id) : undefined}
        onStartOrder={() => onStartOrder(order.id)}
        onReturnToPending={() => onReturnToPending(order.id)}
        onConfirmOrderIssued={
          onConfirmOrderIssued ? () => onConfirmOrderIssued(order.id) : undefined
        }
        onUpdateProductComment={onUpdateProductComment}
        maxDeliveryTimeMinutes={maxDeliveryTimeMinutes}
        currentTime={currentTime}
        column={column}
        processingProductId={isOrderProcessing ? processingProductId : null}
        processingAction={isOrderProcessing ? processingAction : null}
        isDeliveringAll={isDeliveringAll[order.id] || false}
        isRevertingAll={isRevertingAll[order.id] || false}
        isAnyActionLoading={isAnyActionLoading}
        takeToWorkLoading={takeToWorkLoading}
        returnToPendingLoading={returnToPendingLoading}
      />
    );
  };

  if (loading) {
    return <AppLoading fullscreen={false} />;
  }

  const totalPages = Math.ceil(totalCount / pageSize);
  const shouldShowPagination = totalPages > 1;

  return (
    <div className="flex flex-col h-full min-h-0">
      <div className="flex gap-4 flex-1 min-h-0">
        <div className="flex-1 flex flex-col min-w-0">
          <div className="mb-3">
            <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
              {t('barOrdersMap.columns.pending')} ({pendingOrders.length})
            </h3>
          </div>
          <div className="flex-1 overflow-y-auto space-y-4 min-h-0">
            {pendingOrders.length === 0 ? (
              <div className="flex items-center justify-center h-32 text-sm text-muted-foreground">
                {t('barOrdersMap.empty')}
              </div>
            ) : (
              pendingOrders.map((order) => renderOrderCard(order, BarOrderColumnStatus.Pending))
            )}
          </div>
        </div>

        <div className="flex-1 flex flex-col min-w-0">
          <div className="mb-3">
            <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
              {t('barOrdersMap.columns.inProgress')} ({preparingOrders.length})
            </h3>
          </div>
          <div className="flex-1 overflow-y-auto space-y-4 min-h-0">
            {preparingOrders.length === 0 ? (
              <div className="flex items-center justify-center h-32 text-sm text-muted-foreground">
                {t('barOrdersMap.empty')}
              </div>
            ) : (
              preparingOrders.map((order) =>
                renderOrderCard(order, BarOrderColumnStatus.InProgress)
              )
            )}
          </div>
        </div>

        <div className="flex-1 flex flex-col min-w-0">
          <div className="mb-3">
            <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
              {t('barOrdersMap.columns.readyToPickup')} ({preparedOrders.length})
            </h3>
          </div>
          <div className="flex-1 overflow-y-auto space-y-4 min-h-0">
            {preparedOrders.length === 0 ? (
              <div className="flex items-center justify-center h-32 text-sm text-muted-foreground">
                {t('barOrdersMap.empty')}
              </div>
            ) : (
              preparedOrders.map((order) =>
                renderOrderCard(order, BarOrderColumnStatus.ReadyToPickup)
              )
            )}
          </div>
        </div>
      </div>

      {shouldShowPagination && (
        <div className="flex justify-center py-4 border-t">
          <Pagination
            current={page}
            total={totalCount}
            pageSize={pageSize}
            onChange={onPageChange}
            onShowSizeChange={(_, size) => {
              onPageSizeChange(size);
              onPageChange(1);
            }}
            showSizeChanger
            pageSizeOptions={['20', '50', '100']}
            showTotal={(total, range) =>
              intl.formatMessage(
                { id: 'dataTable.pagination.total' },
                { from: range[0], to: range[1], total }
              )
            }
          />
        </div>
      )}
    </div>
  );
};
