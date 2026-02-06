import React from 'react';
import type { FC } from 'react';
import { Field, FieldLabel, FieldContent, Select } from '@/src/components';
import { Trigger, TriggerType, TriggerEvent } from '../types';

interface TriggerSectionProps {
  trigger: Trigger;
  onChange: (trigger: Trigger) => void;
}

export const TriggerSection: FC<TriggerSectionProps> = ({ trigger, onChange }) => {
  const eventOptions = [
    { label: 'Пополнение баланса', value: TriggerEvent.BALANCE_TOPPED_UP },
    { label: 'Оплата заказа', value: TriggerEvent.PURCHASE_MADE },
    { label: 'Вывод с баланса', value: TriggerEvent.BALANCE_WITHDRAWN },
    { label: 'Присвоена группа', value: TriggerEvent.GROUP_ASSIGNED },
    { label: 'Отвязана группа', value: TriggerEvent.GROUP_UNASSIGNED },
    { label: 'Завершена сессия', value: TriggerEvent.SESSION_ENDED },
  ];

  const handleEventChange = (event: TriggerEvent) => {
    onChange({
      type: TriggerType.EVENT,
      event,
    });
  };

  return (
    <div className="space-y-4">
      <Field>
        <FieldLabel>Событие клиента</FieldLabel>
        <FieldContent>
          <Select
            value={trigger.type === TriggerType.EVENT ? trigger.event : undefined}
            onChange={handleEventChange}
            options={eventOptions}
            style={{ width: '100%' }}
            placeholder="Выберите событие"
          />
        </FieldContent>
      </Field>
    </div>
  );
};
