import { useState, useCallback } from 'react';
import { useStorage } from '@/src/core';

const BAR_ORDERS_MAX_DELIVERY_TIME_MINUTES_KEY = 'barOrdersMaxDeliveryTimeMinutes';
const DEFAULT_VALUE = 10;

/**
 * Хук для работы с настройкой максимального времени выдачи заказа
 * @param initialValue - Начальное значение (если не указано, загружается из localStorage)
 * @returns Объект с текущим значением и функциями для работы с ним
 */
export const useMaxDeliveryTime = (initialValue?: number | undefined) => {
  const { get, set } = useStorage();
  const [maxDeliveryTimeMinutes, setMaxDeliveryTimeMinutes] = useState<number | undefined>(() => {
    if (initialValue !== undefined) {
      return initialValue;
    }

    const saved = get<string>(BAR_ORDERS_MAX_DELIVERY_TIME_MINUTES_KEY, '');

    if (saved === '' || saved === 'null' || saved === 'undefined') {
      return undefined;
    }

    const value = parseInt(saved, 10);

    if (!isNaN(value) && value > 0) {
      return value;
    }

    return DEFAULT_VALUE;
  });

  const saveToStorage = useCallback(
    (value: number | undefined) => {
      if (value === undefined) {
        set(BAR_ORDERS_MAX_DELIVERY_TIME_MINUTES_KEY, '');
      } else {
        set(BAR_ORDERS_MAX_DELIVERY_TIME_MINUTES_KEY, value.toString());
      }

      setMaxDeliveryTimeMinutes(value);
    },
    [set]
  );

  const loadFromStorage = useCallback(() => {
    const saved = get<string>(BAR_ORDERS_MAX_DELIVERY_TIME_MINUTES_KEY, '');

    if (saved === '' || saved === 'null' || saved === 'undefined') {
      return undefined;
    }

    const value = parseInt(saved, 10);

    if (!isNaN(value) && value > 0) {
      return value;
    }

    return DEFAULT_VALUE;
  }, [get]);

  return {
    maxDeliveryTimeMinutes,
    setMaxDeliveryTimeMinutes,
    saveToStorage,
    loadFromStorage,
  };
};
