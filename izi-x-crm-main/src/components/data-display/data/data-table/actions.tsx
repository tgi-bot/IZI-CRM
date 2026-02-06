import React from 'react';
import type { ComponentType, ReactNode } from 'react';
import { Dropdown } from 'antd';
import { Eye, Edit2, Trash2, RotateCcw, MoreVertical } from 'lucide-react';
import type { useIntl } from 'react-intl';
import { Button } from '@/src/components';
import { cn } from '@/src/components';
import type { DataTableAction, DataTableActionType } from './types';

export function getActionIcon(
  type: DataTableActionType
): ComponentType<{ size?: number; className?: string }> {
  switch (type) {
    case 'watch':
      return Eye;
    case 'edit':
      return Edit2;
    case 'delete':
      return Trash2;
    case 'repeat':
      return RotateCcw;
    case 'more':
      return MoreVertical;
    default:
      return Eye;
  }
}

export function getActionLabel(
  type: DataTableActionType,
  intl?: ReturnType<typeof useIntl>
): string {
  if (intl) {
    switch (type) {
      case 'watch':
        return intl.formatMessage({ id: 'dataTable.actions.view' });
      case 'edit':
        return intl.formatMessage({ id: 'dataTable.actions.edit' });
      case 'delete':
        return intl.formatMessage({ id: 'dataTable.actions.delete' });
      case 'repeat':
        return intl.formatMessage({ id: 'dataTable.actions.repeat' });
      case 'more':
        return intl.formatMessage({ id: 'dataTable.actions.more' });
      default:
        return intl.formatMessage({ id: 'dataTable.actions.action' });
    }
  }

  // Fallback for backward compatibility
  switch (type) {
    case 'watch':
      return 'Просмотр';
    case 'edit':
      return 'Редактировать';
    case 'delete':
      return 'Удалить';
    case 'repeat':
      return 'Повторить';
    case 'more':
      return 'Еще';
    default:
      return 'Действие';
  }
}

export function renderActionsDropdown<T>({
  row,
  visibleActions,
  intl,
  onAction,
}: {
  row: T;
  visibleActions: DataTableAction<T>[];
  intl: ReturnType<typeof useIntl>;
  onAction: (action: DataTableAction<T>, row: T) => void;
}): ReactNode {
  const deleteAction = visibleActions.find((a) => a.type === 'delete');
  const otherActions = visibleActions.filter((a) => a.type !== 'delete');

  const menuItems = [
    {
      type: 'group' as const,
      label: intl.formatMessage({ id: 'dataTable.actions.action' }),
      children: [
        ...otherActions.map((action, index) => {
          const Icon = action.icon || getActionIcon(action.type);

          return {
            key: `${action.type}-${index}`,
            label: (
              <div className="flex items-center">
                <Icon className="mr-2 h-4 w-4" />
                {action.label || getActionLabel(action.type, intl)}
              </div>
            ),
            onClick: () => {
              onAction(action, row);
            },
          };
        }),
        ...(deleteAction
          ? [
              {
                type: 'divider' as const,
              },
              {
                key: 'delete',
                danger: true,
                label: (
                  <div className="flex items-center">
                    <Trash2 className="mr-2 h-4 w-4" />
                    {deleteAction.label || intl.formatMessage({ id: 'dataTable.actions.delete' })}
                  </div>
                ),
                onClick: () => {
                  onAction(deleteAction, row);
                },
              },
            ]
          : []),
      ],
    },
  ];

  return (
    <Dropdown menu={{ items: menuItems }} trigger={['click']} placement="bottomRight">
      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={(e) => e.stopPropagation()}>
        <MoreVertical className="h-4 w-4" />
      </Button>
    </Dropdown>
  );
}

export function renderActionsButtons<T>({
  row,
  visibleActions,
  onAction,
}: {
  row: T;
  visibleActions: DataTableAction<T>[];
  onAction: (action: DataTableAction<T>, row: T) => void;
}): ReactNode {
  return (
    <div className="flex items-center justify-end gap-2">
      {visibleActions.map((action, actionIndex) => {
        const Icon = action.icon || getActionIcon(action.type);

        return (
          <Button
            key={`${action.type}-${actionIndex}`}
            variant="ghost"
            size="icon"
            onClick={(e) => {
              e.stopPropagation();
              onAction(action, row);
            }}
            className={cn(
              action.type === 'delete' &&
                'text-rose-600 hover:text-rose-700 hover:bg-rose-50 dark:text-rose-400 dark:hover:text-rose-300 dark:hover:bg-rose-500/10'
            )}
            aria-label={action.label || action.type}
          >
            <Icon size={16} />
          </Button>
        );
      })}
    </div>
  );
}
