import React from 'react';
import type { FC } from 'react';
import { useQuery } from '@apollo/client/react';
import { useCurrentEntity } from '@/src/core';
import { EntityType } from '../types';
import {
  GetPlayerProductOrderDocument,
  PlayerProductOrderFieldsFragmentDoc,
  type GetPlayerProductOrderQuery,
  type GetPlayerProductOrderQueryVariables,
} from '@graphql/generated/graphql';
import { useFragment as getFragmentData } from '@graphql/generated/fragment-masking';
import { ProductOrderView } from './views/ProductOrderView';

export const ProductOrder: FC = () => {
  const orderEntity = useCurrentEntity(EntityType.PRODUCT_ORDER);
  const orderId = orderEntity?.id;
  const { data } = useQuery<GetPlayerProductOrderQuery, GetPlayerProductOrderQueryVariables>(
    GetPlayerProductOrderDocument,
    {
      variables: { id: orderId || '' },
      skip: !orderId,
    }
  );
  const order = data?.playerProductOrder
    ? getFragmentData(PlayerProductOrderFieldsFragmentDoc, data.playerProductOrder)
    : null;

  if (!order) {
    return null;
  }

  return <ProductOrderView order={order} />;
};
