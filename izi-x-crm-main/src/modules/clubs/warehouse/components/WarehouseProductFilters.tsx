import React from 'react';
import type { FC } from 'react';
import { useIntl } from 'react-intl';
import { FiltersBar, type FiltersBarItem } from '@/src/components';
import { ProductCategoriesSelect } from '@/src/components';
import type { useWarehouseProducts } from '../hooks/useWarehouseProducts';

export interface WarehouseProductFiltersProps {
  clubId: string;
  filters: ReturnType<typeof useWarehouseProducts>['filters'];
}
export const WarehouseProductFilters: FC<WarehouseProductFiltersProps> = ({ clubId, filters }) => {
  const intl = useIntl();

  const filtersBarItems: FiltersBarItem[] = [
    {
      key: 'categories',
      width: 280,
      isActive: filters.categoryIds.value.length > 0,
      element: (
        <ProductCategoriesSelect
          mode="multiple"
          clubId={clubId}
          isDeleted={false}
          value={filters.categoryIds.value}
          onChange={filters.categoryIds.onChange}
          placeholder={intl.formatMessage({ id: 'warehouse.products.filters.categories' })}
          maxTagCount="responsive"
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
        placeholder: intl.formatMessage({ id: 'warehouse.products.search.placeholder' }),
      }}
      filters={filtersBarItems}
      onReset={filters.onReset}
    />
  );
};
