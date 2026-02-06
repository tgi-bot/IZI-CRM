import React, { useMemo } from 'react';
import type { FC } from 'react';
import { useIntl } from 'react-intl';
import { Select } from 'antd';
import { FiltersBar, type FiltersBarItem, getEnumOptions } from '@/src/components';
import type { useDeviceList } from '../hooks/useDeviceList';
import type { MessageKey } from '@/src/generated/messages';
import { ZonesSelect } from '@/src/components';
import { useCurrentClub } from '@/src/pages/crm/hooks';
import { DeviceType } from '@graphql/generated/graphql';

export interface DevicesFiltersBarViewProps {
  filters: ReturnType<typeof useDeviceList>['filters'];
}
export const DevicesFiltersBarView: FC<DevicesFiltersBarViewProps> = ({ filters }) => {
  const intl = useIntl();
  const { clubId } = useCurrentClub();
  const t = (id: MessageKey) => intl.formatMessage({ id });

  const typeOptions = useMemo(
    () => getEnumOptions(intl, DeviceType).map((o) => ({ value: o.value, label: o.label })),
    [intl]
  );

  const filtersBarItems: FiltersBarItem[] = [
    {
      key: 'zoneIds',
      width: 280,
      isActive: filters.zoneIds.value.length > 0,
      element: (
        <ZonesSelect
          mode="multiple"
          clubId={clubId}
          value={filters.zoneIds.value}
          onChange={filters.zoneIds.onChange}
          placeholder={t('devices.filters.allZones')}
          maxTagCount="responsive"
          style={{ width: '100%' }}
        />
      ),
    },
    {
      key: 'types',
      width: 200,
      isActive: filters.types.value.length > 0,
      element: (
        <Select
          mode="multiple"
          value={filters.types.value}
          onChange={filters.types.onChange}
          placeholder={t('devices.filters.allTypes')}
          options={typeOptions}
          maxTagCount="responsive"
          style={{ width: '100%' }}
          showSearch={{ optionFilterProp: 'label' }}
        />
      ),
    },
  ];

  return (
    <FiltersBar
      search={{
        value: filters.search.value,
        onChange: filters.search.onChange,
        placeholder: t('devices.filters.searchPlaceholder'),
      }}
      filters={filtersBarItems}
      onReset={filters.onReset}
    />
  );
};
