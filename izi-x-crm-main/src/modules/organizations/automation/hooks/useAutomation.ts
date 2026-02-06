import { useState, useCallback } from 'react';
import {
  AutomationRule,
  TriggerType,
  TriggerEvent,
  ActionType,
  LogicalOperator,
  ConditionType,
  ComparisonOperator,
} from '../types';

// Mock data для демонстрации
const MOCK_RULES: AutomationRule[] = [
  {
    id: 'rule-1',
    name: 'Приветственный бонус',
    description: 'Начисление бонусов при регистрации',
    trigger: {
      type: TriggerType.EVENT,
      event: TriggerEvent.BALANCE_TOPPED_UP,
    },
    conditions: null,
    actions: [
      {
        type: ActionType.ADD_BONUS,
        amount: 100,
      },
    ],
    enabled: true,
    createdAt: Date.now() - 30 * 24 * 60 * 60 * 1000,
    updatedAt: Date.now() - 30 * 24 * 60 * 60 * 1000,
  },
  {
    id: 'rule-2',
    name: 'Кешбэк для VIP',
    description: 'Кешбэк 5% для группы VIP',
    trigger: {
      type: TriggerType.EVENT,
      event: TriggerEvent.PURCHASE_MADE,
    },
    conditions: {
      id: 'cond-group-1',
      operator: LogicalOperator.AND,
      conditions: [
        {
          id: 'cond-1',
          type: ConditionType.USER_GROUP,
          operator: ComparisonOperator.EQUALS,
          groupId: 'group-vip',
        },
      ],
    },
    actions: [
      {
        type: ActionType.ADD_BONUS,
        formula: '{{order_total}} * 0.05',
      },
    ],
    enabled: true,
    createdAt: Date.now() - 20 * 24 * 60 * 60 * 1000,
    updatedAt: Date.now() - 20 * 24 * 60 * 60 * 1000,
  },
];

export const useAutomation = () => {
  const [rules, setRules] = useState<AutomationRule[]>(MOCK_RULES);

  const addRule = useCallback(
    (ruleData: Omit<AutomationRule, 'id' | 'createdAt' | 'updatedAt'>) => {
      const newRule: AutomationRule = {
        ...ruleData,
        id: `rule-${Date.now()}`,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };

      setRules((prev) => [...prev, newRule]);
    },
    []
  );

  const updateRule = useCallback((id: string, ruleData: Partial<AutomationRule>) => {
    setRules((prev) =>
      prev.map((rule) => {
        if (rule.id !== id) return rule;

        const updated = {
          ...rule,
          ...ruleData,
          updatedAt: Date.now(),
        };

        // Гарантируем, что триггер всегда присутствует
        if (!updated.trigger && rule.trigger) {
          updated.trigger = rule.trigger;
        }

        // Гарантируем, что actions всегда массив
        if (!updated.actions || updated.actions.length === 0) {
          updated.actions = rule.actions || [];
        }

        return updated;
      })
    );
  }, []);

  const deleteRule = useCallback((id: string) => {
    setRules((prev) => prev.filter((rule) => rule.id !== id));
  }, []);

  const toggleRuleEnabled = useCallback((id: string, enabled: boolean) => {
    setRules((prev) =>
      prev.map((rule) =>
        rule.id === id
          ? {
              ...rule,
              enabled,
              updatedAt: Date.now(),
            }
          : rule
      )
    );
  }, []);

  return {
    rules,
    addRule,
    updateRule,
    deleteRule,
    toggleRuleEnabled,
  };
};
