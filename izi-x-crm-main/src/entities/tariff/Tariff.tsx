import React from 'react';
import type { FC } from 'react';
import { useCurrentEntity } from '@/src/core';
import { EntityType } from '../types';
import { TariffView } from './views/TariffView';
import type { TariffFieldsFragment } from '@graphql/generated/graphql';

export const Tariff: FC = () => {
  const tariff = useCurrentEntity(EntityType.CLUB_TARIFF) as TariffFieldsFragment | null;

  if (!tariff) {
    return null;
  }

  return <TariffView tariff={tariff} />;
};
