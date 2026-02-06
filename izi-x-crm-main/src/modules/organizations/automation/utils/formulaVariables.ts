import { Trigger, TriggerEvent, TriggerType, ConditionGroup, FormulaVariable } from '../types';

// Получение переменных для триггера
export const getTriggerVariables = (trigger: Trigger): FormulaVariable[] => {
  if (trigger.type === TriggerType.SCHEDULER) {
    return [];
  }

  switch (trigger.event) {
    case TriggerEvent.BALANCE_TOPPED_UP:
      return [
        { key: 'topup_amount', label: 'Сумма пополнения', description: 'Сумма пополнения баланса' },
      ];

    case TriggerEvent.PURCHASE_MADE:
      return [
        { key: 'order_total', label: 'Сумма заказа', description: 'Общая сумма заказа' },
        {
          key: 'paid_with_bonuses',
          label: 'Оплачено бонусами',
          description: 'Сумма, оплаченная бонусами',
        },
        {
          key: 'paid_with_real',
          label: 'Оплачено реальными',
          description: 'Сумма, оплаченная реальными деньгами',
        },
      ];

    case TriggerEvent.BALANCE_WITHDRAWN:
      return [
        {
          key: 'withdrawal_amount',
          label: 'Сумма операции',
          description: 'Сумма вывода с баланса',
        },
      ];

    case TriggerEvent.GROUP_ASSIGNED:
      return [];

    case TriggerEvent.SESSION_ENDED:
      return [
        {
          key: 'session_duration',
          label: 'Длительность сессии в секундах',
          description: 'Время сессии в секундах',
        },
      ];

    default:
      return [];
  }
};

// Получение переменных из условий
// Возвращает ВСЕ возможные переменные из типов условий, независимо от использования
export const getConditionVariables = (_conditions: ConditionGroup | null): FormulaVariable[] => {
  // Возвращаем все возможные переменные из типов условий
  return [
    { key: 'total_hours', label: 'Сыграно часов', description: 'Общее количество часов' },
    { key: 'visit_count', label: 'Количество сессий', description: 'Общее количество посещений' },
    {
      key: 'total_spent',
      label: 'Потрачено средств',
      description: 'Общая сумма потраченных средств',
    },
    // USER_GROUP не является числовой переменной, поэтому не включаем
  ];
};

// Объединение всех переменных
export const getAllFormulaVariables = (
  trigger: Trigger,
  conditions: ConditionGroup | null
): FormulaVariable[] => {
  const triggerVars = getTriggerVariables(trigger);
  const conditionVars = getConditionVariables(conditions);

  // Объединяем, убирая дубликаты по key
  const allVars = [...triggerVars, ...conditionVars];
  const uniqueVars = new Map<string, FormulaVariable>();

  allVars.forEach((v) => {
    if (!uniqueVars.has(v.key)) {
      uniqueVars.set(v.key, v);
    }
  });

  return Array.from(uniqueVars.values());
};
