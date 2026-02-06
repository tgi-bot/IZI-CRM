import { useState, useEffect } from 'react';
import type { PlayerProductOrderFieldsFragment } from '@graphql/generated/graphql';
import { PlayerProductOrderStatus } from '@graphql/generated/graphql';

export const useOrderTimer = (order: PlayerProductOrderFieldsFragment | null): number => {
  const [currentTime, setCurrentTime] = useState(() => Date.now());

  useEffect(() => {
    if (!order) {
      return;
    }

    if (order.status === PlayerProductOrderStatus.Delivered) {
      return;
    }

    const interval = setInterval(() => {
      setCurrentTime(Date.now());
    }, 1000);

    return () => clearInterval(interval);
  }, [order]);

  if (!order) {
    return 0;
  }

  const createdAt = new Date(order.createdAt).getTime();

  if (order.status === PlayerProductOrderStatus.Delivered) {
    if (order.takenToWorkAt && order.deliveredAt) {
      const takenToWorkAt = new Date(order.takenToWorkAt).getTime();
      const deliveredAt = new Date(order.deliveredAt).getTime();

      return Math.max(0, deliveredAt - takenToWorkAt);
    }

    return 0;
  }

  return Math.max(0, currentTime - createdAt);
};
