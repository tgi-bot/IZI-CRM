import React, { useState, useEffect } from 'react';
import { Clock, Play, XCircle, FileText, Wallet, Loader2, ArrowDownCircle } from 'lucide-react';
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/src/components';
import { cn } from '@/src/components';
import { useShiftDashboardMode } from '../../context/ShiftDashboardModeContext';
import type { ShiftOperation, ShiftOperationResult, ShiftCashboxMetrics, ShiftFinancialMetrics, ShiftCloseData } from '../../types';
import { CollectionModal } from './CollectionModal';
import { ExpenseModal } from './ExpenseModal';
import { CloseShiftModal } from './CloseShiftModal';

interface ShiftActionsProps {
  shiftStatus: 'open' | 'closed' | 'pending' | null;
  shiftDuration: number | null;
  shiftStartTime: string | null;
  canManageShift: boolean;
  onOperation: (operation: ShiftOperation, data?: ShiftCloseData) => Promise<ShiftOperationResult>;
  cashbox?: ShiftCashboxMetrics;
  financialMetrics?: ShiftFinancialMetrics;
}

const OPERATIONS: Array<{
  id: ShiftOperation;
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  variant: 'default' | 'destructive' | 'outline' | 'secondary' | 'ghost' | 'link';
  availableWhen: Array<'open' | 'closed' | 'pending' | null>;
}> = [
  {
    id: 'open',
    label: 'Открыть смену',
    description: 'Начать новую смену. Предыдущая смена была закрыта.',
    icon: Play,
    variant: 'default',
    availableWhen: ['closed', 'pending', null],
  },
  {
    id: 'close',
    label: 'Закрыть смену',
    description: 'Завершить текущую смену и сформировать итоговый отчет.',
    icon: XCircle,
    variant: 'destructive',
    availableWhen: ['open'],
  },
  {
    id: 'collection',
    label: 'Инкассация',
    description: 'Зафиксировать сбор наличных средств из кассы.',
    icon: Wallet,
    variant: 'outline',
    availableWhen: ['open'],
  },
];

function formatDuration(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;

  // Format as HH:MM:SS
  const pad = (n: number) => n.toString().padStart(2, '0');
  return `${pad(hours)}:${pad(minutes)}:${pad(secs)}`;
}

export const ShiftActions: React.FC<ShiftActionsProps> = ({
  shiftStatus,
  shiftDuration,
  shiftStartTime,
  canManageShift,
  onOperation,
  cashbox,
  financialMetrics,
}) => {
  const { simplified } = useShiftDashboardMode();
  const [loadingOperation, setLoadingOperation] = useState<ShiftOperation | null>(null);
  const [confirmDialog, setConfirmDialog] = useState<{
    isOpen: boolean;
    operation: ShiftOperation | null;
  }>({ isOpen: false, operation: null });
  const [collectionModalOpen, setCollectionModalOpen] = useState(false);
  const [expenseModalOpen, setExpenseModalOpen] = useState(false);
  const [closeShiftModalOpen, setCloseShiftModalOpen] = useState(false);

  if (!canManageShift) {
    return null;
  }

  const availableOperations = OPERATIONS.filter((op) =>
    op.availableWhen.includes(shiftStatus)
  );

  if (availableOperations.length === 0) {
    return null;
  }

  const handleOperationClick = (operation: ShiftOperation) => {
    if (operation === 'collection') {
      setCollectionModalOpen(true);
      return;
    }

    if (operation === 'close') {
      setCloseShiftModalOpen(true);
      return;
    }

    if (operation === 'open') {
      void handleOpenShift();
      return;
    }

    setConfirmDialog({ isOpen: true, operation });
  };

  const handleOpenShift = async () => {
    setLoadingOperation('open');
    try {
      const result = await onOperation('open');
      if (result.success) {
        setConfirmDialog({ isOpen: false, operation: null });
      }
    } finally {
      setLoadingOperation(null);
    }
  };

  const handleConfirm = async () => {
    if (!confirmDialog.operation) return;

    setLoadingOperation(confirmDialog.operation);

    try {
      const result = await onOperation(confirmDialog.operation);
      if (result.success) {
        setConfirmDialog({ isOpen: false, operation: null });
      }
    } finally {
      setLoadingOperation(null);
    }
  };

  // Close dialog when shift status changes (e.g., after opening shift)
  useEffect(() => {
    if (confirmDialog.operation === 'open' && shiftStatus === 'open') {
      setConfirmDialog({ isOpen: false, operation: null });
    }
  }, [shiftStatus, confirmDialog.operation]);

  const operation = confirmDialog.operation
    ? OPERATIONS.find((op) => op.id === confirmDialog.operation)
    : null;

  return (
    <>
      <div className="flex items-center gap-3">
        {/* Timer and start time - показываем только если смена открыта */}
        {shiftStatus === 'open' && shiftDuration !== null && shiftStartTime && (
          <div className="inline-flex items-center gap-3 px-3 py-1.5 bg-muted rounded-lg">
            <div className="inline-flex items-center gap-2">
              <Clock className="h-4 w-4 text-primary" />
              <span className="text-sm font-mono font-semibold">
                {formatDuration(shiftDuration)}
              </span>
            </div>
            <div className="h-4 w-px bg-border" />
            <span className="text-xs text-muted-foreground">
              {new Date(shiftStartTime).toLocaleString('ru-RU', {
                day: '2-digit',
                month: '2-digit',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              })}
            </span>
          </div>
        )}

        {/* Operation buttons */}
        {availableOperations.map((op) => {
          const Icon = op.icon;
          const isLoading = loadingOperation === op.id;
          const isPrimary = op.id === 'open';

          // Short labels for secondary buttons
          const getShortLabel = (id: ShiftOperation): string => {
            switch (id) {
              case 'open':
                return 'Открыть смену';
              case 'close':
                return 'Закрыть смену';
              case 'collection':
                return 'Инкассация';
              default:
                return op.label;
            }
          };

          return (
            <React.Fragment key={op.id}>
              <Button
                variant={op.variant}
                size="sm"
                onClick={() => handleOperationClick(op.id)}
                disabled={isLoading}
                className="flex items-center gap-2"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>
                      {op.id === 'open'
                        ? 'Открываем смену...'
                        : getShortLabel(op.id)}
                    </span>
                  </>
                ) : (
                  <>
                    <Icon className="h-4 w-4" />
                    <span>{isPrimary ? op.label : getShortLabel(op.id)}</span>
                  </>
                )}
              </Button>
              {/* Expense button - after "Закрыть" and before "Инкассация"; hidden in simplified mode */}
              {op.id === 'close' && shiftStatus === 'open' && !simplified && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setExpenseModalOpen(true)}
                  className="flex items-center gap-2"
                >
                  <ArrowDownCircle className="h-4 w-4" />
                  <span>Расход</span>
                </Button>
              )}
            </React.Fragment>
          );
        })}
      </div>

      {/* Confirmation dialog for operations except collection and close */}
      {confirmDialog.operation !== 'collection' && confirmDialog.operation !== 'close' && (
        <Dialog
          open={confirmDialog.isOpen}
          onOpenChange={(open) => setConfirmDialog({ isOpen: open, operation: null })}
        >
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{operation?.label}</DialogTitle>
              <DialogDescription>{operation?.description}</DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setConfirmDialog({ isOpen: false, operation: null })}
              >
                Отмена
              </Button>
              <Button variant={operation?.variant} onClick={handleConfirm}>
                Подтвердить
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {/* Collection modal */}
      <CollectionModal
        isOpen={collectionModalOpen}
        onClose={() => setCollectionModalOpen(false)}
        cashbox={cashbox}
        onConfirm={async (collectionData) => {
          const result = await onOperation('collection', {
            collectionAmount: collectionData.collectionAmount,
            collectionComment: collectionData.collectionComment,
          });
          if (result.success) {
            setCollectionModalOpen(false);
          }
          return result;
        }}
      />

      {/* Expense modal */}
      <ExpenseModal
        isOpen={expenseModalOpen}
        onClose={() => setExpenseModalOpen(false)}
        onConfirm={async (expenseData) => {
          // TODO: Create expense operation or handle via collection with expense flag
          // For now, we'll use a placeholder
          const result = await onOperation('collection');
          if (result.success) {
            setExpenseModalOpen(false);
          }
          return result;
        }}
        cashbox={cashbox}
      />

      {/* Close shift modal */}
      <CloseShiftModal
        isOpen={closeShiftModalOpen}
        onClose={() => setCloseShiftModalOpen(false)}
        financialMetrics={financialMetrics}
        cashbox={cashbox}
        onConfirm={async (closeData) => {
          // Store close data (including collection) for the close operation
          const result = await onOperation('close', closeData);
          if (result.success) {
            setCloseShiftModalOpen(false);
          }
          return result;
        }}
        onInterimReport={async () => {
          const result = await onOperation('interim-report');
          return result;
        }}
      />
    </>
  );
};
