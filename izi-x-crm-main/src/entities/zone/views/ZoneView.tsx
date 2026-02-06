import React from 'react';
import type { FC } from 'react';
import { EntityField, EntityInfoCard, EntityMetadata } from '@/src/components';
import { MapPin, Monitor } from 'lucide-react';
import type { ZoneFieldsFragment } from '@graphql/generated/graphql';
import { useIntl } from 'react-intl';
import type { MessageKey } from '@/src/generated/messages';
import { FormattedDate } from '@/src/components';

interface ZoneViewProps {
  zone: ZoneFieldsFragment;
}

export const ZoneView: FC<ZoneViewProps> = ({ zone }) => {
  const intl = useIntl();
  const t = (id: MessageKey) => intl.formatMessage({ id });

  return (
    <div className="space-y-6">
      {/* Основная информация */}
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-4">
          <EntityField
            label={t('zones.view.name')}
            value={<span className="font-medium">{zone.name}</span>}
          />
          <EntityField
            label={t('zones.view.devicesCount')}
            icon={Monitor}
            value={
              <EntityInfoCard
                icon={Monitor}
                label={t('zones.view.devices')}
                value={zone.deviceCount}
              />
            }
          />
        </div>
        <div className="flex items-start justify-end">
          <div className="w-16 h-16 bg-brand/10 text-brand rounded-2xl flex items-center justify-center">
            <MapPin size={32} />
          </div>
        </div>
      </div>

      {/* Дополнительная информация */}
      <EntityMetadata
        items={[
          { label: t('zones.view.zoneId'), value: zone.id },
          ...(zone.createdAt
            ? [
                {
                  label: t('zones.view.created'),
                  value: (
                    <FormattedDate value={new Date(zone.createdAt).getTime()} format="short" />
                  ),
                },
              ]
            : []),
          ...(zone.updatedAt
            ? [
                {
                  label: t('zones.view.updated'),
                  value: (
                    <FormattedDate value={new Date(zone.updatedAt).getTime()} format="short" />
                  ),
                },
              ]
            : []),
        ]}
      />
    </div>
  );
};
