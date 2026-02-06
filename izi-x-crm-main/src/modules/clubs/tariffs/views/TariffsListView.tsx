import React, { useMemo } from 'react';
import type { ReactNode } from 'react';
import { useIntl } from 'react-intl';
import { Clock, Archive, RotateCcw, Tag as TagIcon, Loader2, Eye } from 'lucide-react';
import type { TariffFieldsFragment, TariffGroupFieldsFragment } from '@graphql/generated/graphql';
import type { MessageKey } from '@/src/generated/messages';
import { Button, StackList, StackListItem, EmptyState } from '@/src/components';
import { Tag, Pagination } from 'antd';
import { useCurrencyConverters } from '@/src/pages/crm/hooks';
import { useNavStack } from '@/src/core';
import { EntityType } from '@/src/core';
import { PurchaseChannel } from '@graphql/generated/graphql';
import { formatEnumLabel, getEnumIcon, uniqueEnumValues } from '@/src/components';

export interface TariffsListViewProps {
  tariffs: TariffFieldsFragment[];
  tariffGroups: TariffGroupFieldsFragment[];
  inventoryView: 'active' | 'archive';
  onEdit: (tariff: TariffFieldsFragment) => void;
  onToggleArchive: (tariff: TariffFieldsFragment) => void;
  onReorder?: (tariffGroupId: string | null, fromIndex: number, toIndex: number) => void;
  isReordering?: boolean;
  hasActiveFilters?: boolean;
  currency?: string | null;
  setInventoryView?: (view: 'active' | 'archive') => void;
  archivingTariffId?: string | null;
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
export function TariffsListView(props: TariffsListViewProps): ReactNode {
  const intl = useIntl();
  const { push } = useNavStack();
  const { formatMinor, formatMajor } = useCurrencyConverters();
  const formatAmount = (value: Parameters<typeof formatMinor>[0] | number): string =>
    typeof value === 'number' ? formatMajor(value) : formatMinor(value);
  const t = (id: MessageKey) => intl.formatMessage({ id });
  const getTariffGroupName = (tariffGroupId: string | null) => {
    if (!tariffGroupId) return t('tariffs.list.noGroup');

    return (
      props.tariffGroups.find((g) => g.id === tariffGroupId)?.name || t('tariffs.list.noGroup')
    );
  };

  const handleTariffCardClick = (tariffId: string) => {
    push(EntityType.CLUB_TARIFF, { id: tariffId });
  };

  const tariffsByGroup = useMemo(() => {
    const result = props.tariffGroups.reduce(
      (acc, group) => {
        const groupTariffs = props.tariffs
          .filter((t) => t.tariffGroupId === group.id)
          .sort((a, b) => {
            if (a.sortOrder < b.sortOrder) return -1;
            if (a.sortOrder > b.sortOrder) return 1;

            return 0;
          });

        if (groupTariffs.length > 0) {
          acc.push({ group, tariffs: groupTariffs });
        }

        return acc;
      },
      [] as Array<{ group: TariffGroupFieldsFragment; tariffs: TariffFieldsFragment[] }>
    );
    const tariffsWithoutGroup = props.tariffs
      .filter((t) => {
        const hasNoGroupId = !t.tariffGroupId;
        const groupExists = props.tariffGroups.some((g) => g.id === t.tariffGroupId);

        return hasNoGroupId || !groupExists;
      })
      .sort((a, b) => {
        if (a.sortOrder < b.sortOrder) return -1;
        if (a.sortOrder > b.sortOrder) return 1;

        return 0;
      });

    if (tariffsWithoutGroup.length > 0) {
      result.push({
        group: {
          id: 'no-group',
          name: t('tariffs.list.noGroup'),
        } as TariffGroupFieldsFragment,
        tariffs: tariffsWithoutGroup,
      });
    }

    return result;
  }, [props.tariffs, props.tariffGroups, props.inventoryView, t]);
  const hasFilteredTariffs = tariffsByGroup.length > 0;

  if (!hasFilteredTariffs) {
    if (props.inventoryView === 'archive') {
      return (
        <div className="border rounded-2xl p-16 text-center bg-card border-border">
          <div className="flex flex-col items-center gap-4 opacity-30">
            <Clock size={48} className="text-muted-foreground" />
            <p className="text-sm font-bold uppercase tracking-widest text-muted-foreground">
              {t('tariffs.list.emptyArchive')}
            </p>
          </div>
        </div>
      );
    }

    return (
      <EmptyState
        icon={Clock}
        title={t('tariffs.list.emptyTitle')}
        description={
          props.hasActiveFilters
            ? t('tariffs.list.emptyDescriptionWithFilters')
            : t('tariffs.list.emptyDescription')
        }
      />
    );
  }

  return (
    <div className="space-y-8">
      {tariffsByGroup.map(({ group, tariffs: groupTariffs }) => {
        const handleReorder = (fromIndex: number, toIndex: number) => {
          props.onReorder?.(group.id === 'no-group' ? null : group.id, fromIndex, toIndex);
        };

        return (
          <div key={group.id} className="space-y-4">
            <div className="flex items-center gap-3 px-2">
              <TagIcon size={14} className="text-primary" />
              <h3 className="text-sm font-bold uppercase tracking-widest text-primary">
                {group.name}
              </h3>
              <div className="h-px flex-1 bg-border" />
            </div>
            <StackList
              items={props.onReorder ? groupTariffs : undefined}
              onReorderWithIndexes={props.onReorder ? handleReorder : undefined}
              disabled={props.isReordering}
            >
              {groupTariffs.map((tariff) => {
                const isArchived = tariff.deletedAt !== null;
                const descriptionParts = [getTariffGroupName(tariff.tariffGroupId)];
                const description = descriptionParts.join(' • ');
                const badges = (
                  <>{isArchived && <Tag className="text-xs">{t('tariffs.list.archive')}</Tag>}</>
                );
                const allChannels = tariff.salesPolicies.flatMap((sp) => sp.purchaseChannels);
                const uniqueChannels = uniqueEnumValues(allChannels);
                const actions = (
                  <>
                    {badges}
                    {uniqueChannels.length > 0 && (
                      <div className="flex gap-1.5">
                        {uniqueChannels.map((channel) => {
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
                          props.onEdit(tariff);
                        }}
                        className="h-8 w-8"
                        title={t('tariffs.list.view')}
                      >
                        <Eye size={14} />
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={(e) => {
                        e.stopPropagation();
                        props.onToggleArchive(tariff);
                      }}
                      disabled={props.archivingTariffId === tariff.id}
                      className="h-8 w-8"
                    >
                      {props.archivingTariffId === tariff.id ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : props.inventoryView === 'active' ? (
                        <Archive size={14} />
                      ) : (
                        <RotateCcw size={14} />
                      )}
                    </Button>
                  </>
                );
                const priceRange = tariff.priceRange;
                const priceDisplay =
                  priceRange.min === priceRange.max
                    ? formatAmount(priceRange.min)
                    : `${formatAmount(priceRange.min)} - ${formatAmount(priceRange.max)}`;

                return (
                  <StackListItem
                    key={tariff.id}
                    id={props.onReorder ? tariff.id : ''}
                    title={tariff.name}
                    description={description}
                    showPhoto={false}
                    draggable={!!props.onReorder && group.id !== 'no-group'}
                    showDragHandle={!!props.onReorder && group.id !== 'no-group'}
                    dragDisabled={props.isReordering}
                    actions={actions}
                    rightContent={<span className="font-bold text-foreground">{priceDisplay}</span>}
                    onEdit={
                      props.inventoryView === 'archive' ? undefined : () => props.onEdit(tariff)
                    }
                    onClick={() => handleTariffCardClick(tariff.id)}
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
                  { id: 'tariffs.list.pagination.total' },
                  { from: range[0], to: range[1], total }
                )
              }
            />
          </div>
        )}
    </div>
  );
}
