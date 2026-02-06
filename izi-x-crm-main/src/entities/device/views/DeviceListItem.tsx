import React from 'react';
import type { FC } from 'react';
import { useUrlEntity } from '@/src/core';
import { EntityType } from '@/src/entities/types';
import { EntityListItem } from '@/src/components';
import type { DeviceListItemFragment } from '@graphql/generated/graphql';
import { getDeviceTypeIconComponent } from '@/src/components';

interface DeviceListItemProps {
  device: DeviceListItemFragment;
  title?: string;
}

export const DeviceListItem: FC<DeviceListItemProps> = ({ device, title }) => {
  const { openEntity } = useUrlEntity({
    entityType: EntityType.DEVICE,
  });

  const IconComponent = getDeviceTypeIconComponent(device.type);

  return (
    <EntityListItem
      title={title}
      icon={IconComponent}
      primaryText={device.name}
      onClick={() => openEntity({ id: device.id })}
    />
  );
};
