import React from 'react';
import type { FC } from 'react';
import { useCurrentEntity } from '@/src/core';
import { EntityType } from '../types';
import { OrderTariffView } from './views/OrderTariffView';

export const OrderTariff: FC = () => {
  const orderTariff = useCurrentEntity(EntityType.PLAYER_TARIFF);

  if (!orderTariff) {
    return null;
  }

  return <OrderTariffView orderTariff={orderTariff} />;
};
