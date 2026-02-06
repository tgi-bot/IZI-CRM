import React from 'react';
import type { FC } from 'react';
import { useUrlEntity } from '@/src/core';
import { EntityType } from '@/src/entities/types';
import { EntityListItem } from '@/src/components';
import { Clock } from 'lucide-react';
import type { TariffFieldsFragment } from '@graphql/generated/graphql';

interface TariffListItemProps {
  tariff: TariffFieldsFragment;
  title?: string;
}

export const TariffListItem: FC<TariffListItemProps> = ({ tariff, title }) => {
  const { openEntity } = useUrlEntity({
    entityType: EntityType.CLUB_TARIFF,
  });

  const handleClick = () => {
    openEntity({ id: tariff.id });
  };

  return (
    <EntityListItem title={title} icon={Clock} primaryText={tariff.name} onClick={handleClick} />
  );
};
