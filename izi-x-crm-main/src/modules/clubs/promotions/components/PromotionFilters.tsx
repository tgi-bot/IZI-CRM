import React, { useMemo } from 'react';
import type { FC } from 'react';
import { useIntl } from 'react-intl';
import { Select } from 'antd';
import { FiltersBar, type FiltersBarItem } from '@/src/components';
import type { usePromotionList } from '../hooks/usePromotionList';
import { getEnumOptions } from '@/src/components';
import { PurchaseChannel } from '@graphql/generated/graphql';

export interface PromotionFiltersProps {
  filters: ReturnType<typeof usePromotionList>['filters'];
}
export const PromotionFilters: FC<PromotionFiltersProps> = ({ filters }) => {
  const intl = useIntl();

  const channelOptions = useMemo(
    () =>
      getEnumOptions(intl, PurchaseChannel).map((opt) => ({ label: opt.label, value: opt.value })),
    [intl]
  );

  const filtersBarItems = useMemo((): FiltersBarItem[] => {
    const items: FiltersBarItem[] = [
      {
        key: 'channels',
        isActive: filters.channels.value.length > 0,
        element: (
          <Select
            mode="multiple"
            value={filters.channels.value}
            onChange={filters.channels.onChange}
            placeholder={intl.formatMessage({ id: 'promotions.filters.channelPlaceholder' })}
            options={channelOptions}
            maxTagCount="responsive"
            allowClear
            showSearch={{ optionFilterProp: 'label' }}
            style={{ width: '100%' }}
          />
        ),
      },
    ];

    return items;
  }, [filters, channelOptions, intl]);

  return (
    <FiltersBar
      search={{
        value: filters.search.value,
        onChange: filters.search.onChange,
        placeholder: intl.formatMessage({ id: 'promotions.filters.searchPlaceholder' }),
      }}
      filters={filtersBarItems}
      onReset={filters.onReset}
    />
  );
};
