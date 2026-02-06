import React, { useMemo } from 'react';
import type { FC } from 'react';
import { useIntl } from 'react-intl';
import { Select, DatePicker } from 'antd';
import type { Dayjs } from 'dayjs';
import dayjs from 'dayjs';
import { FiltersBar, type FiltersBarItem } from '@/src/components';
import { NumberInput, LazyLoadSelect, ClientSelect } from '@/src/components';
import {
  TransactionType,
  ChargeSubject,
  TransactionDirection,
  AccountType,
} from '@graphql/generated/graphql';
import type { PaymentTypeKind } from '../utils/getPaymentTypeKind';
import type { useTransactionList } from '../hooks/useTransactionList';
import type { MessageKey } from '@/src/generated/messages';
import { getEnumOptions, getTransactionFieldsForType } from '@/src/components';
import { getTransactionDisplayTypeLabelKey } from '../utils/transactionDisplayType';
import { toApiTransactionType } from '../hooks/useTransactionList';

const { RangePicker } = DatePicker;

export interface TransactionsFiltersBarViewProps {
  filters: ReturnType<typeof useTransactionList>['filters'];
  loadTagOne: ReturnType<typeof useTransactionList>['loadTagOne'];
  loadTagsPage: ReturnType<typeof useTransactionList>['loadTagsPage'];
}
export const TransactionsFiltersBarView: FC<TransactionsFiltersBarViewProps> = ({
  filters,
  loadTagOne,
  loadTagsPage,
}) => {
  const intl = useIntl();
  const t = (id: MessageKey) => intl.formatMessage({ id });

  const typeOptions = useMemo(() => {
    const items: Array<{ value: TransactionType | 'refundCash'; labelKey: string }> = [
      { value: TransactionType.TopUp, labelKey: getTransactionDisplayTypeLabelKey('topUp') },
      { value: TransactionType.Adjustment, labelKey: getTransactionDisplayTypeLabelKey('adjustment') },
      { value: TransactionType.Charge, labelKey: getTransactionDisplayTypeLabelKey('charge') },
      { value: TransactionType.Refund, labelKey: getTransactionDisplayTypeLabelKey('refundReversal') },
      { value: 'refundCash', labelKey: getTransactionDisplayTypeLabelKey('refundCash') },
    ];

    return items.map((opt) => ({
      value: opt.value,
      label: t(opt.labelKey as MessageKey),
    }));
  }, [intl, t]);
  const directionOptions = getEnumOptions(intl, TransactionDirection).map((opt) => ({
    value: opt.value,
    label: opt.label,
  }));
  const accountTypeOptions = getEnumOptions(intl, AccountType).map((opt) => ({
    value: opt.value,
    label: opt.label,
  }));

  const paymentTypeOptions = useMemo(
    (): Array<{ value: PaymentTypeKind; label: string }> => [
      { value: 'cash', label: t('transactions.paymentType.cash') },
      { value: 'card', label: t('transactions.paymentType.card') },
      { value: 'app', label: t('transactions.paymentType.app') },
    ],
    [t]
  );

  const subjectOptions = useMemo(() => {
    const allOptions = getEnumOptions(intl, ChargeSubject).map((opt) => ({
      value: opt.value,
      label: opt.label,
    }));

    return allOptions.filter(
      (opt) =>
        opt.value === ChargeSubject.Game ||
        opt.value === ChargeSubject.Bar ||
        opt.value === ChargeSubject.Combo
    );
  }, [intl]);

  const visibleFilters = useMemo(() => {
    return getTransactionFieldsForType(toApiTransactionType(filters.type.value) ?? null);
  }, [filters.type.value]);

  const showAccountTypeFilter = visibleFilters.includes('accountType');
  const showSubjectFilter = visibleFilters.includes('subject');
  const showDirectionFilter = visibleFilters.includes('direction');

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
    const items: FiltersBarItem[] = [];

    items.push({
      key: 'direction',
      width: 200,
      isActive: Boolean(filters.direction.value),
      element: (
        <Select
          value={filters.direction.value}
          onChange={(value) => filters.direction.onChange(value as TransactionDirection | null)}
          placeholder={t('transactions.filters.directionPlaceholder')}
          options={directionOptions}
          style={{ width: '100%' }}
          showSearch={{ optionFilterProp: 'label' }}
          allowClear
          disabled={!showDirectionFilter}
        />
      ),
    });

    items.push({
      key: 'type',
      width: 200,
      isActive: Boolean(filters.type.value),
      element: (
        <Select
          value={filters.type.value}
          onChange={(value) => {
            filters.type.onChange(value as TransactionType | 'refundCash' | null);
          }}
          placeholder={t('transactions.filters.typePlaceholder')}
          options={typeOptions}
          style={{ width: '100%' }}
          showSearch={{ optionFilterProp: 'label' }}
          allowClear
        />
      ),
    });

    items.push({
      key: 'paymentType',
      width: 200,
      isActive: Boolean(filters.paymentType?.value),
      element: (
        <Select
          value={filters.paymentType?.value ?? undefined}
          onChange={(value) =>
            filters.paymentType?.onChange((value as PaymentTypeKind | null) ?? null)
          }
          placeholder={t('transactions.filters.paymentTypePlaceholder')}
          options={paymentTypeOptions}
          style={{ width: '100%' }}
          showSearch={{ optionFilterProp: 'label' }}
          allowClear
        />
      ),
    });

    items.push({
      key: 'accountType',
      width: 200,
      isActive: Boolean(filters.accountType?.value),
      element: (
        <Select
          value={filters.accountType?.value}
          onChange={(value) =>
            filters.accountType?.onChange(value as AccountType.Gaming | AccountType.Bonus | null)
          }
          placeholder={t('transactions.filters.accountTypePlaceholder')}
          options={accountTypeOptions}
          style={{ width: '100%' }}
          showSearch={{ optionFilterProp: 'label' }}
          allowClear
          disabled={!showAccountTypeFilter}
        />
      ),
    });

    if (showSubjectFilter) {
      items.push({
        key: 'subject',
        width: 200,
        isActive: Boolean(filters.subject.value),
        element: (
          <Select
            value={filters.subject.value}
            onChange={(value) => filters.subject.onChange(value as ChargeSubject | null)}
            placeholder={t('transactions.filters.subjectPlaceholder')}
            options={subjectOptions}
            style={{ width: '100%' }}
            showSearch={{ optionFilterProp: 'label' }}
            allowClear
          />
        ),
      });
    }

    items.push(
      {
        key: 'tagIds',
        width: 200,
        isActive: filters.tagIds.value.length > 0,
        element: (
          <LazyLoadSelect
            mode="multiple"
            value={filters.tagIds.value}
            onChange={filters.tagIds.onChange}
            placeholder={t('transactions.filters.tagsPlaceholder')}
            maxTagCount="responsive"
            style={{ width: '100%' }}
            loadPage={loadTagsPage}
            loadOne={loadTagOne}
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
            placeholder={t('transactions.filters.clientPlaceholder')}
            hideCreateClient={true}
            hideUnknownGuest={false}
            style={{ width: '100%' }}
            allowClear
          />
        ),
      },
      {
        key: 'amount',
        width: 200,
        isActive:
          (filters.amountFrom.value !== null && filters.amountFrom.value !== undefined) ||
          (filters.amountTo.value !== null && filters.amountTo.value !== undefined),
        label: t('transactions.table.columns.amount'),
        element: (
          <NumberInput
            mode="range"
            minValue={filters.amountFrom.value ?? undefined}
            maxValue={filters.amountTo.value ?? undefined}
            onMinChange={(value) => filters.amountFrom.onChange(value)}
            onMaxChange={(value) => filters.amountTo.onChange(value)}
            minPlaceholder={t('transactions.filters.amountFromPlaceholder')}
            maxPlaceholder={t('transactions.filters.amountToPlaceholder')}
            min={0}
            max={2147483647}
          />
        ),
      }
    );

    return items;
  }, [
    filters,
    typeOptions,
    subjectOptions,
    directionOptions,
    accountTypeOptions,
    paymentTypeOptions,
    loadTagsPage,
    showAccountTypeFilter,
    showSubjectFilter,
    showDirectionFilter,
    dateRangeValue,
    intl,
    t,
  ]);

  return <FiltersBar filters={filtersBarItems} onReset={filters.onReset} />;
};
