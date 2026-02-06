import React from 'react';
import type { FC } from 'react';
import { useCurrentEntity } from '@/src/core';
import { EntityType } from '../types';
import { ComboView } from './views/ComboView';
import type { ComboFieldsFragment } from '@graphql/generated/graphql';

export const Combo: FC = () => {
  const combo = useCurrentEntity(EntityType.COMBO) as ComboFieldsFragment | null;

  if (!combo) {
    return null;
  }

  return <ComboView combo={combo} />;
};
