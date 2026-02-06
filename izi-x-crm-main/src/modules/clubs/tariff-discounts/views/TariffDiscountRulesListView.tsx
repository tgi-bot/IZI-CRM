import * as React from 'react';
import type { ReactNode } from 'react';
import { useIntl } from 'react-intl';
import { Pagination } from 'antd';
import { BadgePercent, Trash2 } from 'lucide-react';
import type { MessageKey } from '@/src/generated/messages';
import { Button, EmptyState, StackList, StackListItem } from '@/src/components';
import type { TariffDiscountRuleFieldsFragment } from '@graphql/generated/graphql';

export interface TariffDiscountRulesListViewProps {
  rules: TariffDiscountRuleFieldsFragment[];
  getPlayerGroupName: (id: string) => string | undefined;
  onEdit: (rule: TariffDiscountRuleFieldsFragment) => void;
  onDelete: (rule: TariffDiscountRuleFieldsFragment) => void;
  pagination?: {
    page: number;
    limit: number;
    total: number;
  };
  onPageChange?: (page: number) => void;
  onPageSizeChange?: (pageSize: number) => void;
}

function summarizeTargets(params: {
  rule: TariffDiscountRuleFieldsFragment;
  intl: ReturnType<typeof useIntl>;
}) {
  const categoriesCount = params.rule.tariffGroupIds.length;
  const tariffsCount = params.rule.tariffIds.length;

  const categoriesLine = params.intl.formatMessage(
    { id: 'tariffDiscounts.list.summary.tariffCategoriesCount' },
    { count: categoriesCount }
  );

  const tariffsLine = params.intl.formatMessage(
    { id: 'tariffDiscounts.list.summary.tariffsCount' },
    { count: tariffsCount }
  );

  return [categoriesLine, tariffsLine].join(' • ');
}

function summarizeConditions(params: {
  rule: TariffDiscountRuleFieldsFragment;
  getPlayerGroupName: (id: string) => string | undefined;
  intl: ReturnType<typeof useIntl>;
}) {
  if (params.rule.playerGroupIds.length === 0) {
    return params.intl.formatMessage({ id: 'tariffDiscounts.list.summary.groupsAny' });
  }

  const names = params.rule.playerGroupIds
    .map((id) => params.getPlayerGroupName(id) ?? id)
    .slice(0, 3);

  return params.intl.formatMessage(
    { id: 'tariffDiscounts.list.summary.groups' },
    {
      names: names.join(', '),
      extra: Math.max(0, params.rule.playerGroupIds.length - 3),
    }
  );
}

export function TariffDiscountRulesListView(props: TariffDiscountRulesListViewProps): ReactNode {
  const intl = useIntl();
  const t = (id: MessageKey) => intl.formatMessage({ id });

  if (props.rules.length === 0) {
    return (
      <EmptyState
        icon={BadgePercent}
        title={t('tariffDiscounts.list.emptyTitle')}
        description={t('tariffDiscounts.list.emptyDescription')}
      />
    );
  }

  return (
    <div className="flex flex-col h-full min-h-0">
      <div className="flex-1 min-h-0 overflow-y-auto">
        <StackList>
          {props.rules.map((rule) => {
            const descriptionParts = [
              summarizeTargets({ rule, intl }),
              summarizeConditions({ rule, getPlayerGroupName: props.getPlayerGroupName, intl }),
            ].filter(Boolean);

            const actions = (
              <div className="flex items-center gap-1">
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={(e) => {
                    e.stopPropagation();
                    props.onDelete(rule);
                  }}
                  className="h-8 w-8"
                  title={t('tariffDiscounts.actions.delete')}
                >
                  <Trash2 size={14} />
                </Button>
              </div>
            );

            return (
              <StackListItem
                key={rule.id}
                title={intl.formatMessage(
                  { id: 'tariffDiscounts.list.itemTitle' },
                  { percent: Number(rule.percent) }
                )}
                description={descriptionParts.join(' • ')}
                actions={actions}
                onEdit={() => props.onEdit(rule)}
                onClick={() => props.onEdit(rule)}
                showPhoto={false}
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
                  { id: 'tariffDiscounts.list.pagination.total' },
                  { from: range[0], to: range[1], total }
                )
              }
            />
          </div>
        )}
    </div>
  );
}
