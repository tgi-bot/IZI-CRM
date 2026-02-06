import React, { useMemo } from 'react';
import type { FC } from 'react';
import { useIntl } from 'react-intl';
import { Select } from 'antd';
import { FiltersBar, type FiltersBarItem } from '@/src/components';
import { TariffGroupsSelect } from '@/src/components';
import type { useTariffList } from '../hooks/useTariffList';
import { getEnumOptions } from '@/src/components';
import { PurchaseChannel } from '@graphql/generated/graphql';

export interface TariffFiltersProps {
  clubId: string;
  filters: ReturnType<typeof useTariffList>['filters'];
}
export const TariffFilters: FC<TariffFiltersProps> = ({ clubId, filters }) => {
  const intl = useIntl();

  const channelOptions = useMemo(
    () =>
      getEnumOptions(intl, PurchaseChannel).map((opt) => ({ label: opt.label, value: opt.value })),
    [intl]
  );

  const filtersBarItems = useMemo((): FiltersBarItem[] => {
    return [
      {
        key: 'tariffGroups',
        isActive: filters.tariffGroupIds.value.length > 0,
        element: (
          <TariffGroupsSelect
            mode="multiple"
            clubId={clubId}
            isDeleted={false}
            value={filters.tariffGroupIds.value}
            onChange={filters.tariffGroupIds.onChange}
            placeholder={intl.formatMessage({ id: 'tariffs.filters.tariffGroupPlaceholder' })}
            maxTagCount="responsive"
            style={{ width: '100%' }}
          />
        ),
      },
      {
        key: 'channels',
        isActive: filters.channels.value.length > 0,
        element: (
          <Select
            mode="multiple"
            value={filters.channels.value}
            onChange={filters.channels.onChange}
            placeholder={intl.formatMessage({ id: 'tariffs.filters.channelPlaceholder' })}
            options={channelOptions}
            maxTagCount="responsive"
            allowClear
            style={{ width: '100%' }}
          />
        ),
      },
    ];
  }, [filters, channelOptions, intl, clubId]);

  return (
    <FiltersBar
      search={{
        value: filters.search.value,
        onChange: filters.search.onChange,
        placeholder: intl.formatMessage({ id: 'tariffs.filters.searchPlaceholder' }),
      }}
      filters={filtersBarItems}
      onReset={filters.onReset}
    />
  );
};
