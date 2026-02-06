import React, { useMemo } from 'react';
import type { FC } from 'react';
import { useIntl } from 'react-intl';
import { Select, DatePicker } from 'antd';
import type { Dayjs } from 'dayjs';
import dayjs from 'dayjs';
import { FiltersBar, type FiltersBarItem } from '@/src/components';
import { ClientSelect } from '@/src/components';
import { OrderStatus, OrderPaymentStatus } from '@graphql/generated/graphql';
import type { useOrderList } from '../hooks/useOrderList';
import type { MessageKey } from '@/src/generated/messages';
import { getEnumOptions } from '@/src/components';

const { RangePicker } = DatePicker;

export interface OrdersFiltersBarViewProps {
  filters: ReturnType<typeof useOrderList>['filters'];
}
export const OrdersFiltersBarView: FC<OrdersFiltersBarViewProps> = ({ filters }) => {
  const intl = useIntl();
  const t = (id: MessageKey) => intl.formatMessage({ id });

  const statusOptions = useMemo(() => {
    return getEnumOptions(intl, OrderStatus).map((opt) => ({ value: opt.value, label: opt.label }));
  }, [intl]);

  const paymentStatusOptions = useMemo(() => {
    return getEnumOptions(intl, OrderPaymentStatus).map((opt) => ({
      value: opt.value,
      label: opt.label,
    }));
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
            placeholder={t('orders.filters.statusPlaceholder')}
            options={statusOptions}
            style={{ width: '100%' }}
            showSearch={{ optionFilterProp: 'label' }}
            allowClear
          />
        ),
      },
      {
        key: 'paymentStatus',
        width: 200,
        isActive: Boolean(filters.paymentStatus.value),
        element: (
          <Select
            value={filters.paymentStatus.value}
            onChange={(value) => {
              filters.paymentStatus.onChange(value as OrderPaymentStatus | null);
            }}
            placeholder={t('orders.filters.paymentStatusPlaceholder')}
            options={paymentStatusOptions}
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
        key: 'playerId',
        width: 280,
        isActive: Boolean(filters.playerId.value),
        element: (
          <ClientSelect
            value={filters.playerId.value || undefined}
            onChange={(val) => filters.playerId.onChange(val as string | null)}
            placeholder={t('orders.filters.clientPlaceholder')}
            hideCreateClient={true}
            hideUnknownGuest={false}
            style={{ width: '100%' }}
            allowClear
          />
        ),
      },
    ];

    return items;
  }, [filters, statusOptions, paymentStatusOptions, dateRangeValue, intl, t]);

  return <FiltersBar filters={filtersBarItems} onReset={filters.onReset} />;
};
