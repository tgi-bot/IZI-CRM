import React, { useState } from 'react';
import { Input } from 'antd';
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
import type { ShiftCashboxMetrics } from '../../types';

interface CollectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (data: {
    collectionAmount: number;
    collectionComment?: string;
  }) => Promise<{ success: boolean }>;
  cashbox?: ShiftCashboxMetrics;
}

const formatCurrency = (value: number): string => `${value.toLocaleString('ru-RU')} ₽`;

export const CollectionModal: React.FC<CollectionModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  cashbox,
}) => {
  const [collectionAmount, setCollectionAmount] = useState<number | undefined>(undefined);
  const [collectionComment, setCollectionComment] = useState('');
  const [loading, setLoading] = useState(false);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);

  const currentCash = cashbox?.currentCash ?? 0;

  const handleSetMaxAmount = () => {
    setCollectionAmount(currentCash);
  };

  const handleConfirmClick = () => {
    if (collectionAmount === undefined || collectionAmount <= 0) {
      return;
    }
    setShowConfirmDialog(true);
  };

  const handleConfirm = async () => {
    if (collectionAmount === undefined || collectionAmount <= 0) {
      return;
    }

    setShowConfirmDialog(false);
    setLoading(true);
    try {
      const result = await onConfirm({
        collectionAmount,
        collectionComment,
      });
      if (result.success) {
        // Reset form
        setCollectionAmount(undefined);
        setCollectionComment('');
        onClose();
      }
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    if (!loading) {
      setCollectionAmount(undefined);
      setCollectionComment('');
      onClose();
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => { if (!open) handleClose(); }}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader showCloseButton={false}>
          <DialogTitle>Инкассация</DialogTitle>
          <DialogDescription>
            Зафиксируйте сбор наличных средств из кассы.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Cash info */}
          {cashbox && (
            <div className="rounded-lg border border-border bg-muted/50 p-4">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Наличных в кассе:</span>
                <span className="text-lg font-semibold">{formatCurrency(cashbox.currentCash)}</span>
              </div>
            </div>
          )}

          <Field>
            <FieldLabel>
              Сумма инкассации
              {cashbox && (
                <span className="ml-2 text-xs font-normal text-muted-foreground">
                  (Макс: {formatCurrency(currentCash)})
                </span>
              )}
            </FieldLabel>
            <FieldContent>
              <div className="flex gap-2">
                <NumberInput
                  value={collectionAmount}
                  onChange={(value) => setCollectionAmount(value ?? undefined)}
                  min={0}
                  step={100}
                  className="flex-1"
                  controls={false}
                  placeholder="Введите сумму"
                  max={currentCash > 0 ? currentCash : undefined}
                />
                {cashbox && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleSetMaxAmount}
                    disabled={currentCash <= 0}
                    className="whitespace-nowrap"
                  >
                    Вся сумма
                  </Button>
                )}
              </div>
            </FieldContent>
          </Field>

          <Field>
            <FieldLabel>Комментарий</FieldLabel>
            <FieldContent>
              <Input.TextArea
                rows={3}
                value={collectionComment}
                onChange={(e) => setCollectionComment(e.target.value)}
                placeholder="Комментарий к инкассации"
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
            disabled={loading || (collectionAmount === undefined || collectionAmount <= 0)}
          >
            {loading ? 'Обработка...' : 'Провести инкассацию'}
          </Button>
        </DialogFooter>
      </DialogContent>

      {/* Confirmation dialog */}
      <Dialog open={showConfirmDialog} onOpenChange={() => {}}>
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader showCloseButton={false}>
            <DialogTitle>Подтверждение инкассации</DialogTitle>
            <DialogDescription>
              Вы уверены, что хотите провести инкассацию в размере {collectionAmount?.toLocaleString('ru-RU')} ₽?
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
              {loading ? 'Обработка...' : 'Провести инкассацию'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Dialog>
  );
};
