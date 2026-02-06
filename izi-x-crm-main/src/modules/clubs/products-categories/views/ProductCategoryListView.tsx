import React, { useCallback } from 'react';
import type { ReactNode } from 'react';
import { useIntl } from 'react-intl';
import { Folder } from 'lucide-react';
import type { ProductCategoryFieldsFragment } from '@graphql/generated/graphql';
import { StackList, StackListItem, EmptyState } from '@/src/components';
import { Pagination } from 'antd';
import type { MessageKey } from '@/src/generated/messages';

export interface ProductCategoryListViewProps {
  categories: ProductCategoryFieldsFragment[];
  onEdit: (category: ProductCategoryFieldsFragment) => void;
  onDelete: (category: ProductCategoryFieldsFragment) => void;
  onReorder?: (fromIndex: number, toIndex: number) => void;
  isReordering?: boolean;
  pagination?: {
    page: number;
    limit: number;
    totalPages: number;
    total: number;
    hasMore: boolean;
  };
  onPageChange?: (page: number) => void;
  onPageSizeChange?: (pageSize: number) => void;
  hasActiveFilters?: boolean;
}
export function ProductCategoryListView(props: ProductCategoryListViewProps): ReactNode {
  const intl = useIntl();
  const t = (id: MessageKey, values?: Record<string, string | number>) =>
    intl.formatMessage({ id }, values);

  const handleReorder = useCallback(
    (fromIndex: number, toIndex: number) => {
      props.onReorder?.(fromIndex, toIndex);
    },
    [props.onReorder]
  );

  if (props.categories.length === 0) {
    return (
      <EmptyState
        icon={Folder}
        title={t('productCategories.list.emptyTitle')}
        description={
          props.hasActiveFilters
            ? t('productCategories.list.emptyDescriptionWithFilters')
            : t('productCategories.list.emptyDescription')
        }
      />
    );
  }

  return (
    <>
      <StackList
        items={props.categories}
        onReorderWithIndexes={props.onReorder ? handleReorder : undefined}
        disabled={props.isReordering}
      >
        {props.categories.map((category) => (
          <StackListItem
            key={category.id}
            id={category.id}
            title={category.name}
            description={t('productCategories.list.productsCount', {
              count: category.productsCount,
            })}
            draggable={!!props.onReorder}
            showDragHandle={!!props.onReorder}
            dragDisabled={props.isReordering}
            showPhoto={false}
            onEdit={() => props.onEdit(category)}
            onDelete={() => props.onDelete(category)}
          />
        ))}
      </StackList>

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
                  ? (_current, size) => props.onPageSizeChange?.(size)
                  : undefined
              }
              pageSizeOptions={['20', '50', '100']}
              showSizeChanger
              showTotal={(total, range) =>
                intl.formatMessage(
                  { id: 'productCategories.list.pagination.total' },
                  { from: range[0], to: range[1], total }
                )
              }
            />
          </div>
        )}
    </>
  );
}
