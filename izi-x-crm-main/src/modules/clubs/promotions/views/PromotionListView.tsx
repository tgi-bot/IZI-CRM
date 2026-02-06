import React, { useCallback } from 'react';
import type { ReactNode } from 'react';
import { useIntl } from 'react-intl';
import { Pagination, Tag } from 'antd';
import { Megaphone, Archive, RotateCcw, Loader2 } from 'lucide-react';
import type { PromotionFieldsFragment } from '@graphql/generated/graphql';
import { PurchaseChannel } from '@graphql/generated/graphql';
import type { MessageKey } from '@/src/generated/messages';
import { StackList, StackListItem, Button, EmptyState } from '@/src/components';
import { formatEnumLabel, getEnumIcon, uniqueEnumValues } from '@/src/components';

export interface PromotionListViewProps {
  promotions: PromotionFieldsFragment[];
  inventoryView: 'active' | 'archive';
  onEdit: (promotion: PromotionFieldsFragment) => void;
  onToggleArchive: (promotion: PromotionFieldsFragment) => void;
  onReorder?: (fromIndex: number, toIndex: number) => void;
  isReordering?: boolean;
  archivingPromotionId?: string | null;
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
export function PromotionListView(props: PromotionListViewProps): ReactNode {
  const intl = useIntl();
  const t = (id: MessageKey) => intl.formatMessage({ id });
  const handleReorder = useCallback(
    (fromIndex: number, toIndex: number) => {
      props.onReorder?.(fromIndex, toIndex);
    },
    [props.onReorder]
  );

  if (props.promotions.length === 0) {
    return (
      <EmptyState
        icon={Megaphone}
        title={t('promotions.list.emptyTitle')}
        description={
          props.inventoryView === 'archive'
            ? t('promotions.list.emptyArchive')
            : props.hasActiveFilters
              ? t('promotions.list.emptyDescriptionWithFilters')
              : t('promotions.list.emptyDescription')
        }
      />
    );
  }

  return (
    <div className="flex flex-col h-full min-h-0">
      <div className="flex-1 min-h-0 overflow-y-auto">
        <StackList
          items={props.promotions}
          onReorderWithIndexes={
            props.onReorder && props.inventoryView === 'active' ? handleReorder : undefined
          }
          disabled={props.isReordering}
        >
          {props.promotions.map((promotion) => {
            const isArchiving = props.archivingPromotionId === promotion.id;

            return (
              <StackListItem
                key={promotion.id}
                id={promotion.id}
                title={promotion.title}
                description={promotion.description}
                draggable={!!props.onReorder && props.inventoryView === 'active'}
                showDragHandle={!!props.onReorder && props.inventoryView === 'active'}
                dragDisabled={props.isReordering || isArchiving}
                photo={promotion.image?.url}
                onEdit={() => props.onEdit(promotion)}
                actions={
                  <>
                    {promotion.purchaseChannels.length > 0 && (
                      <div className="flex gap-1.5">
                        {uniqueEnumValues(promotion.purchaseChannels).map((channel) => {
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
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={(e) => {
                        e.stopPropagation();
                        props.onToggleArchive(promotion);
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
                  { id: 'promotions.pagination.total' },
                  { from: range[0], to: range[1], total }
                )
              }
            />
          </div>
        )}
    </div>
  );
}
