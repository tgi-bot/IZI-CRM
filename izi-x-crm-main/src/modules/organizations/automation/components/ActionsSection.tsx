import React from 'react';
import type { FC } from 'react';
import { Button, Input } from 'antd';
import { Plus, Trash2 } from 'lucide-react';
import { Field, FieldLabel, FieldContent, Select } from '@/src/components';
import {
  Action,
  ActionType,
  Trigger,
  ConditionGroup,
  AddBonusAction,
  AssignGroupAction,
  SendPushAction,
} from '../types';
import { FormulaBuilder } from './FormulaBuilder';
import { getAllFormulaVariables } from '../utils/formulaVariables';

interface ActionsSectionProps {
  actions: Action[];
  onChange: (actions: Action[]) => void;
  trigger: Trigger;
  conditions: ConditionGroup | null;
  availableGroups?: Array<{ id: string; name: string }>;
}

export const ActionsSection: FC<ActionsSectionProps> = ({
  actions,
  onChange,
  trigger,
  conditions,
  availableGroups = [],
}) => {
  const formulaVariables = getAllFormulaVariables(trigger, conditions);
  const actionTypeOptions = [
    { label: 'Начислить бонусы', value: ActionType.ADD_BONUS },
    { label: 'Присвоить группу', value: ActionType.ASSIGN_GROUP },
    { label: 'Отвязать группу', value: ActionType.UNASSIGN_GROUP },
    { label: 'Отправить push', value: ActionType.SEND_PUSH },
  ];

  const handleAddAction = () => {
    const newAction: Action = {
      type: ActionType.ADD_BONUS,
      formula: null,
    };

    onChange([...actions, newAction]);
  };

  const handleRemoveAction = (index: number) => {
    onChange(actions.filter((_, i) => i !== index));
  };

  const handleUpdateAction = (index: number, updates: Partial<Action>) => {
    const updated = [...actions];

    updated[index] = { ...updated[index], ...updates } as Action;
    onChange(updated);
  };

  const renderAction = (action: Action, index: number) => {
    return (
      <div key={index} className="border rounded-lg p-4 space-y-3 bg-background">
        <div className="flex items-start justify-between">
          <div className="flex-1 space-y-3">
            <Field>
              <FieldLabel>Тип действия</FieldLabel>
              <FieldContent>
                <Select
                  value={action.type}
                  onChange={(type) => {
                    // При смене типа нужно сбросить параметры
                    let baseAction: Partial<Action> = { type: type as ActionType };

                    switch (type) {
                      case ActionType.ADD_BONUS:
                        baseAction = { ...baseAction, formula: null } as Partial<AddBonusAction>;
                        break;
                      case ActionType.ASSIGN_GROUP:
                        baseAction = {
                          ...baseAction,
                          groupId: availableGroups[0]?.id || '',
                        } as Partial<AssignGroupAction>;
                        break;
                      case ActionType.UNASSIGN_GROUP:
                        // Нет параметров для отвязки группы
                        break;
                      case ActionType.SEND_PUSH:
                        baseAction = { ...baseAction, message: '' } as Partial<SendPushAction>;
                        break;
                    }

                    handleUpdateAction(index, baseAction);
                  }}
                  options={actionTypeOptions}
                  style={{ width: '100%' }}
                />
              </FieldContent>
            </Field>

            {action.type === ActionType.ADD_BONUS && (
              <Field>
                <FieldLabel>Формула начисления бонусов</FieldLabel>
                <FieldContent>
                  <FormulaBuilder
                    variables={formulaVariables}
                    value={action.formula || null}
                    onChange={(formula) => handleUpdateAction(index, { formula })}
                  />
                </FieldContent>
              </Field>
            )}

            {action.type === ActionType.ASSIGN_GROUP && (
              <Field>
                <FieldLabel>Группа</FieldLabel>
                <FieldContent>
                  <Select
                    value={action.groupId}
                    onChange={(groupId) => handleUpdateAction(index, { groupId })}
                    options={availableGroups.map((g) => ({ label: g.name, value: g.id }))}
                    style={{ width: '100%' }}
                    placeholder="Выберите группу"
                  />
                </FieldContent>
              </Field>
            )}

            {action.type === ActionType.UNASSIGN_GROUP && (
              <div className="text-sm text-muted-foreground">
                Группа пользователя будет отвязана
              </div>
            )}

            {action.type === ActionType.SEND_PUSH && (
              <Field>
                <FieldLabel>Сообщение</FieldLabel>
                <FieldContent>
                  <Input
                    value={action.message || ''}
                    onChange={(e) => handleUpdateAction(index, { message: e.target.value })}
                    placeholder="Текст push-уведомления"
                    minLength={1}
                    maxLength={120}
                    showCount
                  />
                  {action.message !== undefined && action.message.length === 0 && (
                    <div className="text-xs text-destructive mt-1">
                      Сообщение должно содержать минимум 1 символ
                    </div>
                  )}
                </FieldContent>
              </Field>
            )}
          </div>

          <Button
            type="text"
            size="small"
            icon={<Trash2 size={14} />}
            onClick={() => handleRemoveAction(index)}
            danger
            className="ml-2"
          />
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {actions.map((action, index) => renderAction(action, index))}

      <Button type="dashed" icon={<Plus size={14} />} onClick={handleAddAction} block>
        Добавить действие
      </Button>
    </div>
  );
};
