import React, { useCallback } from 'react';
import type { ReactNode } from 'react';
import { useIntl } from 'react-intl';
import { MapPin } from 'lucide-react';
import type { ZoneFieldsFragment } from '@graphql/generated/graphql';
import { StackList, StackListItem, EmptyState } from '@/src/components';
import { Pagination } from 'antd';
import { useUrlEntity } from '@/src/core';
import { EntityType } from '@/src/core';
import type { MessageKey } from '@/src/generated/messages';

export interface ZoneListViewProps {
  zones: ZoneFieldsFragment[];
  onEdit: (zone: ZoneFieldsFragment) => void;
  onDelete: (zone: ZoneFieldsFragment) => void;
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
export function ZoneListView(props: ZoneListViewProps): ReactNode {
  const intl = useIntl();
  const { openEntity } = useUrlEntity({
    entityType: EntityType.ZONE,
  });
  const t = (id: MessageKey, values?: Record<string, string | number>) =>
    intl.formatMessage({ id }, values);
  const handleReorder = useCallback(
    (fromIndex: number, toIndex: number) => {
      props.onReorder?.(fromIndex, toIndex);
    },
    [props.onReorder]
  );

  if (props.zones.length === 0) {
    return (
      <EmptyState
        icon={MapPin}
        title={t('zones.list.emptyTitle')}
        description={
          props.hasActiveFilters
            ? t('zones.list.emptyDescriptionWithFilters')
            : t('zones.list.emptyDescription')
        }
      />
    );
  }

  return (
    <>
      <StackList
        items={props.zones}
        onReorderWithIndexes={props.onReorder ? handleReorder : undefined}
        disabled={props.isReordering}
      >
        {props.zones.map((zone) => (
          <StackListItem
            key={zone.id}
            id={zone.id}
            title={zone.name}
            description={t('zones.list.devicesCount', { count: zone.deviceCount })}
            draggable={!!props.onReorder}
            showDragHandle={!!props.onReorder}
            dragDisabled={props.isReordering}
            showPhoto={false}
            onClick={() => openEntity({ id: zone.id })}
            onEdit={() => props.onEdit(zone)}
            onDelete={() => props.onDelete(zone)}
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
                  { id: 'zones.list.pagination.total' },
                  { from: range[0], to: range[1], total }
                )
              }
            />
          </div>
        )}
    </>
  );
}
