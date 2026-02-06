import React from 'react';
import type { FC } from 'react';
import { Loader2 } from 'lucide-react';
import { Input, Select, DatePicker } from 'antd';
import dayjs from 'dayjs';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  Button,
  Field,
  FieldLabel,
  FieldDescription,
  FieldGroup,
  FieldSet,
  FieldLegend,
  Alert,
  AlertDescription,
} from '@/src/components';
import type { PromoCode } from '../types';

export interface PromoCodeModalViewProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: () => void;
  promoCode: Partial<PromoCode>;
  setPromoCode: (promoCode: Partial<PromoCode>) => void;
  errors: Record<string, string>;
  isLoading?: boolean;
  error?: string | null;
  onErrorClose?: () => void;
  clubOptions?: Array<{ value: string; label: string }>;
}
/**
 * PromoCodeModalView component
 * Modal for creating and editing promo codes
 */
export const PromoCodeModalView: FC<PromoCodeModalViewProps> = ({
  isOpen,
  onClose,
  onSave,
  promoCode,
  setPromoCode,
  errors,
  isLoading = false,
  error,
  onErrorClose,
  clubOptions = [],
}) => {
  const isEditMode = !!promoCode.id;

  const handleDateChange = (field: 'validFrom' | 'validUntil', value: string | null) => {
    setPromoCode({
      ...promoCode,
      [field]: value ? new Date(value).getTime() : null,
    });
  };

  const handleClubIdsChange = (value: string[]) => {
    // Пустой массив = во всех клубах (null)
    setPromoCode({
      ...promoCode,
      clubIds: value.length > 0 ? value : null,
    });
  };

  const getClubIdsValue = (): string[] => {
    // null или пустой массив = во всех клубах, возвращаем пустой массив для multiselect
    return promoCode.clubIds || [];
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEditMode ? 'Редактировать промокод' : 'Новый промокод'}</DialogTitle>
        </DialogHeader>

        {error && (
          <Alert variant="destructive" className="mb-4">
            <AlertDescription>
              {error}
              {onErrorClose && (
                <button onClick={onErrorClose} className="ml-2 underline" type="button">
                  Закрыть
                </button>
              )}
            </AlertDescription>
          </Alert>
        )}

        <div className="space-y-6 py-4">
          <FieldSet>
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="code">
                  Код промокода <span className="text-destructive">*</span>
                </FieldLabel>
                <Input
                  id="code"
                  value={promoCode.code || ''}
                  onChange={(e) =>
                    setPromoCode({
                      ...promoCode,
                      code: e.target.value.toUpperCase().trim(),
                    })
                  }
                  placeholder="WELCOME2024"
                  disabled={isEditMode}
                />
                {errors.code && (
                  <FieldDescription className="text-destructive">{errors.code}</FieldDescription>
                )}
              </Field>

              <Field>
                <FieldLabel htmlFor="bonusAmount">
                  Размер бонусов (₽) <span className="text-destructive">*</span>
                </FieldLabel>
                <Input
                  id="bonusAmount"
                  type="number"
                  value={promoCode.bonusAmount || ''}
                  onChange={(e) => {
                    const value = e.target.value;
                    const numValue = value === '' ? 0 : parseInt(value, 10);

                    setPromoCode({
                      ...promoCode,
                      bonusAmount: isNaN(numValue) ? 0 : numValue,
                    });
                  }}
                  placeholder="Введите число"
                  min={0}
                />
                {errors.bonusAmount && (
                  <FieldDescription className="text-destructive">
                    {errors.bonusAmount}
                  </FieldDescription>
                )}
              </Field>
            </FieldGroup>
          </FieldSet>

          <FieldSet>
            <FieldLegend>Ограничения</FieldLegend>
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="clubIds">Доступно в клубах</FieldLabel>
                <Select
                  id="clubIds"
                  mode="multiple"
                  value={getClubIdsValue()}
                  onChange={handleClubIdsChange}
                  placeholder="Выберите клубы (оставьте пустым для всех клубов)"
                  options={
                    clubOptions.length > 0
                      ? clubOptions
                      : [
                          { value: 'club-1', label: 'Клуб 1' },
                          { value: 'club-2', label: 'Клуб 2' },
                          { value: 'club-3', label: 'Клуб 3' },
                          { value: 'club-4', label: 'Клуб 4' },
                          { value: 'club-5', label: 'Клуб 5' },
                        ]
                  }
                  className="w-full"
                />
                <FieldDescription>
                  Оставьте пустым для доступа во всех клубах без ограничений
                </FieldDescription>
                {errors.clubIds && (
                  <FieldDescription className="text-destructive">{errors.clubIds}</FieldDescription>
                )}
              </Field>

              <Field>
                <FieldLabel htmlFor="validFrom">Дата начала действия</FieldLabel>
                <DatePicker
                  value={promoCode.validFrom ? dayjs(new Date(promoCode.validFrom)) : null}
                  onChange={(date) =>
                    handleDateChange('validFrom', date ? date.format('YYYY-MM-DD') : null)
                  }
                  placeholder="Не ограничено"
                  className="w-full"
                />
                {errors.validFrom && (
                  <FieldDescription className="text-destructive">
                    {errors.validFrom}
                  </FieldDescription>
                )}
              </Field>

              <Field>
                <FieldLabel htmlFor="validUntil">Дата окончания действия</FieldLabel>
                <DatePicker
                  value={promoCode.validUntil ? dayjs(new Date(promoCode.validUntil)) : null}
                  onChange={(date) =>
                    handleDateChange('validUntil', date ? date.format('YYYY-MM-DD') : null)
                  }
                  placeholder="Не ограничено"
                  className="w-full"
                />
                {errors.validUntil && (
                  <FieldDescription className="text-destructive">
                    {errors.validUntil}
                  </FieldDescription>
                )}
              </Field>

              <Field>
                <FieldLabel htmlFor="maxUses">Максимальное количество использований</FieldLabel>
                <Input
                  id="maxUses"
                  type="number"
                  value={promoCode.maxUses ?? ''}
                  onChange={(e) => {
                    const value = e.target.value;

                    if (value === '') {
                      setPromoCode({
                        ...promoCode,
                        maxUses: null,
                      });
                    } else {
                      const numValue = parseInt(value, 10);

                      setPromoCode({
                        ...promoCode,
                        maxUses: isNaN(numValue) ? null : numValue,
                      });
                    }
                  }}
                  placeholder="Введите число"
                  min={1}
                />
                <FieldDescription>
                  Оставьте пустым для неограниченного количества использований
                </FieldDescription>
                {errors.maxUses && (
                  <FieldDescription className="text-destructive">{errors.maxUses}</FieldDescription>
                )}
              </Field>
            </FieldGroup>
          </FieldSet>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={isLoading}>
            Отмена
          </Button>
          <Button onClick={onSave} disabled={isLoading}>
            {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {isEditMode ? 'Сохранить' : 'Создать'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
