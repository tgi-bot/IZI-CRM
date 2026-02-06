import React from 'react';
import type { FC } from 'react';
import { useCurrentEntity } from '@/src/core';
import { EntityType } from '../types';
import { OrderProductView } from './views/OrderProductView';

export const OrderProduct: FC = () => {
  const orderProduct = useCurrentEntity(EntityType.PLAYER_PRODUCT);

  if (!orderProduct) {
    return null;
  }

  return <OrderProductView orderProduct={orderProduct} />;
};
