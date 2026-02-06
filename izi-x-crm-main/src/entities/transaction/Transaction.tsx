import React from 'react';
import type { FC } from 'react';
import { useCurrentEntity } from '@/src/core';
import { EntityType } from '../types';
import { TransactionView } from './views/TransactionView';
import type { TransactionFieldsFragment } from '@graphql/generated/graphql';

export const Transaction: FC = () => {
  const transaction = useCurrentEntity(EntityType.TRANSACTION) as TransactionFieldsFragment | null;

  if (!transaction) {
    return null;
  }

  return <TransactionView transaction={transaction} />;
};
