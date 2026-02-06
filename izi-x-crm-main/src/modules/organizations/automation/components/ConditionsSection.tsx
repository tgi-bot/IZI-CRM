import React from 'react';
import type { FC, ReactNode } from 'react';
import { Button } from 'antd';
import { Plus, Trash2 } from 'lucide-react';
import { NumberInput, Select } from '@/src/components';
import {
  ConditionGroup,
  Condition,
  ConditionType,
  ComparisonOperator,
  LogicalOperator,
  TotalHoursCondition,
  VisitCountCondition,
  TotalSpentCondition,
  UserGroupCondition,
  CurrentBalanceCondition,
  BonusBalanceCondition,
} from '../types';

interface ConditionsSectionProps {
  conditions: ConditionGroup | null;
  onChange: (conditions: ConditionGroup | null) => void;
  availableGroups?: Array<{ id: string; name: string }>;
  availableProductTypes?: Array<{ id: string; name: string }>;
}

const generateId = () => `condition-${Date.now()}-${Math.random()}`;

const operatorOptions = [
  { label: '≥', value: ComparisonOperator.GREATER_THAN_OR_EQUAL },
  { label: '>', value: ComparisonOperator.GREATER_THAN },
  { label: '≤', value: ComparisonOperator.LESS_THAN_OR_EQUAL },
  { label: '<', value: ComparisonOperator.LESS_THAN },
  { label: '=', value: ComparisonOperator.EQUALS },
  { label: '≠', value: ComparisonOperator.NOT_EQUALS },
];

const conditionTypeOptions = [
  { label: 'Сыграно часов', value: ConditionType.TOTAL_HOURS },
  { label: 'Потрачено средств', value: ConditionType.TOTAL_SPENT },
  { label: 'Количество сессий', value: ConditionType.VISIT_COUNT },
  { label: 'Группа пользователя', value: ConditionType.USER_GROUP },
  { label: 'Реальный баланс', value: ConditionType.CURRENT_BALANCE },
  { label: 'Бонусный баланс', value: ConditionType.BONUS_BALANCE },
];

export const ConditionsSection: FC<ConditionsSectionProps> = ({
  conditions,
  onChange,
  availableGroups = [],
  availableProductTypes: _availableProductTypes = [],
}) => {
  const handleAddCondition = (groupId?: string) => {
    const newCondition: TotalHoursCondition = {
      id: generateId(),
      type: ConditionType.TOTAL_HOURS,
      operator: ComparisonOperator.GREATER_THAN_OR_EQUAL,
      value: 0,
    };

    if (!conditions) {
      onChange({
        id: generateId(),
        operator: LogicalOperator.AND,
        conditions: [newCondition],
      });

      return;
    }

    const addToGroup = (group: ConditionGroup): ConditionGroup => {
      if (groupId && group.id === groupId) {
        return {
          ...group,
          conditions: [...group.conditions, newCondition],
        };
      }

      return {
        ...group,
        conditions: group.conditions.map((c) => {
          if ('conditions' in c) {
            return addToGroup(c as ConditionGroup);
          }

          return c;
        }),
      };
    };

    onChange(addToGroup(conditions));
  };

  const handleAddGroup = (parentGroupId?: string) => {
    const newGroup: ConditionGroup = {
      id: generateId(),
      operator: LogicalOperator.AND,
      conditions: [],
    };

    if (!conditions) {
      onChange(newGroup);

      return;
    }

    const addToGroup = (group: ConditionGroup): ConditionGroup => {
      if (parentGroupId && group.id === parentGroupId) {
        return {
          ...group,
          conditions: [...group.conditions, newGroup],
        };
      }

      return {
        ...group,
        conditions: group.conditions.map((c) => {
          if ('conditions' in c) {
            return addToGroup(c as ConditionGroup);
          }

          return c;
        }),
      };
    };

    onChange(addToGroup(conditions));
  };

  const handleRemoveCondition = (conditionId: string, _groupId?: string) => {
    if (!conditions) return;

    const removeFromGroup = (group: ConditionGroup): ConditionGroup | null => {
      const filtered = group.conditions
        .filter((c) => {
          if ('conditions' in c) {
            return true; // Сохраняем группы, обработаем их рекурсивно
          }

          return c.id !== conditionId;
        })
        .map((c) => {
          if ('conditions' in c) {
            const updated = removeFromGroup(c as ConditionGroup);

            return updated || c;
          }

          return c;
        })
        .filter((c) => {
          if ('conditions' in c) {
            return (c as ConditionGroup).conditions.length > 0;
          }

          return true;
        });

      if (filtered.length === 0) {
        return null;
      }

      return {
        ...group,
        conditions: filtered,
      };
    };

    const updated = removeFromGroup(conditions);

    onChange(updated);
  };

  const handleRemoveGroup = (groupId: string) => {
    if (!conditions) return;

    if (conditions.id === groupId) {
      onChange(null);

      return;
    }

    const removeFromGroup = (group: ConditionGroup): ConditionGroup | null => {
      const filtered = group.conditions
        .filter((c) => {
          if ('conditions' in c) {
            return (c as ConditionGroup).id !== groupId;
          }

          return true;
        })
        .map((c) => {
          if ('conditions' in c) {
            const updated = removeFromGroup(c as ConditionGroup);

            return updated || c;
          }

          return c;
        })
        .filter((c) => {
          if ('conditions' in c) {
            return (c as ConditionGroup).conditions.length > 0;
          }

          return true;
        });

      if (filtered.length === 0) {
        return null;
      }

      return {
        ...group,
        conditions: filtered,
      };
    };

    const updated = removeFromGroup(conditions);

    onChange(updated);
  };

  const handleUpdateCondition = (conditionId: string, updates: Partial<Condition>) => {
    if (!conditions) return;

    const updateInGroup = (group: ConditionGroup): ConditionGroup => {
      return {
        ...group,
        conditions: group.conditions.map((c) => {
          if ('conditions' in c) {
            return updateInGroup(c as ConditionGroup);
          }

          if (c.id === conditionId) {
            return { ...c, ...updates } as Condition;
          }

          return c;
        }),
      };
    };

    onChange(updateInGroup(conditions));
  };

  const handleUpdateGroupOperator = (groupId: string, operator: LogicalOperator) => {
    if (!conditions) return;

    const updateGroup = (group: ConditionGroup): ConditionGroup => {
      if (group.id === groupId) {
        return { ...group, operator };
      }

      return {
        ...group,
        conditions: group.conditions.map((c) => {
          if ('conditions' in c) {
            return updateGroup(c as ConditionGroup);
          }

          return c;
        }),
      };
    };

    onChange(updateGroup(conditions));
  };

  const renderCondition = (condition: Condition, groupId: string) => {
    return (
      <div
        key={condition.id}
        className="flex items-center gap-2 p-3 border rounded-lg bg-background"
      >
        <Select
          value={condition.type}
          onChange={(type) => {
            let newCondition: Condition;

            switch (type) {
              case ConditionType.TOTAL_HOURS:
                newCondition = {
                  id: condition.id,
                  type: ConditionType.TOTAL_HOURS,
                  operator: ComparisonOperator.GREATER_THAN_OR_EQUAL,
                  value: 0,
                };
                break;
              case ConditionType.VISIT_COUNT:
                newCondition = {
                  id: condition.id,
                  type: ConditionType.VISIT_COUNT,
                  operator: ComparisonOperator.GREATER_THAN_OR_EQUAL,
                  value: 0,
                };
                break;
              case ConditionType.TOTAL_SPENT:
                newCondition = {
                  id: condition.id,
                  type: ConditionType.TOTAL_SPENT,
                  operator: ComparisonOperator.GREATER_THAN_OR_EQUAL,
                  value: 0,
                };
                break;
              case ConditionType.USER_GROUP:
                newCondition = {
                  id: condition.id,
                  type: ConditionType.USER_GROUP,
                  operator: ComparisonOperator.EQUALS,
                  groupId: availableGroups[0]?.id || '',
                };
                break;
              case ConditionType.CURRENT_BALANCE:
                newCondition = {
                  id: condition.id,
                  type: ConditionType.CURRENT_BALANCE,
                  operator: ComparisonOperator.GREATER_THAN_OR_EQUAL,
                  value: 0,
                };
                break;
              case ConditionType.BONUS_BALANCE:
                newCondition = {
                  id: condition.id,
                  type: ConditionType.BONUS_BALANCE,
                  operator: ComparisonOperator.GREATER_THAN_OR_EQUAL,
                  value: 0,
                };
                break;
              default:
                return;
            }

            handleUpdateCondition(condition.id, newCondition);
          }}
          options={conditionTypeOptions}
          style={{ width: 200 }}
        />

        {[
          ConditionType.TOTAL_HOURS,
          ConditionType.VISIT_COUNT,
          ConditionType.TOTAL_SPENT,
          ConditionType.CURRENT_BALANCE,
          ConditionType.BONUS_BALANCE,
        ].includes(condition.type) && (
          <>
            <Select
              value={
                (
                  condition as
                    | TotalHoursCondition
                    | VisitCountCondition
                    | TotalSpentCondition
                    | CurrentBalanceCondition
                    | BonusBalanceCondition
                ).operator
              }
              onChange={(op) => {
                handleUpdateCondition(condition.id, { operator: op });
              }}
              options={operatorOptions}
              style={{ width: 100 }}
            />
            <NumberInput
              value={
                (
                  condition as
                    | TotalHoursCondition
                    | VisitCountCondition
                    | TotalSpentCondition
                    | CurrentBalanceCondition
                    | BonusBalanceCondition
                ).value
              }
              onChange={(value) => {
                handleUpdateCondition(condition.id, { value: value ?? 0 });
              }}
              min={0}
              controls={false}
              style={{ width: 150 }}
            />
          </>
        )}

        {condition.type === ConditionType.USER_GROUP && (
          <Select
            value={(condition as UserGroupCondition).groupId}
            onChange={(groupId) => {
              handleUpdateCondition(condition.id, { groupId });
            }}
            options={availableGroups.map((g) => ({ label: g.name, value: g.id }))}
            style={{ width: 200 }}
            placeholder="Выберите группу"
          />
        )}

        <Button
          type="text"
          size="small"
          icon={<Trash2 size={14} />}
          onClick={() => handleRemoveCondition(condition.id, groupId)}
          danger
          title="Удалить условие"
        />
      </div>
    );
  };

  const renderGroup = (group: ConditionGroup, depth: number = 0): ReactNode => {
    return (
      <div
        key={group.id}
        className="border rounded-lg p-4 space-y-3 bg-muted/30"
        style={{ marginLeft: depth * 20 }}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Select
              value={group.operator}
              onChange={(op) => handleUpdateGroupOperator(group.id, op)}
              options={[
                { label: 'И (AND)', value: LogicalOperator.AND },
                { label: 'ИЛИ (OR)', value: LogicalOperator.OR },
              ]}
              style={{ width: 150 }}
            />
          </div>
          <div className="flex items-center gap-2">
            <Button
              type="dashed"
              size="small"
              icon={<Plus size={14} />}
              onClick={() => handleAddCondition(group.id)}
            >
              Условие
            </Button>
            <Button
              type="dashed"
              size="small"
              icon={<Plus size={14} />}
              onClick={() => handleAddGroup(group.id)}
            >
              Группа
            </Button>
            {depth > 0 && (
              <Button
                type="text"
                size="small"
                icon={<Trash2 size={14} />}
                onClick={() => handleRemoveGroup(group.id)}
                danger
                title="Удалить группу"
              />
            )}
          </div>
        </div>

        <div className="space-y-2">
          {group.conditions.map((c) => {
            if ('conditions' in c) {
              return renderGroup(c as ConditionGroup, depth + 1);
            }

            return renderCondition(c as Condition, group.id);
          })}
        </div>
      </div>
    );
  };

  if (!conditions) {
    return (
      <div className="space-y-4">
        <Button type="dashed" icon={<Plus size={14} />} onClick={() => handleAddCondition()} block>
          Условие
        </Button>
        <Button type="dashed" icon={<Plus size={14} />} onClick={() => handleAddGroup()} block>
          Группа
        </Button>
      </div>
    );
  }

  return <div className="space-y-4">{renderGroup(conditions, 0)}</div>;
};
