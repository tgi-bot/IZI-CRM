import React from 'react';
import type { FC } from 'react';
import { useUrlEntity } from '@/src/core';
import { EntityType } from '@/src/entities/types';
import { EntityListItem } from '@/src/components';
import { MapPin } from 'lucide-react';
import type { ZoneFieldsFragment } from '@graphql/generated/graphql';

interface ZoneListItemProps {
  zone: ZoneFieldsFragment;
  title?: string;
}

export const ZoneListItem: FC<ZoneListItemProps> = ({ zone, title }) => {
  const { openEntity } = useUrlEntity({
    entityType: EntityType.ZONE,
  });

  const handleClick = () => {
    openEntity({ id: zone.id });
  };

  return (
    <EntityListItem
      title={title}
      icon={title ? MapPin : undefined}
      primaryText={zone.name}
      onClick={handleClick}
    />
  );
};
