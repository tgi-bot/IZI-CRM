import React from 'react';
import type { FC } from 'react';
import { useCurrentEntity } from '@/src/core';
import { EntityType } from '../types';
import { ProductView } from './views/ProductView';
import type { ProductFieldsFragment } from '@graphql/generated/graphql';

export const Product: FC = () => {
  const product = useCurrentEntity(EntityType.PRODUCT) as ProductFieldsFragment | null;

  if (!product) {
    return null;
  }

  return <ProductView product={product} />;
};
