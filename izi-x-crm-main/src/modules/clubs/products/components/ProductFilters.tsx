import React, { useMemo } from 'react';
import type { FC } from 'react';
import { useIntl } from 'react-intl';
import { Select } from 'antd';
import { FiltersBar, type FiltersBarItem } from '@/src/components';
import { Button } from '@/src/components';
import { ProductCategoriesSelect } from '@/src/components';
import type { useProductList } from '../hooks/useProductList';
import { getEnumOptions } from '@/src/components';
import { PurchaseChannel } from '@graphql/generated/graphql';

export interface ProductFiltersProps {
  clubId: string;
  filters: ReturnType<typeof useProductList>['filters'];
}
export const ProductFilters: FC<ProductFiltersProps> = ({ clubId, filters }) => {
  const intl = useIntl();

  const channelOptions = useMemo(
    () =>
      getEnumOptions(intl, PurchaseChannel).map((opt) => ({ label: opt.label, value: opt.value })),
    [intl]
  );

  const filtersBarItems = useMemo((): FiltersBarItem[] => {
    const items: FiltersBarItem[] = [
      {
        key: 'categories',
        isActive: filters.categoryIds.value.length > 0,
        element: (
          <ProductCategoriesSelect
            mode="multiple"
            clubId={clubId}
            isDeleted={false}
            value={filters.categoryIds.value}
            onChange={filters.categoryIds.onChange}
            placeholder={intl.formatMessage({ id: 'products.filters.categoryPlaceholder' })}
            maxTagCount="responsive"
            style={{ width: '100%' }}
          />
        ),
      },
      {
        key: 'channels',
        isActive: filters.channels.value.length > 0,
        element: (
          <Select
            mode="multiple"
            value={filters.channels.value}
            onChange={filters.channels.onChange}
            placeholder={intl.formatMessage({ id: 'products.filters.channelPlaceholder' })}
            options={channelOptions}
            maxTagCount="responsive"
            allowClear
            style={{ width: '100%' }}
          />
        ),
      },
    ];

    if (filters.inventoryView.value === 'active') {
      items.push({
        key: 'showLowStockOnly',
        isActive: filters.showLowStockOnly.value,
        width: 'auto',
        element: (
          <Button
            variant="outline"
            onClick={() => filters.showLowStockOnly.onChange(!filters.showLowStockOnly.value)}
            className={
              filters.showLowStockOnly.value ? 'bg-accent border-primary text-primary' : undefined
            }
          >
            {intl.formatMessage({ id: 'products.filters.lowStock' })}
          </Button>
        ),
      });
    }

    return items;
  }, [filters, channelOptions, intl, clubId]);

  return (
    <FiltersBar
      search={{
        value: filters.search.value,
        onChange: filters.search.onChange,
        placeholder: intl.formatMessage({ id: 'products.filters.searchPlaceholder' }),
      }}
      filters={filtersBarItems}
      onReset={filters.onReset}
    />
  );
};
