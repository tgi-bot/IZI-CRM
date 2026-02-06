import React, { useState } from 'react';
import type { FC } from 'react';
import { Plus } from 'lucide-react';
import { Button, DeleteModal } from '@/src/components';
import { PageContent } from '@/src/pages/crm/components/PageContent';
import { useAutomation } from './hooks/useAutomation';
import { AutomationRulesListView } from './views/AutomationRulesListView';
import { AutomationRuleFormView } from './views/AutomationRuleFormView';
import { AutomationRule } from './types';

/**
 * Automation module
 * Displays and manages automation rules for organizations.
 * Supports creating rules with triggers, conditions, and actions.
 */
export const Automation: FC = () => {
  const { rules, addRule, updateRule, deleteRule } = useAutomation();

  const [isRuleModalOpen, setIsRuleModalOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<AutomationRule | null>(null);

  // Mock data для групп и типов товаров
  // В реальном приложении это должно приходить из API
  const availableGroups = [
    { id: 'group-vip', name: 'VIP' },
    { id: 'group-premium', name: 'Premium' },
    { id: 'group-regular', name: 'Обычные' },
  ];

  const availableProductTypes = [
    { id: 'type-drinks', name: 'Напитки' },
    { id: 'type-snacks', name: 'Закуски' },
    { id: 'type-games', name: 'Игры' },
  ];

  // Mock data для клубов
  // В реальном приложении это должно приходить из API
  const availableClubs = [
    { id: 'club-1', name: 'Клуб 1' },
    { id: 'club-2', name: 'Клуб 2' },
    { id: 'club-3', name: 'Клуб 3' },
  ];

  const handleAdd = () => {
    setEditingRule(null);
    setIsRuleModalOpen(true);
  };

  const handleEdit = (rule: AutomationRule) => {
    setEditingRule(rule);
    setIsRuleModalOpen(true);
  };

  const handleSave = (ruleData: Omit<AutomationRule, 'id' | 'createdAt' | 'updatedAt'>) => {
    if (editingRule) {
      updateRule(editingRule.id, ruleData);
    } else {
      addRule(ruleData);
    }

    setIsRuleModalOpen(false);
    setEditingRule(null);
  };

  const actions = (
    <Button onClick={handleAdd} variant="default" size="sm">
      <Plus size={16} className="mr-2" />
      Создать правило
    </Button>
  );

  return (
    <DeleteModal<AutomationRule>
      onSubmit={async (rule) => {
        deleteRule(rule.id);
      }}
      title="Удалить правило?"
      description={(rule) =>
        rule
          ? `Вы уверены, что хотите удалить правило "${rule.name}"? Это действие нельзя отменить.`
          : ''
      }
    >
      {({ open }) => {
        const handleDelete = (ruleId: string) => {
          const rule = rules.find((r) => r.id === ruleId);

          if (rule) {
            open(rule);
          }
        };

        return (
          <PageContent actions={actions}>
            <AutomationRulesListView rules={rules} onEdit={handleEdit} onDelete={handleDelete} />

            <AutomationRuleFormView
              isOpen={isRuleModalOpen}
              onClose={() => {
                setIsRuleModalOpen(false);
                setEditingRule(null);
              }}
              onSave={handleSave}
              rule={editingRule || undefined}
              availableGroups={availableGroups}
              availableProductTypes={availableProductTypes}
              availableClubs={availableClubs}
            />
          </PageContent>
        );
      }}
    </DeleteModal>
  );
};
