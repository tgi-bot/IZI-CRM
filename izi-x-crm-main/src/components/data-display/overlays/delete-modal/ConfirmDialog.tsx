import * as React from 'react';
import type { ReactNode } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/src/components';
import { Button, type ButtonProps } from '@/src/components';
import { useIntl } from 'react-intl';
import { Trash2 } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

type ConfirmDialogMode = 'delete' | 'confirm';

interface ConfirmDialogProps {
  title?: ReactNode;
  description?: ReactNode;
  onConfirm: () => void;
  onCancel?: () => void;
  onClose?: () => void;
  trigger?: ReactNode;
  isOpen?: boolean;
  isLoading?: boolean;
  confirmVariant?: ButtonProps['variant'];
  confirmText?: ReactNode;
  cancelText?: ReactNode;
  icon?: LucideIcon;
  mode?: ConfirmDialogMode;
}

export function ConfirmDialog({
  title,
  description,
  onConfirm,
  onCancel,
  onClose,
  trigger,
  isOpen,
  isLoading = false,
  confirmVariant,
  confirmText,
  cancelText,
  icon: Icon,
  mode = 'delete',
}: ConfirmDialogProps) {
  const intl = useIntl();
  const isDeleteMode = mode === 'delete';

  const localizedTitle =
    title ?? (isDeleteMode ? intl.formatMessage({ id: 'confirmDialog.deleteTitle' }) : '');
  const localizedDescription =
    description ??
    (isDeleteMode ? intl.formatMessage({ id: 'confirmDialog.deleteDescription' }) : '');
  const localizedCancelText = cancelText ?? intl.formatMessage({ id: 'actions.cancel' });
  const localizedConfirmText =
    confirmText ||
    (isDeleteMode
      ? intl.formatMessage({ id: 'dataTable.actions.delete' })
      : intl.formatMessage({ id: 'actions.confirm' }));

  const defaultVariant = isDeleteMode ? 'destructive' : 'default';
  const finalConfirmVariant = confirmVariant ?? defaultVariant;

  const DefaultIcon = Icon || (isDeleteMode ? Trash2 : undefined);
  const iconBgClass = isDeleteMode
    ? 'bg-destructive/10 text-destructive'
    : 'bg-brand/10 text-brand';

  const handleOpenChange = (open: boolean) => {
    if (!open) {
      onClose?.();
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      {trigger && <DialogTrigger asChild>{trigger}</DialogTrigger>}
      <DialogContent>
        <DialogHeader>
          <div className="flex items-center gap-4">
            {DefaultIcon && (
              <div
                className={`w-12 h-12 ${iconBgClass} rounded-2xl flex items-center justify-center shadow-inner flex-shrink-0`}
              >
                <DefaultIcon size={24} />
              </div>
            )}
            <DialogTitle>{localizedTitle}</DialogTitle>
          </div>
        </DialogHeader>
        <div className="space-y-4">
          <DialogDescription>{localizedDescription}</DialogDescription>
          <DialogFooter>
            <Button
              variant="ghost"
              onClick={() => {
                onCancel?.();
                onClose?.();
              }}
              disabled={isLoading}
            >
              {localizedCancelText}
            </Button>
            <Button variant={finalConfirmVariant} onClick={onConfirm} loading={isLoading}>
              {localizedConfirmText}
            </Button>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  );
}
