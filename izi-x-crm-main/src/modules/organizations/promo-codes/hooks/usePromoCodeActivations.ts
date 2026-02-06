import { useState, useMemo, useCallback } from 'react';
import { MOCK_PROMO_CODE_ACTIVATIONS } from '../mocks';

export interface PromoCodeActivationsFilters {
  dateFrom?: string;
  dateTo?: string;
  clientId?: string;
  promoCodeId?: string;
  bonusFrom?: number;
  bonusTo?: number;
}
/**
 * Hook for managing promo code activations state and filters
 */
export const usePromoCodeActivations = () => {
  const [filters, setFilters] = useState<PromoCodeActivationsFilters>({});

  const filteredActivations = useMemo(() => {
    let result = [...MOCK_PROMO_CODE_ACTIVATIONS];

    // Фильтр по дате
    if (filters.dateFrom) {
      const dateFrom = new Date(filters.dateFrom).getTime();

      result = result.filter((activation) => activation.activatedAt >= dateFrom);
    }

    if (filters.dateTo) {
      const dateTo = new Date(filters.dateTo).getTime() + 24 * 60 * 60 * 1000 - 1; // Конец дня

      result = result.filter((activation) => activation.activatedAt <= dateTo);
    }

    // Фильтр по клиенту
    if (filters.clientId) {
      result = result.filter((activation) => activation.clientId === filters.clientId);
    }

    // Фильтр по промокоду
    if (filters.promoCodeId) {
      result = result.filter((activation) => activation.promoCodeId === filters.promoCodeId);
    }

    // Фильтр по бонусам
    if (filters.bonusFrom !== undefined) {
      result = result.filter((activation) => activation.bonusAmount >= filters.bonusFrom!);
    }

    if (filters.bonusTo !== undefined) {
      result = result.filter((activation) => activation.bonusAmount <= filters.bonusTo!);
    }

    return result;
  }, [
    filters.dateFrom,
    filters.dateTo,
    filters.clientId,
    filters.promoCodeId,
    filters.bonusFrom,
    filters.bonusTo,
  ]);

  const updateFilters = useCallback((newFilters: Partial<PromoCodeActivationsFilters>) => {
    setFilters((prev) => ({ ...prev, ...newFilters }));
  }, []);

  const resetFilters = useCallback(() => {
    setFilters({});
  }, []);

  // Получаем уникальные списки для фильтров
  const uniqueClients = useMemo(() => {
    const clientsMap = new Map<string, { id: string; name: string }>();

    MOCK_PROMO_CODE_ACTIVATIONS.forEach((activation) => {
      if (!clientsMap.has(activation.clientId)) {
        clientsMap.set(activation.clientId, {
          id: activation.clientId,
          name: activation.clientName,
        });
      }
    });

    return Array.from(clientsMap.values());
  }, []);

  const uniquePromoCodes = useMemo(() => {
    const codesMap = new Map<string, { id: string; code: string }>();

    MOCK_PROMO_CODE_ACTIVATIONS.forEach((activation) => {
      if (!codesMap.has(activation.promoCodeId)) {
        codesMap.set(activation.promoCodeId, {
          id: activation.promoCodeId,
          code: activation.promoCode,
        });
      }
    });

    return Array.from(codesMap.values());
  }, []);

  return {
    activations: filteredActivations,
    filters,
    updateFilters,
    resetFilters,
    uniqueClients,
    uniquePromoCodes,
  };
};
