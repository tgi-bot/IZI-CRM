import React, { useMemo } from 'react';
import type { FC } from 'react';
import { Select, DatePicker } from 'antd';
import type { Dayjs } from 'dayjs';
import dayjs from 'dayjs';
import { FiltersBar, type FiltersBarItem } from '@/src/components';
import type { MockAuditLogFilters } from '../mocks';
import { mockAuditLogs } from '../mocks/mockAuditLogs';

const { RangePicker } = DatePicker;

// Get filter options from mock data
const getFilterOptions = () => {
  const users = Array.from(
    new Set(mockAuditLogs.map((log) => log.user?.name).filter(Boolean))
  ) as string[];
  const operations = Array.from(new Set(mockAuditLogs.map((log) => log.operationDisplayName)));
  const clubs = Array.from(
    new Set(mockAuditLogs.map((log) => log.clubName).filter(Boolean))
  ) as string[];

  return { users, operations, clubs };
};

interface AuditLogFiltersBarViewProps {
  filters: MockAuditLogFilters;
  onFiltersChange: (patch: Partial<MockAuditLogFilters>) => void;
  onReset: () => void;
  hasActiveFilters: boolean;
}

export const AuditLogFiltersBarView: FC<AuditLogFiltersBarViewProps> = ({
  filters,
  onFiltersChange,
  onReset,
}) => {
  const filterOptions = getFilterOptions();

  const dateRangeValue: [Dayjs | null, Dayjs | null] | null = useMemo(() => {
    if (filters.dateStart || filters.dateEnd) {
      return [
        filters.dateStart ? dayjs(filters.dateStart) : null,
        filters.dateEnd ? dayjs(filters.dateEnd) : null,
      ];
    }

    return null;
  }, [filters.dateStart, filters.dateEnd]);

  const filtersBarItems: FiltersBarItem[] = [
    {
      key: 'dateRange',
      width: 280,
      isActive: Boolean(filters.dateStart || filters.dateEnd),
      element: (
        <RangePicker
          value={dateRangeValue}
          onChange={(dates) => {
            if (!dates || !dates[0] || !dates[1]) {
              onFiltersChange({
                dateStart: undefined,
                dateEnd: undefined,
              });
            } else {
              onFiltersChange({
                dateStart: dates[0].format('YYYY-MM-DD'),
                dateEnd: dates[1].format('YYYY-MM-DD'),
              });
            }
          }}
          placeholder={['Дата', 'Дата']}
          style={{ width: '100%' }}
        />
      ),
    },
    {
      key: 'userNames',
      width: 200,
      isActive: (filters.userNames?.length ?? 0) > 0,
      element: (
        <Select
          mode="multiple"
          value={filters.userNames || []}
          onChange={(value) =>
            onFiltersChange({
              userNames: value as string[] | undefined,
            })
          }
          placeholder="Пользователи"
          options={filterOptions.users.map((opt) => ({ label: opt, value: opt }))}
          maxTagCount="responsive"
          style={{ width: '100%' }}
          showSearch={{ optionFilterProp: 'label' }}
        />
      ),
    },
    {
      key: 'operationNames',
      width: 200,
      isActive: (filters.operationNames?.length ?? 0) > 0,
      element: (
        <Select
          mode="multiple"
          value={filters.operationNames || []}
          onChange={(value) =>
            onFiltersChange({
              operationNames: value as string[] | undefined,
            })
          }
          placeholder="Операции"
          options={filterOptions.operations.map((opt) => ({ label: opt, value: opt }))}
          maxTagCount="responsive"
          style={{ width: '100%' }}
          showSearch={{ optionFilterProp: 'label' }}
        />
      ),
    },
    {
      key: 'clubNames',
      width: 200,
      isActive: (filters.clubNames?.length ?? 0) > 0,
      element: (
        <Select
          mode="multiple"
          value={filters.clubNames || []}
          onChange={(value) =>
            onFiltersChange({
              clubNames: value as string[] | undefined,
            })
          }
          placeholder="Клубы"
          options={filterOptions.clubs.map((opt) => ({ label: opt, value: opt }))}
          maxTagCount="responsive"
          style={{ width: '100%' }}
          showSearch={{ optionFilterProp: 'label' }}
        />
      ),
    },
  ];

  return <FiltersBar filters={filtersBarItems} onReset={onReset} />;
};
