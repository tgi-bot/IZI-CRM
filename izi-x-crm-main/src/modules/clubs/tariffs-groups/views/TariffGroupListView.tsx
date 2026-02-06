import React, { useCallback } from 'react';
import type { ReactNode } from 'react';
import { useIntl } from 'react-intl';
import { Folder } from 'lucide-react';
import type { TariffGroupFieldsFragment } from '@graphql/generated/graphql';
import { StackList, StackListItem, EmptyState } from '@/src/components';
import { Pagination } from 'antd';
import type { MessageKey } from '@/src/generated/messages';

export interface TariffGroupListViewProps {
  groups: TariffGroupFieldsFragment[];
  onEdit: (group: TariffGroupFieldsFragment) => void;
  onDelete: (group: TariffGroupFieldsFragment) => void;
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
export function TariffGroupListView(props: TariffGroupListViewProps): ReactNode {
  const intl = useIntl();
  const t = (id: MessageKey, values?: Record<string, string | number>) =>
    intl.formatMessage({ id }, values);

  const handleReorder = useCallback(
    (fromIndex: number, toIndex: number) => {
      props.onReorder?.(fromIndex, toIndex);
    },
    [props.onReorder]
  );

  if (props.groups.length === 0) {
    return (
      <EmptyState
        icon={Folder}
        title={t('tariffGroups.list.emptyTitle')}
        description={
          props.hasActiveFilters
            ? t('tariffGroups.list.emptyDescriptionWithFilters')
            : t('tariffGroups.list.emptyDescription')
        }
      />
    );
  }

  return (
    <>
      <StackList
        items={props.groups}
        onReorderWithIndexes={props.onReorder ? handleReorder : undefined}
        disabled={props.isReordering}
      >
        {props.groups.map((group) => (
          <StackListItem
            key={group.id}
            id={group.id}
            title={group.name}
            draggable={!!props.onReorder}
            showDragHandle={!!props.onReorder}
            dragDisabled={props.isReordering}
            showPhoto={false}
            onEdit={() => props.onEdit(group)}
            onDelete={() => props.onDelete(group)}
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
                  { id: 'tariffGroups.list.pagination.total' },
                  { from: range[0], to: range[1], total }
                )
              }
            />
          </div>
        )}
    </>
  );
}
