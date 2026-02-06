import React, { useEffect, useMemo } from 'react';
import type { FC } from 'react';
import { useSearchParams, useLocation } from 'react-router-dom';
import { Select, DatePicker } from 'antd';
import type { Dayjs } from 'dayjs';
import dayjs from 'dayjs';
import { FiltersBar, type FiltersBarItem } from '@/src/components';
import { NumberInput, ClientSelect } from '@/src/components';
import { PageContent } from '@/src/pages/crm/components/PageContent';
import { useCurrentClub } from '@/src/pages/crm/hooks';
import { PromoCodeActivationsTable } from './components/PromoCodeActivationsTable';
import { usePromoCodeActivations } from './hooks/usePromoCodeActivations';

const { RangePicker } = DatePicker;

/**
 * PromoCodeActivations module
 * Displays promo code activations log for organizations.
 */
export const PromoCodeActivations: FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const { clubId: _clubId } = useCurrentClub();
  const { activations, filters, updateFilters, resetFilters, uniquePromoCodes } =
    usePromoCodeActivations();

  // Обрабатываем promoCodeId из URL для установки фильтра по промокоду
  useEffect(() => {
    const promoCodeId = searchParams.get('promoCodeId');

    if (promoCodeId) {
      // Устанавливаем фильтр по промокоду
      updateFilters({ promoCodeId });
      // Удаляем promoCodeId из URL после установки фильтра
      searchParams.delete('promoCodeId');
      setSearchParams(searchParams, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.search]);

  const promoCodeOptions = useMemo(
    () =>
      uniquePromoCodes.map((promo) => ({
        label: promo.code,
        value: promo.id,
      })),
    [uniquePromoCodes]
  );

  const dateRangeValue: [Dayjs | null, Dayjs | null] | null = useMemo(() => {
    if (filters.dateFrom || filters.dateTo) {
      return [
        filters.dateFrom ? dayjs(filters.dateFrom) : null,
        filters.dateTo ? dayjs(filters.dateTo) : null,
      ];
    }

    return null;
  }, [filters.dateFrom, filters.dateTo]);

  const filtersBarItems: FiltersBarItem[] = useMemo(
    () => [
      {
        key: 'dateRange',
        width: 280,
        isActive: Boolean(filters.dateFrom || filters.dateTo),
        element: (
          <RangePicker
            value={dateRangeValue}
            onChange={(dates) => {
              if (!dates || !dates[0] || !dates[1]) {
                updateFilters({
                  dateFrom: undefined,
                  dateTo: undefined,
                });
              } else {
                updateFilters({
                  dateFrom: dates[0].format('YYYY-MM-DD'),
                  dateTo: dates[1].format('YYYY-MM-DD'),
                });
              }
            }}
            placeholder={['От', 'До']}
            style={{ width: '100%' }}
          />
        ),
      },
      {
        key: 'clientId',
        width: 200,
        isActive: Boolean(filters.clientId),
        element: (
          <ClientSelect
            value={filters.clientId || undefined}
            onChange={(value) => updateFilters({ clientId: value as string | null })}
            placeholder="Клиент"
            hideCreateClient={true}
            hideUnknownGuest={false}
            allowClear
            style={{ width: '100%' }}
          />
        ),
      },
      {
        key: 'promoCodeId',
        width: 200,
        isActive: Boolean(filters.promoCodeId),
        element: (
          <Select
            value={filters.promoCodeId}
            onChange={(value) => updateFilters({ promoCodeId: value as string | undefined })}
            placeholder="Все промокоды"
            options={promoCodeOptions}
            style={{ width: '100%' }}
            showSearch={{ optionFilterProp: 'label' }}
            allowClear
          />
        ),
      },
      {
        key: 'bonusAmount',
        width: 200,
        isActive: filters.bonusFrom !== undefined || filters.bonusTo !== undefined,
        element: (
          <NumberInput
            mode="range"
            minValue={filters.bonusFrom}
            maxValue={filters.bonusTo}
            onMinChange={(value) =>
              updateFilters({
                bonusFrom: value,
              })
            }
            onMaxChange={(value) =>
              updateFilters({
                bonusTo: value,
              })
            }
            minPlaceholder="От"
            maxPlaceholder="До"
            min={0}
          />
        ),
      },
    ],
    [filters, dateRangeValue, promoCodeOptions, updateFilters]
  );

  const filterBarContent = useMemo(
    () => <FiltersBar filters={filtersBarItems} onReset={resetFilters} />,
    [filtersBarItems, resetFilters]
  );

  return (
    <PageContent filters={filterBarContent}>
      <PromoCodeActivationsTable activations={activations} />
    </PageContent>
  );
};
