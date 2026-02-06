import React, { useCallback } from 'react';
import type { ReactNode } from 'react';
import { useIntl } from 'react-intl';
import { Pagination, Tag } from 'antd';
import { Package, Archive, RotateCcw, Loader2, Eye } from 'lucide-react';
import type { ComboFieldsFragment } from '@graphql/generated/graphql';
import { PurchaseChannel } from '@graphql/generated/graphql';
import type { MessageKey } from '@/src/generated/messages';
import { StackList, StackListItem, Button, EmptyState } from '@/src/components';
import { useNavStack } from '@/src/core';
import { EntityType } from '@/src/core';
import { formatEnumLabel, getEnumIcon, uniqueEnumValues } from '@/src/components';

export interface ComboListViewProps {
  combos: ComboFieldsFragment[];
  inventoryView: 'active' | 'archive';
  onEdit: (combo: ComboFieldsFragment) => void;
  onToggleArchive: (combo: ComboFieldsFragment) => void;
  onReorder?: (fromIndex: number, toIndex: number) => void;
  isReordering?: boolean;
  archivingComboId?: string | null;
  hasActiveFilters?: boolean;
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
export function ComboListView(props: ComboListViewProps): ReactNode {
  const intl = useIntl();
  const { push } = useNavStack();
  const t = (id: MessageKey) => intl.formatMessage({ id });
  const handleComboCardClick = (comboId: string) => {
    push(EntityType.COMBO, { id: comboId });
  };

  const handleReorder = useCallback(
    (fromIndex: number, toIndex: number) => {
      props.onReorder?.(fromIndex, toIndex);
    },
    [props.onReorder]
  );
  const formatComboDescription = useCallback(
    (combo: ComboFieldsFragment): string => {
      const parts: string[] = [];

      if (combo.description) {
        parts.push(combo.description);
      }

      const tariffCount = combo.tariffs.length;
      const productCount = combo.products.length;

      if (tariffCount > 0 || productCount > 0) {
        const items: string[] = [];

        if (tariffCount > 0) {
          items.push(`${tariffCount} ${t('combos.list.tariffs')}`);
        }

        if (productCount > 0) {
          items.push(`${productCount} ${t('combos.list.products')}`);
        }

        parts.push(items.join(', '));
      }

      return parts.join(' • ');
    },
    [t]
  );

  if (props.combos.length === 0) {
    return (
      <EmptyState
        icon={Package}
        title={t('combos.list.emptyTitle')}
        description={
          props.inventoryView === 'archive'
            ? t('combos.list.emptyArchive')
            : props.hasActiveFilters
              ? t('combos.list.emptyDescriptionWithFilters')
              : t('combos.list.emptyDescription')
        }
      />
    );
  }

  return (
    <div className="flex flex-col h-full min-h-0">
      <div className="flex-1 min-h-0 overflow-y-auto">
        <StackList
          items={props.combos}
          onReorderWithIndexes={
            props.onReorder && props.inventoryView === 'active' ? handleReorder : undefined
          }
          disabled={props.isReordering}
        >
          {props.combos.map((combo) => {
            const isArchiving = props.archivingComboId === combo.id;

            return (
              <StackListItem
                key={combo.id}
                id={combo.id}
                title={combo.name}
                description={formatComboDescription(combo)}
                draggable={!!props.onReorder && props.inventoryView === 'active'}
                showDragHandle={!!props.onReorder && props.inventoryView === 'active'}
                dragDisabled={props.isReordering || isArchiving}
                photo={combo.image?.url}
                onClick={() => handleComboCardClick(combo.id)}
                onEdit={props.inventoryView === 'archive' ? undefined : () => props.onEdit(combo)}
                actions={
                  <>
                    {combo.purchaseChannels && combo.purchaseChannels.length > 0 && (
                      <div className="flex gap-1.5">
                        {uniqueEnumValues(combo.purchaseChannels).map((channel) => {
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
                          props.onEdit(combo);
                        }}
                        className="h-8 w-8"
                        title={t('combos.list.view')}
                      >
                        <Eye size={14} />
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={(e) => {
                        e.stopPropagation();
                        props.onToggleArchive(combo);
                      }}
                      disabled={isArchiving}
                      className="h-8 w-8"
                    >
                      {isArchiving ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : props.inventoryView === 'active' ? (
                        <Archive size={14} />
                      ) : (
                        <RotateCcw size={14} />
                      )}
                    </Button>
                  </>
                }
              />
            );
          })}
        </StackList>
      </div>
      {props.pagination &&
        props.onPageChange &&
        props.pagination.total > props.pagination.limit && (
          <div className="flex justify-center pb-4 pt-4 border-t">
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
                  { id: 'combos.pagination.total' },
                  { from: range[0], to: range[1], total }
                )
              }
            />
          </div>
        )}
    </div>
  );
}
