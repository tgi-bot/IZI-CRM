import React from 'react';
import type { FC } from 'react';
import { useCurrentEntity } from '@/src/core';
import { EntityType } from '../types';
import type { PromoCodeActivation as PromoCodeActivationType } from './types';
import { PromoCodeActivationView } from './PromoCodeActivationView';

export const PromoCodeActivation: FC = () => {
  const activation = useCurrentEntity(EntityType.PROMO_CODE_ACTIVATION) as PromoCodeActivationType;

  return <PromoCodeActivationView activation={activation} />;
};
