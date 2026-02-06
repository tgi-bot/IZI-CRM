import * as React from 'react';
import type { ReactNode } from 'react';
import { useIntl } from 'react-intl';
import { Pagination } from 'antd';
import { BadgePercent, Trash2 } from 'lucide-react';
import type { MessageKey } from '@/src/generated/messages';
import { Button, EmptyState, StackList, StackListItem } from '@/src/components';
import type { ProductDiscountRuleFieldsFragment } from '@graphql/generated/graphql';

export interface DiscountRulesListViewProps {
  rules: ProductDiscountRuleFieldsFragment[];
  getPlayerGroupName: (id: string) => string | undefined;
  onEdit: (rule: ProductDiscountRuleFieldsFragment) => void;
  onDelete: (rule: ProductDiscountRuleFieldsFragment) => void;
  pagination?: {
    page: number;
    limit: number;
    total: number;
  };
  onPageChange?: (page: number) => void;
  onPageSizeChange?: (pageSize: number) => void;
}

function summarizeTargets(params: {
  rule: ProductDiscountRuleFieldsFragment;
  intl: ReturnType<typeof useIntl>;
}) {
  const categoriesCount = params.rule.categoryIds.length;
  const productsCount = params.rule.productIds.length;

  const categoriesLine = params.intl.formatMessage(
    { id: 'discounts.list.summary.categoriesCount' },
    { count: categoriesCount }
  );

  const productsLine = params.intl.formatMessage(
    { id: 'discounts.list.summary.productsCount' },
    { count: productsCount }
  );

  return [categoriesLine, productsLine].join(' • ');
}

function summarizeConditions(params: {
  rule: ProductDiscountRuleFieldsFragment;
  getPlayerGroupName: (id: string) => string | undefined;
  intl: ReturnType<typeof useIntl>;
}) {
  if (params.rule.playerGroupIds.length === 0) {
    return params.intl.formatMessage({ id: 'discounts.list.summary.groupsAny' });
  }

  const names = params.rule.playerGroupIds
    .map((id) => params.getPlayerGroupName(id) ?? id)
    .slice(0, 3);

  return params.intl.formatMessage(
    { id: 'discounts.list.summary.groups' },
    {
      names: names.join(', '),
      extra: Math.max(0, params.rule.playerGroupIds.length - 3),
    }
  );
}

export function DiscountRulesListView(props: DiscountRulesListViewProps): ReactNode {
  const intl = useIntl();
  const t = (id: MessageKey) => intl.formatMessage({ id });

  if (props.rules.length === 0) {
    return (
      <EmptyState
        icon={BadgePercent}
        title={t('discounts.list.emptyTitle')}
        description={t('discounts.list.emptyDescription')}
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
                  title={t('discounts.actions.delete')}
                >
                  <Trash2 size={14} />
                </Button>
              </div>
            );

            return (
              <StackListItem
                key={rule.id}
                title={intl.formatMessage(
                  { id: 'discounts.list.itemTitle' },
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
                  { id: 'discounts.list.pagination.total' },
                  { from: range[0], to: range[1], total }
                )
              }
            />
          </div>
        )}
    </div>
  );
}
