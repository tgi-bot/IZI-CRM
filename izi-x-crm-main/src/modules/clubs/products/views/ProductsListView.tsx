import React, { useMemo } from 'react';
import type { ReactNode } from 'react';
import { useIntl } from 'react-intl';
import {
  Package,
  Archive,
  RotateCcw,
  AlertTriangle,
  Tag as TagIcon,
  LucideIcon,
  Loader2,
  Eye,
} from 'lucide-react';
import type {
  ProductFieldsFragment,
  ProductCategoryFieldsFragment,
} from '@graphql/generated/graphql';
import type { MessageKey } from '@/src/generated/messages';
import { Button, StackList, StackListItem, EmptyState } from '@/src/components';
import { Tag, Pagination } from 'antd';
import { useNavStack } from '@/src/core';
import { EntityType } from '@/src/core';
import { useCurrencyConverters } from '@/src/pages/crm/hooks';
import { PurchaseChannel } from '@graphql/generated/graphql';
import { formatEnumLabel, getEnumIcon, uniqueEnumValues } from '@/src/components';

export interface ProductsListViewProps {
  products: ProductFieldsFragment[];
  categories: ProductCategoryFieldsFragment[];
  inventoryView: 'active' | 'archive';
  onEdit: (product: ProductFieldsFragment) => void;
  onToggleArchive: (product: ProductFieldsFragment) => void;
  onReorder?: (categoryId: string, fromIndex: number, toIndex: number) => void;
  isReordering?: boolean;
  displayLocationOptions?: Array<{
    id: string;
    label: string;
    icon: LucideIcon;
  }>;
  hasActiveFilters?: boolean;
  currency?: string | null;
  setInventoryView?: (view: 'active' | 'archive') => void;
  archivingProductId?: string | null;
  pagination?: {
    page: number;
    limit: number;
    totalPages: number;
    total: number;
    hasMore: boolean;
  };
  onPageChange?: (page: number) => void;
  onPageSizeChange?: (pageSize: number) => void;
}
export function ProductsListView(props: ProductsListViewProps): ReactNode {
  const intl = useIntl();
  const { push } = useNavStack();
  const t = (id: MessageKey) => intl.formatMessage({ id });
  const { formatMinor, formatMajor } = useCurrencyConverters();
  const formatMoney = (value: Parameters<typeof formatMinor>[0] | number): string =>
    typeof value === 'number' ? formatMajor(value) : formatMinor(value);
  const getCategoryName = (categoryId: string) => {
    return props.categories.find((c) => c.id === categoryId)?.name || t('products.list.emptyTitle');
  };

  const handleProductCardClick = (productId: string) => {
    push(EntityType.PRODUCT, { id: productId });
  };

  const productsByCategory = useMemo(() => {
    const result = props.categories.reduce(
      (acc, category) => {
        const catProducts = props.products
          .filter((p) => p.categoryId === category.id)
          .sort((a, b) => {
            if (a.sortOrder < b.sortOrder) return -1;
            if (a.sortOrder > b.sortOrder) return 1;

            return 0;
          });

        if (catProducts.length > 0) {
          acc.push({ category, products: catProducts });
        }

        return acc;
      },
      [] as Array<{ category: ProductCategoryFieldsFragment; products: ProductFieldsFragment[] }>
    );
    const productsWithoutCategory = props.products
      .filter((p) => {
        const hasNoCategoryId = !p.categoryId || p.categoryId === '';
        const categoryExists = props.categories.some((c) => c.id === p.categoryId);

        return hasNoCategoryId || !categoryExists;
      })
      .sort((a, b) => {
        if (a.sortOrder < b.sortOrder) return -1;
        if (a.sortOrder > b.sortOrder) return 1;

        return 0;
      });

    if (productsWithoutCategory.length > 0) {
      result.push({
        category: {
          id: 'no-category',
          name: t('products.list.emptyTitle'),
        } as ProductCategoryFieldsFragment,
        products: productsWithoutCategory,
      });
    }

    return result;
  }, [props.products, props.categories, props.inventoryView, t]);
  const hasFilteredProducts = productsByCategory.length > 0;

  if (!hasFilteredProducts) {
    if (props.inventoryView === 'archive') {
      return (
        <div className="border rounded-2xl p-16 text-center bg-card border-border">
          <div className="flex flex-col items-center gap-4 opacity-30">
            <Package size={48} className="text-muted-foreground" />
            <p className="text-sm font-bold uppercase tracking-widest text-muted-foreground">
              {t('products.list.emptyArchive')}
            </p>
          </div>
        </div>
      );
    }

    return (
      <EmptyState
        icon={Package}
        title={t('products.list.emptyTitle')}
        description={
          props.hasActiveFilters
            ? t('products.list.emptyDescriptionWithFilters')
            : t('products.list.emptyDescription')
        }
      />
    );
  }

  return (
    <div className="space-y-8">
      {productsByCategory.map(({ category, products: catProducts }) => {
        const handleReorder = (fromIndex: number, toIndex: number) => {
          props.onReorder?.(category.id, fromIndex, toIndex);
        };

        return (
          <div key={category.id} className="space-y-4">
            <div className="flex items-center gap-3 px-2">
              <TagIcon size={14} className="text-primary" />
              <h3 className="text-sm font-bold uppercase tracking-widest text-primary">
                {category.name}
              </h3>
              <div className="h-px flex-1 bg-border" />
            </div>
            <StackList
              items={props.onReorder ? catProducts : undefined}
              onReorderWithIndexes={props.onReorder ? handleReorder : undefined}
              disabled={props.isReordering}
            >
              {catProducts.map((product) => {
                const isArchived = product.deletedAt !== null;
                const isLowStock =
                  props.inventoryView === 'active' &&
                  !isArchived &&
                  product.minStock !== null &&
                  product.stock <= product.minStock;
                const descriptionParts = [
                  getCategoryName(product.categoryId),
                  intl.formatMessage({ id: 'products.list.stock' }, { stock: product.stock }),
                ];
                const description = descriptionParts.join(' • ');
                const badges = (
                  <>
                    {isLowStock && (
                      <Tag color="error" className="text-xs">
                        <AlertTriangle size={10} className="mr-1" />
                        {t('products.list.lowStock')}
                      </Tag>
                    )}
                    {isArchived && <Tag className="text-xs">{t('products.list.archive')}</Tag>}
                  </>
                );
                const actions = (
                  <>
                    {badges}
                    {product.purchaseChannels.length > 0 && (
                      <div className="flex gap-1.5">
                        {uniqueEnumValues(product.purchaseChannels).map((channel) => {
                          const Icon = getEnumIcon(PurchaseChannel, channel);

                          return (
                            <Tag
                              key={channel}
                              color="success"
                              variant="outlined"
                              className="text-xs flex items-center gap-1 py-1.5"
                              title={formatEnumLabel(intl, PurchaseChannel, channel)}
                            >
                              {Icon ? <Icon size={14} /> : null}
                            </Tag>
                          );
                        })}
                      </div>
                    )}
                    {props.inventoryView === 'archive' && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={(e) => {
                          e.stopPropagation();
                          props.onEdit(product);
                        }}
                        className="h-8 w-8"
                        title={t('products.list.view')}
                      >
                        <Eye size={14} />
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={(e) => {
                        e.stopPropagation();
                        props.onToggleArchive(product);
                      }}
                      disabled={props.archivingProductId === product.id}
                      className="h-8 w-8"
                    >
                      {props.archivingProductId === product.id ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : props.inventoryView === 'active' ? (
                        <Archive size={14} />
                      ) : (
                        <RotateCcw size={14} />
                      )}
                    </Button>
                  </>
                );

                return (
                  <StackListItem
                    key={product.id}
                    id={props.onReorder ? product.id : ''}
                    title={product.name}
                    description={description}
                    photo={product.image?.url}
                    draggable={
                      !!props.onReorder && !!product.categoryId && product.categoryId !== ''
                    }
                    showDragHandle={
                      !!props.onReorder && !!product.categoryId && product.categoryId !== ''
                    }
                    dragDisabled={props.isReordering}
                    actions={actions}
                    rightContent={
                      <span className="font-bold text-foreground">
                        {formatMoney(product.price)}
                      </span>
                    }
                    className={isLowStock ? 'border-l-4 border-l-destructive' : ''}
                    onEdit={
                      props.inventoryView === 'archive' ? undefined : () => props.onEdit(product)
                    }
                    onClick={() => handleProductCardClick(product.id)}
                  />
                );
              })}
            </StackList>
          </div>
        );
      })}
      {props.pagination &&
        props.onPageChange &&
        props.pagination.total > props.pagination.limit && (
          <div className="flex justify-center pb-4">
            <Pagination
              current={props.pagination.page}
              total={props.pagination.total}
              pageSize={props.pagination.limit}
              onChange={props.onPageChange}
              onShowSizeChange={
                props.onPageSizeChange
                  ? (_current, size) => props.onPageSizeChange(size)
                  : undefined
              }
              showSizeChanger={!!props.onPageSizeChange}
              pageSizeOptions={['20', '50', '100']}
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
}
