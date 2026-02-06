import React, { useMemo } from 'react';
import type { FC } from 'react';
import { Select, DatePicker } from 'antd';
import type { Dayjs } from 'dayjs';
import dayjs from 'dayjs';
import { ClientSelect } from '@/src/components';
import { FiltersBar, type FiltersBarItem } from '@/src/components';
import { useIntl } from 'react-intl';
import { PlayerProductOrderStatus } from '@graphql/generated/graphql';
import type { MessageKey } from '@/src/generated/messages';
import { useBarOrderList } from '../hooks/useBarOrderList';
import { formatEnumLabel } from '@/src/components';

const { RangePicker } = DatePicker;

interface BarOrdersFiltersBarViewProps {
  filters: ReturnType<typeof useBarOrderList>['filters'];
  hasActiveFilters: boolean;
  onReset: () => void;
}

const statusOptions: { label: string; value: PlayerProductOrderStatus }[] = [
  { label: 'Pending', value: PlayerProductOrderStatus.Pending },
  { label: 'Preparing', value: PlayerProductOrderStatus.Preparing },
  { label: 'Prepared', value: PlayerProductOrderStatus.Prepared },
  { label: 'Delivered', value: PlayerProductOrderStatus.Delivered },
];

export const BarOrdersFiltersBarView: FC<BarOrdersFiltersBarViewProps> = ({ filters, onReset }) => {
  const intl = useIntl();
  const t = (id: MessageKey) => intl.formatMessage({ id });

  const dateRangeValue: [Dayjs | null, Dayjs | null] | null = useMemo(() => {
    if (filters.dateFrom.value || filters.dateTo.value) {
      return [
        filters.dateFrom.value ? dayjs(filters.dateFrom.value) : null,
        filters.dateTo.value ? dayjs(filters.dateTo.value) : null,
      ];
    }

    return null;
  }, [filters.dateFrom.value, filters.dateTo.value]);

  const filtersBarItems: FiltersBarItem[] = [
    {
      key: 'status',
      width: 200,
      isActive: filters.status.value.length > 0,
      element: (
        <Select
          mode="multiple"
          value={filters.status.value}
          onChange={filters.status.onChange}
          placeholder={t('barOrders.filters.statusPlaceholder')}
          maxTagCount="responsive"
          options={statusOptions.map((opt) => ({
            ...opt,
            label: formatEnumLabel(intl, PlayerProductOrderStatus, opt.value),
          }))}
          style={{ width: '100%' }}
          showSearch={{ optionFilterProp: 'label' }}
          allowClear
        />
      ),
    },
    {
      key: 'dateRange',
      width: 280,
      isActive: Boolean(filters.dateFrom.value || filters.dateTo.value),
      element: (
        <RangePicker
          value={dateRangeValue}
          onChange={(dates) => {
            if (!dates || !dates[0] || !dates[1]) {
              filters.dateFrom.onChange(null);
              filters.dateTo.onChange(null);
            } else {
              filters.dateFrom.onChange(dates[0].format('YYYY-MM-DD'));
              filters.dateTo.onChange(dates[1].format('YYYY-MM-DD'));
            }
          }}
          placeholder={[
            t('barOrders.filters.dateFromPlaceholder'),
            t('barOrders.filters.dateToPlaceholder'),
          ]}
          style={{ width: '100%' }}
        />
      ),
    },
    {
      key: 'clientId',
      width: 280,
      isActive: Boolean(filters.playerId.value),
      element: (
        <ClientSelect
          value={filters.playerId.value || undefined}
          onChange={(value) => {
            const stringValue = Array.isArray(value) ? value[0] || null : value;

            filters.playerId.onChange(stringValue);
          }}
          placeholder={t('barOrders.filters.clientPlaceholder')}
          hideCreateClient={true}
          hideUnknownGuest={false}
          allowClear
          style={{ width: '100%' }}
        />
      ),
    },
  ];

  return (
    <FiltersBar
      search={{
        value: filters.search.value,
        onChange: filters.search.onChange,
        placeholder: t('barOrders.filters.searchPlaceholder'),
      }}
      filters={filtersBarItems}
      onReset={onReset}
    />
  );
};
