import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { FC } from 'react';
import { PageContent } from '@/src/pages/crm/components/PageContent';
import { useBarOrdersMap } from './hooks/useBarOrdersMap';
import { BarOrdersMapView } from './views/BarOrdersMapView';
import { useUrlEntity } from '@/src/core';
import { EntityType } from '@/src/core';
import { useMaxDeliveryTime } from '../settings/hooks/useMaxDeliveryTime';
import type { PlayerProductOrderFieldsFragment } from '@graphql/generated/graphql';
import {
  BarOrderPlayerProductFieldsFragmentDoc,
  BarOrderProductFieldsFragmentDoc,
} from '@graphql/generated/graphql';
import { useFragment as getFragmentData } from '@graphql/generated/fragment-masking';
import { useBarOrderDeliver } from '../bar-orders/hooks/useBarOrderDeliver';
import { useBarOrderRevert } from '../bar-orders/hooks/useBarOrderRevert';
import { useBarOrderMarkPrepared } from '../bar-orders/hooks/useBarOrderMarkPrepared';
import { useBarOrderRevertPrepared } from '../bar-orders/hooks/useBarOrderRevertPrepared';
import { useBarOrderTakeToWork } from '../bar-orders/hooks/useBarOrderTakeToWork';
import { useBarOrderReturnToPending } from '../bar-orders/hooks/useBarOrderReturnToPending';
import { useBarOrderUpdateComment } from '../bar-orders/hooks/useBarOrderUpdateComment';
import { OrderItemType, PlayerProductOrderStatus } from '@graphql/generated/graphql';
import { BarOrderProcessingAction } from '../bar-orders/types';
import { useSnackbar } from '@/src/components';
import { useIntl } from 'react-intl';
import type { MessageKey } from '@/src/generated/messages';
import { useCurrentClub } from '@/src/pages/crm/hooks';

const BAR_ORDERS_MAP_STATUSES = [
  PlayerProductOrderStatus.Pending,
  PlayerProductOrderStatus.Preparing,
  PlayerProductOrderStatus.Prepared,
];

export const BarOrdersMap: FC = () => {
  const snackbar = useSnackbar();
  const {
    pendingOrders: initialPendingOrders,
    preparingOrders: initialPreparingOrders,
    preparedOrders: initialPreparedOrders,
    loading: initialLoading,
    totalCount,
    page,
    pageSize,
    onPageChange,
    onPageSizeChange,
  } = useBarOrdersMap();
  const { clubId } = useCurrentClub();
  const { maxDeliveryTimeMinutes } = useMaxDeliveryTime();
  const intl = useIntl();
  const { openEntity } = useUrlEntity({
    entityType: EntityType.PRODUCT_ORDER,
  });
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const commonParams = {
    clubId,
    currentPage: page,
    pageSize,
    filters: {
      status: [...BAR_ORDERS_MAP_STATUSES],
    },
  };
  const deliverHook = useBarOrderDeliver(commonParams);
  const revertHook = useBarOrderRevert(commonParams);
  const markPreparedHook = useBarOrderMarkPrepared(commonParams);
  const revertPreparedHook = useBarOrderRevertPrepared(commonParams);
  const takeToWorkHook = useBarOrderTakeToWork(commonParams);
  const returnToPendingHook = useBarOrderReturnToPending(commonParams);
  const updateCommentHook = useBarOrderUpdateComment(commonParams);
  const [processingOrderId, setProcessingOrderId] = useState<string | null>(null);
  const [processingProductId, setProcessingProductId] = useState<string | null>(null);
  const [processingAction, setProcessingAction] = useState<BarOrderProcessingAction | null>(null);
  const [isDeliveringAll, setIsDeliveringAll] = useState<Record<string, boolean>>({});
  const [isRevertingAll, setIsRevertingAll] = useState<Record<string, boolean>>({});
  const [removedOrderIds, setRemovedOrderIds] = useState<Set<string>>(new Set());
  const prevInitialOrderIdsRef = useRef<Set<string>>(new Set());
  const allInitialOrders = useMemo(
    () => [...initialPendingOrders, ...initialPreparingOrders, ...initialPreparedOrders],
    [initialPendingOrders, initialPreparingOrders, initialPreparedOrders]
  );

  useEffect(() => {
    const currentOrderIds = new Set(allInitialOrders.map((o) => o.id));
    const prevOrderIds = prevInitialOrderIdsRef.current;

    setRemovedOrderIds((prevRemoved) => {
      if (prevRemoved.size === 0) return prevRemoved;
      const reappearedIds = Array.from(prevRemoved).filter((id) => currentOrderIds.has(id));

      if (reappearedIds.length > 0) {
        const next = new Set(prevRemoved);

        reappearedIds.forEach((id) => next.delete(id));

        return next;
      }

      return prevRemoved;
    });
    const currentIdsStr = Array.from(currentOrderIds).sort().join(',');
    const prevIdsStr = Array.from(prevOrderIds).sort().join(',');

    if (currentIdsStr !== prevIdsStr) {
      prevInitialOrderIdsRef.current = currentOrderIds;
    }
  }, [allInitialOrders]);
  const pendingOrders = useMemo(() => {
    return initialPendingOrders.filter((order) => !removedOrderIds.has(order.id));
  }, [initialPendingOrders, removedOrderIds]);
  const preparingOrders = useMemo(() => {
    return initialPreparingOrders.filter((order) => !removedOrderIds.has(order.id));
  }, [initialPreparingOrders, removedOrderIds]);
  const preparedOrders = useMemo(() => {
    return initialPreparedOrders.filter((order) => !removedOrderIds.has(order.id));
  }, [initialPreparedOrders, removedOrderIds]);
  const orders = useMemo(
    () => [...pendingOrders, ...preparingOrders, ...preparedOrders],
    [pendingOrders, preparingOrders, preparedOrders]
  );
  const [currentTime, setCurrentTime] = useState(() => Date.now());

  useEffect(() => {
    intervalRef.current = setInterval(() => {
      setCurrentTime(Date.now());
    }, 1000);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, []);
  const handleOrderClick = (order: PlayerProductOrderFieldsFragment) => {
    openEntity(order);
  };

  const handleDeliverProduct = async (orderId: string, productId: string) => {
    const order = orders.find((o) => o.id === orderId);

    if (!order?.playerProducts) return;
    setProcessingOrderId(orderId);
    setProcessingProductId(productId);
    setProcessingAction(BarOrderProcessingAction.Deliver);
    try {
      const playerProducts = order.playerProducts.map((pp) => {
        const productData = getFragmentData(BarOrderPlayerProductFieldsFragmentDoc, pp);
        const product = productData.product
          ? getFragmentData(BarOrderProductFieldsFragmentDoc, productData.product)
          : null;

        return {
          ...productData,
          product,
        };
      });
      const product = playerProducts.find((pp) => pp.id === productId);
      const productName =
        product?.product?.name || intl.formatMessage({ id: 'barOrders.product.unknown' });

      await deliverHook.submit(productId, { productName });
    } finally {
      setProcessingOrderId(null);
      setProcessingProductId(null);
      setProcessingAction(null);
    }
  };

  const handleRevertProduct = async (orderId: string, productId: string) => {
    const order = orders.find((o) => o.id === orderId);

    if (!order?.playerProducts) return;
    setProcessingOrderId(orderId);
    setProcessingProductId(productId);
    setProcessingAction(BarOrderProcessingAction.Revert);
    try {
      const playerProducts = order.playerProducts.map((pp) => {
        const productData = getFragmentData(BarOrderPlayerProductFieldsFragmentDoc, pp);
        const product = productData.product
          ? getFragmentData(BarOrderProductFieldsFragmentDoc, productData.product)
          : null;

        return {
          ...productData,
          product,
        };
      });
      const product = playerProducts.find((pp) => pp.id === productId);
      const productName =
        product?.product?.name || intl.formatMessage({ id: 'barOrders.product.unknown' });

      await revertHook.submit(productId, { productName });
    } finally {
      setProcessingOrderId(null);
      setProcessingProductId(null);
      setProcessingAction(null);
    }
  };

  const handleMarkPrepared = async (orderId: string, productId: string) => {
    const order = orders.find((o) => o.id === orderId);

    if (!order?.playerProducts) return;
    setProcessingOrderId(orderId);
    setProcessingProductId(productId);
    setProcessingAction(BarOrderProcessingAction.MarkPrepared);
    try {
      const playerProducts = order.playerProducts.map((pp) => {
        const productData = getFragmentData(BarOrderPlayerProductFieldsFragmentDoc, pp);
        const product = productData.product
          ? getFragmentData(BarOrderProductFieldsFragmentDoc, productData.product)
          : null;

        return {
          ...productData,
          product,
        };
      });
      const product = playerProducts.find((pp) => pp.id === productId);
      const productName =
        product?.product?.name || intl.formatMessage({ id: 'barOrders.product.unknown' });

      await markPreparedHook.submit(productId, { productName });
    } finally {
      setProcessingOrderId(null);
      setProcessingProductId(null);
      setProcessingAction(null);
    }
  };

  const handleRevertPrepared = async (orderId: string, productId: string) => {
    const order = orders.find((o) => o.id === orderId);

    if (!order?.playerProducts) return;
    setProcessingOrderId(orderId);
    setProcessingProductId(productId);
    setProcessingAction(BarOrderProcessingAction.RevertPrepared);
    try {
      const playerProducts = order.playerProducts.map((pp) => {
        const productData = getFragmentData(BarOrderPlayerProductFieldsFragmentDoc, pp);
        const product = productData.product
          ? getFragmentData(BarOrderProductFieldsFragmentDoc, productData.product)
          : null;

        return {
          ...productData,
          product,
        };
      });
      const product = playerProducts.find((pp) => pp.id === productId);
      const productName =
        product?.product?.name || intl.formatMessage({ id: 'barOrders.product.unknown' });

      await revertPreparedHook.submit(productId, { productName });
    } finally {
      setProcessingOrderId(null);
      setProcessingProductId(null);
      setProcessingAction(null);
    }
  };

  const handleStartOrder = async (orderId: string) => {
    setProcessingOrderId(orderId);
    setProcessingAction(BarOrderProcessingAction.TakeToWork);
    try {
      await takeToWorkHook.submit(orderId);
    } finally {
      setProcessingOrderId(null);
      setProcessingAction(null);
    }
  };

  const handleReturnToPending = async (orderId: string) => {
    setProcessingOrderId(orderId);
    setProcessingAction(BarOrderProcessingAction.ReturnToPending);
    try {
      await returnToPendingHook.submit(orderId);
    } finally {
      setProcessingOrderId(null);
      setProcessingAction(null);
    }
  };

  const handleDeliverAll = async (orderId: string) => {
    const order = orders.find((o) => o.id === orderId);

    if (!order?.playerProducts) return;
    setIsDeliveringAll((prev) => ({ ...prev, [orderId]: true }));
    try {
      const playerProducts = order.playerProducts.map((pp) =>
        getFragmentData(BarOrderPlayerProductFieldsFragmentDoc, pp)
      );
      const preparedProducts = playerProducts.filter(
        (pp) =>
          pp.preparedAt !== null &&
          pp.preparedAt !== undefined &&
          (pp.deliveredAt === null || pp.deliveredAt === undefined)
      );

      await Promise.all(
        preparedProducts.map((product) => deliverHook.submit(product.id, { skipSnackbar: true }))
      );
      snackbar.success(
        intl.formatMessage(
          { id: 'barOrders.success.deliverAll' },
          { count: preparedProducts.length }
        )
      );
    } finally {
      setIsDeliveringAll((prev) => {
        const next = { ...prev };

        delete next[orderId];

        return next;
      });
    }
  };

  const handleRevertAll = async (orderId: string) => {
    const order = orders.find((o) => o.id === orderId);

    if (!order?.playerProducts) return;
    setIsRevertingAll((prev) => ({ ...prev, [orderId]: true }));
    try {
      const playerProducts = order.playerProducts.map((pp) =>
        getFragmentData(BarOrderPlayerProductFieldsFragmentDoc, pp)
      );
      const deliveredProducts = playerProducts.filter(
        (pp) => pp.deliveredAt !== null && pp.deliveredAt !== undefined
      );

      await Promise.all(
        deliveredProducts.map((product) => revertHook.submit(product.id, { skipSnackbar: true }))
      );
      snackbar.success(
        intl.formatMessage(
          { id: 'barOrders.success.revertAll' },
          { count: deliveredProducts.length }
        )
      );
    } finally {
      setIsRevertingAll((prev) => {
        const next = { ...prev };

        delete next[orderId];

        return next;
      });
    }
  };

  const handleConfirmOrderIssued = async (orderId: string) => {
    const order = orders.find((o) => o.id === orderId);

    if (!order) return;
    setIsDeliveringAll((prev) => ({ ...prev, [orderId]: true }));
    try {
      const playerProducts = (order.playerProducts || []).map((pp) =>
        getFragmentData(BarOrderPlayerProductFieldsFragmentDoc, pp)
      );
      const undeliveredProducts = playerProducts.filter(
        (pp) => pp.deliveredAt === null || pp.deliveredAt === undefined
      );

      await Promise.all(
        undeliveredProducts.map((product) => deliverHook.submit(product.id, { skipSnackbar: true }))
      );
      setRemovedOrderIds((prev) => new Set([...prev, orderId]));
      const t = (id: MessageKey) => intl.formatMessage({ id });

      snackbar.success(t('barOrdersMap.confirmIssued.success'));
    } finally {
      setIsDeliveringAll((prev) => {
        const next = { ...prev };

        delete next[orderId];

        return next;
      });
    }
  };

  const isAnyActionLoading =
    processingProductId !== null ||
    Object.values(isDeliveringAll).some(Boolean) ||
    Object.values(isRevertingAll).some(Boolean) ||
    takeToWorkHook.loading ||
    returnToPendingHook.loading;
  const handleUpdateProductComment = async (productId: string, comment: string | null) => {
    await updateCommentHook.submit(productId, OrderItemType.Product, comment);
  };

  return (
    <PageContent>
      <BarOrdersMapView
        pendingOrders={pendingOrders}
        preparingOrders={preparingOrders}
        preparedOrders={preparedOrders}
        loading={initialLoading}
        totalCount={totalCount}
        page={page}
        pageSize={pageSize}
        onPageChange={onPageChange}
        onPageSizeChange={onPageSizeChange}
        onOrderClick={handleOrderClick}
        onDeliverProduct={handleDeliverProduct}
        onRevertProduct={handleRevertProduct}
        onMarkPrepared={handleMarkPrepared}
        onRevertPrepared={handleRevertPrepared}
        onDeliverAll={handleDeliverAll}
        onRevertAll={handleRevertAll}
        onStartOrder={handleStartOrder}
        onReturnToPending={handleReturnToPending}
        onConfirmOrderIssued={handleConfirmOrderIssued}
        onUpdateProductComment={handleUpdateProductComment}
        maxDeliveryTimeMinutes={maxDeliveryTimeMinutes}
        currentTime={currentTime}
        processingOrderId={processingOrderId}
        processingProductId={processingProductId}
        processingAction={processingAction}
        isDeliveringAll={isDeliveringAll}
        isRevertingAll={isRevertingAll}
        isAnyActionLoading={isAnyActionLoading}
        takeToWorkLoading={takeToWorkHook.loading}
        returnToPendingLoading={returnToPendingHook.loading}
      />
    </PageContent>
  );
};
