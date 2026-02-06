import React from 'react';
import type { FC } from 'react';
import { Trash2 } from 'lucide-react';
import { DataTable, DataTableColumn, DataTableAction } from '@/src/components';
import { AutomationRule } from '../types';
import dayjs from 'dayjs';
import 'dayjs/locale/ru';

interface AutomationRulesListViewProps {
  rules: AutomationRule[];
  onEdit: (rule: AutomationRule) => void;
  onDelete: (ruleId: string) => void;
}
export const AutomationRulesListView: FC<AutomationRulesListViewProps> = ({
  rules,
  onEdit,
  onDelete,
}) => {
  const columns: DataTableColumn<AutomationRule>[] = [
    {
      key: 'name',
      label: 'Название',
      render: (value, rule) => {
        if (!rule) return '—';

        return (
          <div>
            <div className="font-medium">{rule.name || 'Без названия'}</div>
            {rule.description && (
              <div className="text-sm text-muted-foreground mt-1">{rule.description}</div>
            )}
          </div>
        );
      },
    },
    {
      key: 'enabled',
      label: 'Активна',
      render: (value, rule) => {
        if (!rule) return '—';

        return <div className="text-sm">{rule.enabled ? 'Да' : 'Нет'}</div>;
      },
    },
    {
      key: 'createdAt',
      label: 'Дата создания',
      render: (value, rule) => {
        if (!rule) return '—';

        return (
          <div className="text-sm text-muted-foreground">
            {dayjs(rule.createdAt).locale('ru').format('DD.MM.YYYY HH:mm')}
          </div>
        );
      },
    },
  ];
  const actions: DataTableAction<AutomationRule>[] = [
    {
      type: 'delete',
      label: 'Удалить',
      icon: Trash2,
      onClick: (rule) => onDelete(rule.id),
    },
  ];

  return (
    <div className="space-y-4">
      <DataTable<AutomationRule & Record<string, unknown>>
        data={rules as (AutomationRule & Record<string, unknown>)[]}
        columns={columns as DataTableColumn<AutomationRule & Record<string, unknown>>[]}
        actions={actions as DataTableAction<AutomationRule & Record<string, unknown>>[]}
        onRowClick={onEdit as (row: AutomationRule & Record<string, unknown>) => void}
        totalCount={rules.length}
        page={1}
        pageSize={rules.length || 20}
        onPageChange={() => {}}
        onPageSizeChange={() => {}}
        hidePagination={rules.length <= 20}
        emptyMessage="Нет правил автоматизации"
      />
    </div>
  );
};
