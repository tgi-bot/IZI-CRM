import React from 'react';
import type { FC } from 'react';
import { useCurrentEntity } from '@/src/core';
import { EntityType } from '../types';
import { OrderComboView } from './views/OrderComboView';

export const OrderCombo: FC = () => {
  const orderCombo = useCurrentEntity(EntityType.PLAYER_COMBO);

  if (!orderCombo) {
    return null;
  }

  return <OrderComboView orderCombo={orderCombo} />;
};
