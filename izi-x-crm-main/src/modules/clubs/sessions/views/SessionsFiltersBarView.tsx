import React from 'react';
import type { FC } from 'react';
import { DatePicker } from 'antd';
import type { Dayjs } from 'dayjs';
import dayjs from 'dayjs';
import { useIntl } from 'react-intl';
import { FiltersBar, type FiltersBarItem } from '@/src/components';
import type { MessageKey } from '@/src/generated/messages';
import { SessionStatus } from '@graphql/generated/graphql';
import { ClientSelect, DeviceSelect } from '@/src/components';
import { LazyLoadSelect } from '@/src/components';
import type { useSessionList } from '../hooks/useSessionList';
import { getEnumOptions } from '@/src/components';

const { RangePicker } = DatePicker;

export interface SessionsFiltersBarViewProps {
  filters: ReturnType<typeof useSessionList>['filters'];
}
export const SessionsFiltersBarView: FC<SessionsFiltersBarViewProps> = ({ filters }) => {
  const intl = useIntl();
  const t = (id: MessageKey) => intl.formatMessage({ id });
  const statusOptions: Array<{ label: string; value: SessionStatus }> = getEnumOptions(
    intl,
    SessionStatus
  ).map((opt) => ({ value: opt.value, label: opt.label }));

  const dateRangeValue: [Dayjs | null, Dayjs | null] | null =
    filters.dateFrom.value || filters.dateTo.value
      ? [
          filters.dateFrom.value ? dayjs(filters.dateFrom.value) : null,
          filters.dateTo.value ? dayjs(filters.dateTo.value) : null,
        ]
      : null;

  const filtersBarItems: FiltersBarItem[] = [
    {
      key: 'status',
      width: 200,
      isActive: Boolean(filters.status.value),
      element: (
        <LazyLoadSelect
          value={filters.status.value ?? undefined}
          onChange={(value) => {
            filters.status.onChange((value as SessionStatus | undefined) ?? null);
          }}
          placeholder={t('sessions.filters.statusPlaceholder')}
          options={statusOptions}
          style={{ width: '100%' }}
          showSearch={{ optionFilterProp: 'label', filterOption: true }}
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
          placeholder={[
            t('sessions.filters.dateFromPlaceholder'),
            t('sessions.filters.dateToPlaceholder'),
          ]}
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
          placeholder={t('sessions.filters.clientPlaceholder')}
          hideCreateClient={true}
          hideUnknownGuest={false}
          allowClear
          style={{ width: '100%' }}
        />
      ),
    },
    {
      key: 'deviceIds',
      width: 200,
      isActive: filters.deviceIds.value.length > 0,
      element: (
        <DeviceSelect
          mode="multiple"
          value={filters.deviceIds.value}
          onChange={(value) => {
            filters.deviceIds.onChange(value as string[] | null);
          }}
          placeholder={t('sessions.filters.devicePlaceholder')}
          style={{ width: '100%' }}
          allowClear
          maxTagCount="responsive"
        />
      ),
    },
  ];

  return <FiltersBar filters={filtersBarItems} onReset={filters.onReset} />;
};
