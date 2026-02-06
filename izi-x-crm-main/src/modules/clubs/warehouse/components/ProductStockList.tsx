import React from 'react';
import type { FC } from 'react';
import { Tag, Archive } from 'lucide-react';
import { Pagination } from 'antd';
import { useIntl } from 'react-intl';
import type { WarehouseProductFieldsFragment } from '@graphql/generated/graphql';
import { EmptyState } from '@/src/components';
import { ProductStockCard } from './ProductStockCard';
import { groupProductsByCategoryWithUncategorized } from '../utils/warehouseUtils';

interface ProductStockListProps {
  products: WarehouseProductFieldsFragment[];
  pagination: {
    page: number;
    limit: number;
    totalPages: number;
    total: number;
    hasMore: boolean;
  };
  loading?: boolean;
  onPageChange: (page: number) => void;
  items: Record<string, number>;
  setItemQuantity: (productId: string, quantity: number | undefined) => void;
  maxQuantity?: (product: WarehouseProductFieldsFragment) => number | undefined;
  disabled?: boolean;
}

export const ProductStockList: FC<ProductStockListProps> = ({
  products,
  pagination,
  loading = false,
  onPageChange,
  items,
  setItemQuantity,
  maxQuantity,
  disabled = false,
}) => {
  const intl = useIntl();
  const sections = groupProductsByCategoryWithUncategorized(products);

  return (
    <div className="space-y-4 h-full">
      {sections.length === 0 ? (
        <EmptyState
          icon={Archive}
          title={intl.formatMessage({ id: 'warehouse.products.empty.title' })}
          description={intl.formatMessage({ id: 'warehouse.products.empty.description' })}
        />
      ) : (
        <div className="space-y-4">
          {sections.map((section) => (
            <div key={section.id} className="space-y-3">
              <div className="flex items-center gap-2">
                <Tag size={12} className="text-primary" />
                <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  {section.name === 'no-category'
                    ? intl.formatMessage({ id: 'warehouse.products.category.uncategorized' })
                    : section.name}
                </h4>
                <div className="h-px flex-1 bg-border" />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {section.products.map((product) => (
                  <ProductStockCard
                    key={product.id}
                    product={product}
                    value={items[product.id]}
                    onChange={(value) => setItemQuantity(product.id, value)}
                    max={maxQuantity ? maxQuantity(product) : undefined}
                    disabled={disabled}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {!loading && pagination.total > pagination.limit && (
        <div className="flex justify-center pb-4">
          <Pagination
            current={pagination.page}
            total={pagination.total}
            pageSize={pagination.limit}
            onChange={onPageChange}
            showSizeChanger={false}
            showTotal={(total, range) =>
              intl.formatMessage(
                { id: 'warehouse.products.pagination.total' },
                { from: range[0], to: range[1], total }
              )
            }
          />
        </div>
      )}
    </div>
  );
};
