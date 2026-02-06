import React, { useState } from 'react';
import type { FC } from 'react';
import { ChevronRight, History } from 'lucide-react';
import { useIntl } from 'react-intl';
import { Card, Button, EmptyState } from '@/src/components';
import { cn } from '@/src/components';
import type { WarehouseOperationFieldsFragment } from '@graphql/generated/graphql';
import { getOperationIcon, getOperationColor } from '../utils/warehouseOperationUtils';
import { FormattedDateTime } from '@/src/components';

interface WarehouseOperationsTableProps {
  operations: WarehouseOperationFieldsFragment[];
  loading?: boolean;
}

export const WarehouseOperationsTable: FC<WarehouseOperationsTableProps> = ({ operations }) => {
  const intl = useIntl();
  const [expandedOperationId, setExpandedOperationId] = useState<string | null>(null);

  if (operations.length === 0) {
    return (
      <EmptyState
        icon={History}
        title={intl.formatMessage({ id: 'warehouseHistory.table.empty' })}
        description={intl.formatMessage({
          id: 'warehouseHistory.table.emptyDescription',
        })}
      />
    );
  }

  return (
    <div className="space-y-3 pb-4">
      {operations.map((operation) => {
        const Icon = getOperationIcon(operation.type);
        const isExpanded = expandedOperationId === operation.id;
        const toggleExpanded = () => setExpandedOperationId(isExpanded ? null : operation.id);

        return (
          <Card key={operation.id} className="overflow-hidden">
            <Button
              variant="ghost"
              onClick={toggleExpanded}
              className="w-full flex items-center justify-between p-4 h-auto hover:bg-accent transition-colors"
            >
              <div className="flex items-center gap-3 flex-1 min-w-0">
                <div className={cn('p-2.5 rounded-xl shrink-0', getOperationColor(operation.type))}>
                  <Icon size={18} />
                </div>
                <div className="text-left min-w-0 flex-1">
                  <p className="text-sm font-semibold text-foreground truncate">
                    <FormattedDateTime value={operation.createdAt} /> •{' '}
                    {intl.formatMessage(
                      { id: 'warehouseHistory.table.itemsCount' },
                      { count: operation.itemsCount }
                    )}
                    {operation.createdByUser && (
                      <span className="ml-2 text-muted-foreground font-normal">
                        • {operation.createdByUser.name}
                        {operation.createdByUser.email && ` (${operation.createdByUser.email})`}
                      </span>
                    )}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1 truncate">
                    {operation.reason || `#${operation.id.slice(-6)}`}
                  </p>
                </div>
              </div>
              <ChevronRight
                size={18}
                className={cn(
                  'text-muted-foreground transition-transform shrink-0 ml-2',
                  isExpanded && 'rotate-90'
                )}
              />
            </Button>

            {isExpanded && (
              <div className="border-t bg-muted/30 p-4 space-y-3">
                {operation.reason && (
                  <div className="pb-2 border-b">
                    <p className="text-xs font-medium text-muted-foreground mb-1">
                      {intl.formatMessage({ id: 'warehouseHistory.table.comment' })}
                    </p>
                    <p className="text-sm text-foreground whitespace-pre-wrap break-words">
                      {operation.reason}
                    </p>
                  </div>
                )}
                {operation.items.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-2">
                    {intl.formatMessage({ id: 'warehouseHistory.table.noItems' })}
                  </p>
                ) : (
                  operation.items.map((item) => {
                    const change = item.stockAfter - item.stockBefore;
                    const changeColorClass =
                      change === 0
                        ? 'bg-muted text-muted-foreground'
                        : change > 0
                          ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                          : 'bg-rose-500/10 text-rose-600 dark:text-rose-400';
                    const changeText = change === 0 ? '0' : change > 0 ? `+${change}` : `${change}`;

                    return (
                      <div
                        key={item.id}
                        className="flex items-center justify-between p-3 rounded-lg border bg-card text-sm"
                      >
                        <span className="font-medium text-foreground">{item.product.name}</span>
                        <div className="flex gap-4 items-center">
                          <span className="text-xs text-muted-foreground">
                            {item.stockBefore} → {item.stockAfter}
                          </span>
                          <span
                            className={cn(
                              'font-semibold px-2.5 py-1 rounded-lg text-xs',
                              changeColorClass
                            )}
                          >
                            {changeText}
                          </span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            )}
          </Card>
        );
      })}
    </div>
  );
};
