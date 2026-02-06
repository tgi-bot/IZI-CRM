import React from 'react';
import type { FC } from 'react';
import { useCurrentEntity } from '@/src/core';
import { EntityType } from '../types';
import { ZoneView } from './views/ZoneView';
import type { ZoneFieldsFragment } from '@graphql/generated/graphql';

export const Zone: FC = () => {
  const zone = useCurrentEntity(EntityType.ZONE) as ZoneFieldsFragment | null;

  if (!zone) {
    return null;
  }

  return <ZoneView zone={zone} />;
};
