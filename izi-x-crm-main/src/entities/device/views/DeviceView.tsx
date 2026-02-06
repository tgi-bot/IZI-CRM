import React from 'react';
import type { FC } from 'react';
import { useIntl } from 'react-intl';
import { EntityField, EntityMetadata } from '@/src/components';
import { Monitor } from 'lucide-react';
import { ZoneListItem } from '@/src/entities/zone/views/ZoneListItem';
import type { DeviceFieldsFragment } from '@graphql/generated/graphql';
import { DeviceType } from '@graphql/generated/graphql';
import type { ZoneFieldsFragment } from '@graphql/generated/graphql';
import type { MessageKey } from '@/src/generated/messages';
import { FormattedDate, FormattedEnum } from '@/src/components';

interface DeviceViewProps {
  device: DeviceFieldsFragment;
  zone: ZoneFieldsFragment | null;
}

export const DeviceView: FC<DeviceViewProps> = ({ device, zone }) => {
  const intl = useIntl();
  const t = (id: MessageKey) => intl.formatMessage({ id });

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4">
        <EntityField
          label={t('devices.view.name')}
          value={<span className="font-medium">{device.name}</span>}
        />
        <EntityField
          label={t('devices.view.type')}
          icon={Monitor}
          value={
            <span className="font-medium">
              <FormattedEnum enum={DeviceType} value={device.type} />
            </span>
          }
        />
      </div>

      {zone && <ZoneListItem zone={zone} title={t('devices.view.zone')} />}

      <EntityMetadata
        items={[
          { label: `${t('devices.view.uuid')}:`, value: device.uuid },
          {
            label: `${t('devices.view.created')}:`,
            value: <FormattedDate value={device.createdAt} format="short" />,
          },
          {
            label: `${t('devices.view.updated')}:`,
            value: <FormattedDate value={device.updatedAt} format="short" />,
          },
        ]}
      />
    </div>
  );
};
