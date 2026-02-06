import React, { useMemo } from 'react';
import type { FC } from 'react';
import { useIntl } from 'react-intl';
import { DatePicker } from 'antd';
import type { Dayjs } from 'dayjs';
import dayjs from 'dayjs';
import { FiltersBar, type FiltersBarItem } from '@/src/components';
import { NumberInput, LazyLoadSelect } from '@/src/components';
import type { usePlayerList } from '../hooks/usePlayerList';
import type { MessageKey } from '@/src/generated/messages';

const { RangePicker } = DatePicker;

export interface PlayersFiltersBarViewProps {
  filters: ReturnType<typeof usePlayerList>['filters'];
  loadGroupsPage: ReturnType<typeof usePlayerList>['loadGroupsPage'];
  loadGroupOne: ReturnType<typeof usePlayerList>['loadGroupOne'];
}
export const PlayersFiltersBarView: FC<PlayersFiltersBarViewProps> = ({
  filters,
  loadGroupsPage,
  loadGroupOne,
}) => {
  const intl = useIntl();
  const t = (id: MessageKey) => intl.formatMessage({ id });

  const registeredAtRangeValue: [Dayjs | null, Dayjs | null] | null = useMemo(() => {
    if (filters.registeredAtFrom.value || filters.registeredAtTo.value) {
      return [
        filters.registeredAtFrom.value ? dayjs(filters.registeredAtFrom.value) : null,
        filters.registeredAtTo.value ? dayjs(filters.registeredAtTo.value) : null,
      ];
    }

    return null;
  }, [filters.registeredAtFrom.value, filters.registeredAtTo.value]);

  const lastVisitAtRangeValue: [Dayjs | null, Dayjs | null] | null = useMemo(() => {
    if (filters.lastVisitAtFrom.value || filters.lastVisitAtTo.value) {
      return [
        filters.lastVisitAtFrom.value ? dayjs(filters.lastVisitAtFrom.value) : null,
        filters.lastVisitAtTo.value ? dayjs(filters.lastVisitAtTo.value) : null,
      ];
    }

    return null;
  }, [filters.lastVisitAtFrom.value, filters.lastVisitAtTo.value]);

  const filtersBarItems = useMemo((): FiltersBarItem[] => {
    const items: FiltersBarItem[] = [
      {
        key: 'groupIds',
        width: 250,
        isActive: filters.groupIds.value.length > 0,
        element: (
          <LazyLoadSelect
            mode="multiple"
            value={filters.groupIds.value}
            onChange={filters.groupIds.onChange}
            placeholder={t('players.filters.groupsPlaceholder')}
            maxTagCount="responsive"
            style={{ width: '100%' }}
            loadPage={loadGroupsPage}
            loadOne={loadGroupOne}
          />
        ),
      },
      {
        key: 'registeredAt',
        width: 280,
        isActive: Boolean(filters.registeredAtFrom.value || filters.registeredAtTo.value),
        label: t('players.table.columns.registeredAt'),
        element: (
          <RangePicker
            value={registeredAtRangeValue}
            onChange={(dates) => {
              if (!dates || !dates[0] || !dates[1]) {
                filters.registeredAtFrom.onChange(null);
                filters.registeredAtTo.onChange(null);

                return;
              }

              filters.registeredAtFrom.onChange(dates[0].format('YYYY-MM-DD'));
              filters.registeredAtTo.onChange(dates[1].format('YYYY-MM-DD'));
            }}
            placeholder={[t('formFields.from'), t('formFields.to')]}
            style={{ width: '100%' }}
          />
        ),
      },
      {
        key: 'lastVisitAt',
        width: 280,
        isActive: Boolean(filters.lastVisitAtFrom.value || filters.lastVisitAtTo.value),
        label: t('players.table.columns.lastVisitAt'),
        element: (
          <RangePicker
            value={lastVisitAtRangeValue}
            onChange={(dates) => {
              if (!dates || !dates[0] || !dates[1]) {
                filters.lastVisitAtFrom.onChange(null);
                filters.lastVisitAtTo.onChange(null);

                return;
              }

              filters.lastVisitAtFrom.onChange(dates[0].format('YYYY-MM-DD'));
              filters.lastVisitAtTo.onChange(dates[1].format('YYYY-MM-DD'));
            }}
            placeholder={[t('formFields.from'), t('formFields.to')]}
            style={{ width: '100%' }}
          />
        ),
      },
      {
        key: 'gamingBalance',
        width: 200,
        isActive:
          (filters.gamingBalanceFrom.value !== null &&
            filters.gamingBalanceFrom.value !== undefined) ||
          (filters.gamingBalanceTo.value !== null && filters.gamingBalanceTo.value !== undefined),
        label: t('players.table.columns.gamingBalance'),
        element: (
          <NumberInput
            mode="range"
            minValue={filters.gamingBalanceFrom.value ?? undefined}
            maxValue={filters.gamingBalanceTo.value ?? undefined}
            onMinChange={(value) => filters.gamingBalanceFrom.onChange(value)}
            onMaxChange={(value) => filters.gamingBalanceTo.onChange(value)}
            minPlaceholder={t('players.filters.gamingBalanceFromPlaceholder')}
            maxPlaceholder={t('players.filters.gamingBalanceToPlaceholder')}
            min={0}
            max={2147483647}
          />
        ),
      },
      {
        key: 'bonusBalance',
        width: 200,
        isActive:
          (filters.bonusBalanceFrom.value !== null &&
            filters.bonusBalanceFrom.value !== undefined) ||
          (filters.bonusBalanceTo.value !== null && filters.bonusBalanceTo.value !== undefined),
        label: t('players.table.columns.bonusBalance'),
        element: (
          <NumberInput
            mode="range"
            minValue={filters.bonusBalanceFrom.value ?? undefined}
            maxValue={filters.bonusBalanceTo.value ?? undefined}
            onMinChange={(value) => filters.bonusBalanceFrom.onChange(value)}
            onMaxChange={(value) => filters.bonusBalanceTo.onChange(value)}
            minPlaceholder={t('players.filters.bonusBalanceFromPlaceholder')}
            maxPlaceholder={t('players.filters.bonusBalanceToPlaceholder')}
            min={0}
            max={2147483647}
          />
        ),
      },
      {
        key: 'totalPlayTimeMinutes',
        width: 200,
        isActive:
          (filters.totalPlayTimeMinutesFrom.value !== null &&
            filters.totalPlayTimeMinutesFrom.value !== undefined) ||
          (filters.totalPlayTimeMinutesTo.value !== null &&
            filters.totalPlayTimeMinutesTo.value !== undefined),
        label: t('players.table.columns.totalPlayTime'),
        element: (
          <NumberInput
            mode="range"
            minValue={filters.totalPlayTimeMinutesFrom.value ?? undefined}
            maxValue={filters.totalPlayTimeMinutesTo.value ?? undefined}
            onMinChange={(value) => filters.totalPlayTimeMinutesFrom.onChange(value)}
            onMaxChange={(value) => filters.totalPlayTimeMinutesTo.onChange(value)}
            minPlaceholder={t('players.filters.totalPlayTimeFromPlaceholder')}
            maxPlaceholder={t('players.filters.totalPlayTimeToPlaceholder')}
            min={0}
            max={2147483647}
          />
        ),
      },
      {
        key: 'totalSpent',
        width: 200,
        isActive:
          (filters.totalSpentFrom.value !== null && filters.totalSpentFrom.value !== undefined) ||
          (filters.totalSpentTo.value !== null && filters.totalSpentTo.value !== undefined),
        label: t('players.table.columns.totalSpent'),
        element: (
          <NumberInput
            mode="range"
            minValue={filters.totalSpentFrom.value ?? undefined}
            maxValue={filters.totalSpentTo.value ?? undefined}
            onMinChange={(value) => filters.totalSpentFrom.onChange(value)}
            onMaxChange={(value) => filters.totalSpentTo.onChange(value)}
            minPlaceholder={t('players.filters.totalSpentFromPlaceholder')}
            maxPlaceholder={t('players.filters.totalSpentToPlaceholder')}
            min={0}
            max={2147483647}
          />
        ),
      },
    ];

    return items;
  }, [filters, loadGroupsPage, registeredAtRangeValue, lastVisitAtRangeValue, intl, t]);

  return (
    <FiltersBar
      search={{
        value: filters.search.value,
        onChange: filters.search.onChange,
        placeholder: t('players.filters.searchPlaceholder'),
      }}
      filters={filtersBarItems}
      onReset={filters.onReset}
    />
  );
};
