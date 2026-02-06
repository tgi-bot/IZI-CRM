import { useState, useMemo } from 'react';
import type { PromoCode } from '../types';
import { MOCK_PROMO_CODES } from '../mocks';

/**
 * Hook for managing promo codes state
 */
export const usePromoCodes = () => {
  const [promoCodes, setPromoCodes] = useState<PromoCode[]>(MOCK_PROMO_CODES);
  const [inventoryView, setInventoryView] = useState<'active' | 'archive'>('active');
  const [isPromoCodeModalOpen, setIsPromoCodeModalOpen] = useState(false);
  const [promoCodeForm, setPromoCodeForm] = useState<Partial<PromoCode>>({});
  const [promoCodeErrors, setPromoCodeErrors] = useState<Record<string, string>>({});
  const [isSavingPromoCode, setIsSavingPromoCode] = useState(false);
  const [promoCodeSaveError, setPromoCodeSaveError] = useState<string | null>(null);

  const activePromoCodes = useMemo(() => promoCodes.filter((p) => !p.isArchived), [promoCodes]);

  const archivedPromoCodes = useMemo(() => promoCodes.filter((p) => p.isArchived), [promoCodes]);

  const hasArchived = useMemo(() => promoCodes.some((p) => p.isArchived), [promoCodes]);

  const filteredPromoCodes = useMemo(() => {
    return inventoryView === 'active' ? activePromoCodes : archivedPromoCodes;
  }, [inventoryView, activePromoCodes, archivedPromoCodes]);

  const toggleArchivePromoCode = (promoCodeId: string) => {
    setPromoCodes((prev) =>
      prev.map((p) => (p.id === promoCodeId ? { ...p, isArchived: !p.isArchived } : p))
    );
  };

  const openPromoCodeModal = (promoCode?: PromoCode) => {
    if (promoCode) {
      // При редактировании не сохраняем isActive (он computed)
      // eslint-disable-next-line unused-imports/no-unused-vars
      const { isActive, ...rest } = promoCode;

      setPromoCodeForm({ ...rest });
    } else {
      setPromoCodeForm({
        code: '',
        bonusAmount: 0,
        isArchived: false,
        clubIds: null,
        validFrom: null,
        validUntil: null,
        usedCount: 0,
        maxUses: null,
      });
    }

    setPromoCodeErrors({});
    setIsPromoCodeModalOpen(true);
  };

  const savePromoCode = async () => {
    const errors: Record<string, string> = {};

    if (!promoCodeForm.code?.trim()) {
      errors.code = 'Введите код промокода';
    }

    if (!promoCodeForm.bonusAmount || promoCodeForm.bonusAmount <= 0) {
      errors.bonusAmount = 'Размер бонусов должен быть больше 0';
    }

    if (promoCodeForm.validFrom && promoCodeForm.validUntil) {
      if (promoCodeForm.validFrom > promoCodeForm.validUntil) {
        errors.validUntil = 'Дата окончания должна быть позже даты начала';
      }
    }

    if (promoCodeForm.maxUses !== null && promoCodeForm.maxUses !== undefined) {
      if (promoCodeForm.maxUses <= 0) {
        errors.maxUses = 'Максимальное количество использований должно быть больше 0';
      }
    }

    if (Object.keys(errors).length > 0) {
      setPromoCodeErrors(errors);

      return;
    }

    setIsSavingPromoCode(true);
    setPromoCodeSaveError(null);

    try {
      // Имитация загрузки
      await new Promise((resolve) => setTimeout(resolve, 500 + Math.random() * 500));

      // Имитация случайной ошибки сети (20% вероятность)
      if (Math.random() < 0.2) {
        throw new Error(
          'Ошибка сети: не удалось сохранить промокод. Проверьте подключение к интернету.'
        );
      }

      // Вычисляем isActive на основе isArchived и дат
      const computeIsActive = (form: Partial<PromoCode>): boolean => {
        if (form.isArchived) {
          return false;
        }

        const now = Date.now();
        const validFrom = form.validFrom ?? null;
        const validUntil = form.validUntil ?? null;

        if (validFrom && now < validFrom) {
          return false; // Еще не начался
        }

        if (validUntil && now > validUntil) {
          return false; // Уже закончился
        }

        return true;
      };

      if (promoCodeForm.id) {
        // Редактирование существующего промокода
        setPromoCodes((prev) =>
          prev.map((p) => {
            if (p.id === promoCodeForm.id) {
              return {
                ...p,
                ...promoCodeForm,
                isActive: computeIsActive(promoCodeForm),
              } as PromoCode;
            }

            return p;
          })
        );
      } else {
        // Создание нового промокода
        const newPromoCode: PromoCode = {
          ...(promoCodeForm as Omit<PromoCode, 'isActive'>),
          id: `promo-${Date.now()}`,
          createdAt: Date.now(),
          isActive: computeIsActive(promoCodeForm),
        };

        setPromoCodes((prev) => [...prev, newPromoCode]);
      }

      setIsPromoCodeModalOpen(false);
      setPromoCodeForm({});
      setPromoCodeErrors({});
    } catch (error) {
      setPromoCodeSaveError(
        error instanceof Error ? error.message : 'Произошла ошибка при сохранении промокода'
      );
    } finally {
      setIsSavingPromoCode(false);
    }
  };

  return {
    promoCodes: filteredPromoCodes,
    allPromoCodes: promoCodes,
    inventoryView,
    setInventoryView,
    hasArchived,
    toggleArchivePromoCode,
    isPromoCodeModalOpen,
    setIsPromoCodeModalOpen,
    promoCodeForm,
    setPromoCodeForm,
    promoCodeErrors,
    openPromoCodeModal,
    savePromoCode,
    isSavingPromoCode,
    promoCodeSaveError,
    setPromoCodeSaveError,
  };
};
