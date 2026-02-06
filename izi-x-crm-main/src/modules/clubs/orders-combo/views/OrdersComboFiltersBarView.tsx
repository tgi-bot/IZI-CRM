import React, { useMemo } from 'react';
import type { FC } from 'react';
import { useIntl } from 'react-intl';
import { Select, DatePicker } from 'antd';
import type { Dayjs } from 'dayjs';
import dayjs from 'dayjs';
import { FiltersBar, type FiltersBarItem } from '@/src/components';
import { NumberInput, LazyLoadSelect, ClientSelect } from '@/src/components';
import { OrderStatus } from '@graphql/generated/graphql';
import type { useOrderComboList } from '../hooks/useOrderComboList';
import type { MessageKey } from '@/src/generated/messages';
import { getEnumOptions } from '@/src/components';

const { RangePicker } = DatePicker;

export interface OrdersComboFiltersBarViewProps {
  filters: ReturnType<typeof useOrderComboList>['filters'];
  loadCombosPage: ReturnType<typeof useOrderComboList>['loadCombosPage'];
  loadComboOne: ReturnType<typeof useOrderComboList>['loadComboOne'];
}
export const OrdersComboFiltersBarView: FC<OrdersComboFiltersBarViewProps> = ({
  filters,
  loadCombosPage,
  loadComboOne,
}) => {
  const intl = useIntl();
  const t = (id: MessageKey) => intl.formatMessage({ id });

  const statusOptions = useMemo(() => {
    return getEnumOptions(intl, OrderStatus).map((opt) => ({ value: opt.value, label: opt.label }));
  }, [intl]);

  const dateRangeValue: [Dayjs | null, Dayjs | null] | null = useMemo(() => {
    if (filters.dateFrom.value || filters.dateTo.value) {
      return [
        filters.dateFrom.value ? dayjs(filters.dateFrom.value) : null,
        filters.dateTo.value ? dayjs(filters.dateTo.value) : null,
      ];
    }

    return null;
  }, [filters.dateFrom.value, filters.dateTo.value]);

  const filtersBarItems = useMemo((): FiltersBarItem[] => {
    const items: FiltersBarItem[] = [
      {
        key: 'status',
        width: 200,
        isActive: Boolean(filters.status.value),
        element: (
          <Select
            value={filters.status.value}
            onChange={(value) => {
              filters.status.onChange(value as OrderStatus | null);
            }}
            placeholder={t('playersCombos.filters.statusPlaceholder')}
            options={statusOptions}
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

                return;
              }

              filters.dateFrom.onChange(dates[0].format('YYYY-MM-DD'));
              filters.dateTo.onChange(dates[1].format('YYYY-MM-DD'));
            }}
            placeholder={[t('formFields.from'), t('formFields.to')]}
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
            onChange={(val) => filters.playerId.onChange(val as string | null)}
            placeholder={t('playersCombos.filters.clientPlaceholder')}
            hideCreateClient={true}
            hideUnknownGuest={false}
            style={{ width: '100%' }}
            allowClear
          />
        ),
      },
      {
        key: 'comboId',
        width: 280,
        isActive: Boolean(filters.comboId.value),
        element: (
          <LazyLoadSelect
            value={filters.comboId.value}
            onChange={(value) => filters.comboId.onChange(value as string | null)}
            placeholder={t('playersCombos.filters.comboPlaceholder')}
            maxTagCount="responsive"
            style={{ width: '100%' }}
            loadPage={loadCombosPage}
            loadOne={loadComboOne}
            allowClear
          />
        ),
      },
      {
        key: 'price',
        width: 200,
        isActive:
          (filters.priceFrom.value !== null && filters.priceFrom.value !== undefined) ||
          (filters.priceTo.value !== null && filters.priceTo.value !== undefined),
        label: t('playersCombos.table.columns.price'),
        element: (
          <NumberInput
            mode="range"
            minValue={filters.priceFrom.value ?? undefined}
            maxValue={filters.priceTo.value ?? undefined}
            onMinChange={(value) => filters.priceFrom.onChange(value)}
            onMaxChange={(value) => filters.priceTo.onChange(value)}
            minPlaceholder={t('playersCombos.filters.priceFromPlaceholder')}
            maxPlaceholder={t('playersCombos.filters.priceToPlaceholder')}
            min={0}
            max={2147483647}
          />
        ),
      },
    ];

    return items;
  }, [filters, statusOptions, dateRangeValue, loadCombosPage, loadComboOne, intl, t]);

  return <FiltersBar filters={filtersBarItems} onReset={filters.onReset} />;
};
