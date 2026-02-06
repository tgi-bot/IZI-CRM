import React from 'react';
import type { FC } from 'react';
import { DatePicker, Select } from 'antd';
import type { Dayjs } from 'dayjs';
import dayjs from 'dayjs';
import { useIntl } from 'react-intl';
import { FiltersBar, type FiltersBarItem } from '@/src/components';
import { WarehouseOperationType } from '@graphql/generated/graphql';

const { RangePicker } = DatePicker;

interface WarehouseHistoryFiltersProps {
  filters: {
    type: {
      value: WarehouseOperationType | undefined;
      onChange: (value: WarehouseOperationType | undefined) => void;
    };
    dateRange: {
      value: { from: string; to: string } | null;
      onChange: (value: { from: string; to: string } | null) => void;
    };
  };
  onResetFilters: () => void;
}

export const WarehouseHistoryFilters: FC<WarehouseHistoryFiltersProps> = ({
  filters,
  onResetFilters,
}) => {
  const intl = useIntl();

  const typePlaceholder = intl.formatMessage({ id: 'warehouseHistory.filters.type' });
  const dateRangePlaceholder = intl.formatMessage({ id: 'warehouseHistory.filters.dateRange' });
  const typeOptions = [
    {
      label: intl.formatMessage({ id: 'warehouseHistory.filters.receipt' }),
      value: WarehouseOperationType.Receipt,
    },
    {
      label: intl.formatMessage({ id: 'warehouseHistory.filters.writeOff' }),
      value: WarehouseOperationType.WriteOff,
    },
    {
      label: intl.formatMessage({ id: 'warehouseHistory.filters.inventory' }),
      value: WarehouseOperationType.Inventory,
    },
  ];

  const rangePickerValue: [Dayjs | null, Dayjs | null] | null =
    filters.dateRange.value?.from && filters.dateRange.value?.to
      ? [dayjs(filters.dateRange.value.from), dayjs(filters.dateRange.value.to)]
      : null;

  const filtersBarItems: FiltersBarItem[] = [
    {
      key: 'type',
      width: 240,
      isActive: Boolean(filters.type.value),
      element: (
        <Select<WarehouseOperationType>
          value={filters.type.value}
          onChange={(value) => filters.type.onChange(value ?? undefined)}
          placeholder={typePlaceholder}
          options={typeOptions}
          style={{ width: '100%' }}
          showSearch={{ optionFilterProp: 'label' }}
          allowClear
        />
      ),
    },
    {
      key: 'date-range',
      width: 280,
      isActive: Boolean(filters.dateRange.value?.from && filters.dateRange.value?.to),
      element: (
        <RangePicker
          value={rangePickerValue}
          onChange={(dates) => {
            if (!dates || !dates[0] || !dates[1]) {
              filters.dateRange.onChange(null);

              return;
            }

            filters.dateRange.onChange({
              from: dates[0].format('YYYY-MM-DD'),
              to: dates[1].format('YYYY-MM-DD'),
            });
          }}
          placeholder={[dateRangePlaceholder, dateRangePlaceholder]}
          style={{ width: '100%' }}
        />
      ),
    },
  ];

  return <FiltersBar filters={filtersBarItems} onReset={onResetFilters} />;
};
