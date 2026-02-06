import React, { useEffect, useRef, useState } from 'react';
import type { FC, FormEvent } from 'react';
import { Switch, Input } from 'antd';

const { TextArea } = Input;

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  Button,
  Field,
  FieldLabel,
  FieldContent,
  Select,
} from '@/src/components';
import { TriggerSection } from '../components/TriggerSection';
import { ConditionsSection } from '../components/ConditionsSection';
import { ActionsSection } from '../components/ActionsSection';
import { AutomationRule, TriggerType, TriggerEvent, ActionType } from '../types';
import { Card, CardHeader, CardTitle, CardContent, Separator } from '@/src/components';

interface AutomationRuleFormViewProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (rule: Omit<AutomationRule, 'id' | 'createdAt' | 'updatedAt'>) => void;
  rule?: AutomationRule;
  availableGroups?: Array<{ id: string; name: string }>;
  availableProductTypes?: Array<{ id: string; name: string }>;
  availableClubs?: Array<{ id: string; name: string }>;
}

export const AutomationRuleFormView: FC<AutomationRuleFormViewProps> = ({
  isOpen,
  onClose,
  onSave,
  rule,
  availableGroups = [],
  availableProductTypes = [],
  availableClubs = [],
}) => {
  const dialogContentRef = useRef<HTMLDivElement>(null);

  const getInitialFormData = (): Omit<AutomationRule, 'id' | 'createdAt' | 'updatedAt'> => {
    if (rule) {
      return {
        name: rule.name,
        description: rule.description,
        trigger: rule.trigger,
        conditions: rule.conditions,
        actions: rule.actions,
        enabled: rule.enabled,
        clubIds: rule.clubIds,
      };
    }

    return {
      name: '',
      description: '',
      trigger: {
        type: TriggerType.EVENT,
        event: TriggerEvent.BALANCE_TOPPED_UP,
      },
      conditions: null,
      actions: [
        {
          type: ActionType.ADD_BONUS,
          amount: 0,
        },
      ],
      enabled: true,
      clubIds: null,
    };
  };

  const [formData, setFormData] = useState<Omit<AutomationRule, 'id' | 'createdAt' | 'updatedAt'>>(
    () => getInitialFormData()
  );

  useEffect(() => {
    if (isOpen) {
      setFormData(getInitialFormData());
    }
  }, [isOpen, rule]);

  const validateActions = (): boolean => {
    return formData.actions.every((action) => {
      if (action.type === ActionType.SEND_PUSH) {
        const message = action.message || '';

        return message.length >= 1 && message.length <= 120;
      }

      return true;
    });
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (formData.name.trim() && formData.actions.length > 0 && validateActions()) {
      onSave(formData);
      onClose();
    }
  };

  const canSubmit =
    formData.name.trim().length > 0 && formData.actions.length > 0 && validateActions();

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent
        ref={dialogContentRef}
        className="sm:max-w-[800px] max-h-[90vh] overflow-y-auto"
      >
        <DialogHeader>
          <DialogTitle>
            {rule ? 'Редактировать правило' : 'Создать правило автоматизации'}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6 py-4">
          <div className="space-y-4">
            <Field>
              <FieldLabel>
                Название правила <span className="text-destructive">*</span>
              </FieldLabel>
              <FieldContent>
                <Input
                  value={formData.name}
                  onChange={(e) => setFormData((prev) => ({ ...prev, name: e.target.value }))}
                  placeholder="Например: Приветственный бонус"
                  required
                />
              </FieldContent>
            </Field>

            <Field>
              <FieldLabel>Описание</FieldLabel>
              <FieldContent>
                <TextArea
                  value={formData.description || ''}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, description: e.target.value }))
                  }
                  placeholder="Описание правила (необязательно)"
                  rows={2}
                />
              </FieldContent>
            </Field>

            <Field orientation="horizontal">
              <Switch
                checked={formData.enabled}
                onChange={(checked) => setFormData((prev) => ({ ...prev, enabled: checked }))}
              />
              <FieldLabel>Правило активно</FieldLabel>
            </Field>

            <Field>
              <FieldLabel>Клубы (если не выбрано - применяется во всех)</FieldLabel>
              <FieldContent>
                <Select
                  mode="multiple"
                  value={formData.clubIds || []}
                  onChange={(value) =>
                    setFormData((prev) => ({
                      ...prev,
                      clubIds: value.length > 0 ? value : null,
                    }))
                  }
                  options={availableClubs.map((club) => ({ label: club.name, value: club.id }))}
                  placeholder="Выберите клубы (оставьте пустым для всех)"
                  maxTagCount="responsive"
                  style={{ width: '100%' }}
                  showSearch={{ optionFilterProp: 'label' }}
                  allowClear
                />
              </FieldContent>
            </Field>
          </div>

          <Separator />

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Триггер</CardTitle>
            </CardHeader>
            <CardContent>
              <TriggerSection
                trigger={formData.trigger}
                onChange={(trigger) => setFormData((prev) => ({ ...prev, trigger }))}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Условия (необязательно)</CardTitle>
            </CardHeader>
            <CardContent>
              <ConditionsSection
                conditions={formData.conditions}
                onChange={(conditions) => setFormData((prev) => ({ ...prev, conditions }))}
                availableGroups={availableGroups}
                availableProductTypes={availableProductTypes}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Действия</CardTitle>
            </CardHeader>
            <CardContent>
              <ActionsSection
                actions={formData.actions}
                onChange={(actions) => setFormData((prev) => ({ ...prev, actions }))}
                trigger={formData.trigger}
                conditions={formData.conditions}
                availableGroups={availableGroups}
              />
            </CardContent>
          </Card>
        </form>

        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>
            Отмена
          </Button>
          <Button onClick={handleSubmit} disabled={!canSubmit}>
            Сохранить
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
