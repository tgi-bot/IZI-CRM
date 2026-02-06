import React, { useState, useMemo } from 'react';
import { Input, Select } from 'antd';
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  NumberInput,
  Field,
  FieldLabel,
  FieldContent,
} from '@/src/components';
import { useTransactionTags } from '@/src/modules/clubs/transaction-tags/hooks/useTransactionTags';
import type { ShiftCashboxMetrics } from '../../types';

interface ExpenseModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (data: {
    expenseAmount: number;
    expenseComment?: string;
    expenseTagIds?: string[];
  }) => Promise<{ success: boolean }>;
  cashbox?: ShiftCashboxMetrics;
}

export const ExpenseModal: React.FC<ExpenseModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  cashbox,
}) => {
  const { tags } = useTransactionTags();
  const [expenseAmount, setExpenseAmount] = useState<number | undefined>(undefined);
  const [expenseComment, setExpenseComment] = useState('');
  const [expenseTagIds, setExpenseTagIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const dialogContentRef = React.useRef<HTMLDivElement>(null);

  // Convert transaction tags to Select options
  const tagOptions = useMemo(
    () =>
      tags.map((tag) => ({
        value: tag.id,
        label: tag.title,
      })),
    [tags]
  );

  const currentCash = cashbox?.currentCash ?? 0;

  const handleConfirmClick = () => {
    if (expenseAmount === undefined || expenseAmount <= 0) {
      return;
    }
    if (expenseTagIds.length === 0) {
      return;
    }
    setShowConfirmDialog(true);
  };

  const handleConfirm = async () => {
    if (expenseAmount === undefined || expenseAmount <= 0) {
      return;
    }

    setShowConfirmDialog(false);
    setLoading(true);
    try {
      const result = await onConfirm({
        expenseAmount,
        expenseComment,
        expenseTagIds,
      });
      if (result.success) {
        // Reset form
        setExpenseAmount(undefined);
        setExpenseComment('');
        setExpenseTagIds([]);
        onClose();
      }
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    if (!loading) {
      setExpenseAmount(undefined);
      setExpenseComment('');
      setExpenseTagIds([]);
      onClose();
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => { if (!open) handleClose(); }}>
      <DialogContent className="sm:max-w-[500px]" ref={dialogContentRef}>
        <DialogHeader showCloseButton={false}>
          <DialogTitle>Оформить расход из кассы</DialogTitle>
          <DialogDescription>
            Зафиксируйте служебное изъятие наличных с указанием суммы, назначения и тегов
            транзакции.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Cash information */}
          {cashbox && (
            <div className="rounded-lg border border-border bg-muted/50 p-4">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Наличных в кассе:</span>
                <span className="text-lg font-semibold">
                  {currentCash.toLocaleString('ru-RU')} ₽
                </span>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Field>
              <FieldLabel>
                <div className="flex items-center gap-2">
                  <span>Сумма расхода</span>
                  {currentCash > 0 && (
                    <span className="text-xs font-normal text-muted-foreground">
                      (Макс: {currentCash.toLocaleString('ru-RU')} ₽)
                    </span>
                  )}
                </div>
              </FieldLabel>
              <FieldContent>
                <NumberInput
                  value={expenseAmount}
                  onChange={(value) => setExpenseAmount(value ?? undefined)}
                  min={0}
                  step={50}
                  className="w-full"
                  controls={false}
                  placeholder="Введите сумму расхода"
                  max={currentCash > 0 ? currentCash : undefined}
                />
              </FieldContent>
            </Field>

            <Field>
              <FieldLabel>Теги транзакции</FieldLabel>
              <FieldContent>
                <Select
                  mode="multiple"
                  allowClear
                  value={expenseTagIds}
                  onChange={(values) => setExpenseTagIds(values as string[])}
                  placeholder="Выберите теги"
                  options={tagOptions}
                  style={{ width: '100%' }}
                  notFoundContent={tagOptions.length === 0 ? 'Теги не найдены' : undefined}
                  getPopupContainer={() => dialogContentRef.current || document.body}
                />
              </FieldContent>
            </Field>
          </div>

          <Field>
            <FieldLabel>
              <div className="flex items-center gap-2">
                <span>Комментарий</span>
                <span className="text-xs font-normal text-muted-foreground">(необязательно)</span>
              </div>
            </FieldLabel>
            <FieldContent>
              <Input.TextArea
                rows={3}
                value={expenseComment}
                onChange={(e) => setExpenseComment(e.target.value)}
                placeholder="Например: покупка воды для бара, мелкий ремонт, курьер и т.д."
              />
            </FieldContent>
          </Field>
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={handleClose} disabled={loading}>
            Отмена
          </Button>
          <Button
            type="button"
            variant="brand"
            onClick={handleConfirmClick}
            disabled={
              loading ||
              expenseAmount === undefined ||
              expenseAmount <= 0 ||
              (cashbox && expenseAmount > currentCash) ||
              expenseTagIds.length === 0
            }
          >
            {loading ? 'Обработка...' : 'Зафиксировать расход'}
          </Button>
        </DialogFooter>
      </DialogContent>

      {/* Confirmation dialog */}
      <Dialog open={showConfirmDialog} onOpenChange={() => {}}>
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader showCloseButton={false}>
            <DialogTitle>Подтверждение расхода</DialogTitle>
            <DialogDescription>
              Вы уверены, что хотите зафиксировать расход в размере {expenseAmount?.toLocaleString('ru-RU')} ₽?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowConfirmDialog(false)}
              disabled={loading}
            >
              Отмена
            </Button>
            <Button
              type="button"
              variant="brand"
              onClick={handleConfirm}
              disabled={loading}
            >
              {loading ? 'Обработка...' : 'Зафиксировать расход'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Dialog>
  );
};
