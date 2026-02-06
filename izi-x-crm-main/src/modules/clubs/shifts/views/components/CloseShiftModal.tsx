import React, { useState } from 'react';
import { Input, Tooltip, Checkbox } from 'antd';
import { FileText, Info, Wallet } from 'lucide-react';
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Field,
  FieldLabel,
  FieldContent,
} from '@/src/components';
import { useShiftDashboardMode } from '../../context/ShiftDashboardModeContext';
import type { ShiftFinancialMetrics, ShiftCashboxMetrics } from '../../types';

interface CloseShiftModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (data: {
    comment?: string;
    collectAllCash?: boolean;
    collectionAmount?: number;
  }) => Promise<{ success: boolean }>;
  onInterimReport?: () => Promise<{ success: boolean }>;
  financialMetrics?: ShiftFinancialMetrics;
  cashbox?: ShiftCashboxMetrics;
}

const formatCurrency = (value: number): string => `${value.toLocaleString('ru-RU')} ₽`;

export const CloseShiftModal: React.FC<CloseShiftModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  onInterimReport,
  financialMetrics,
  cashbox,
}) => {
  const { simplified } = useShiftDashboardMode();
  const [comment, setComment] = useState('');
  const [collectAllCash, setCollectAllCash] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadingInterimReport, setLoadingInterimReport] = useState(false);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [showInterimReportConfirmDialog, setShowInterimReportConfirmDialog] = useState(false);

  const handleConfirmClick = () => {
    setShowConfirmDialog(true);
  };

  const handleConfirm = async () => {
    setShowConfirmDialog(false);
    setLoading(true);
    try {
      const result = await onConfirm({
        comment: comment.trim() || undefined,
        collectAllCash,
        collectionAmount: collectAllCash ? cashInCashbox : undefined,
      });
      if (result.success) {
        // Reset form
        setComment('');
        setCollectAllCash(false);
        onClose();
      }
    } finally {
      setLoading(false);
    }
  };

  const handleInterimReportClick = () => {
    setShowInterimReportConfirmDialog(true);
  };

  const handleInterimReport = async () => {
    if (!onInterimReport) return;

    setShowInterimReportConfirmDialog(false);
    setLoadingInterimReport(true);
    try {
      const result = await onInterimReport();
      if (result.success) {
        // Don't close modal, just show success
      }
    } finally {
      setLoadingInterimReport(false);
    }
  };

  const handleClose = () => {
    if (!loading && !loadingInterimReport) {
      setComment('');
      setCollectAllCash(false);
      onClose();
    }
  };

  const cash = financialMetrics?.cash.value ?? 0;
  const cashlessCards = financialMetrics?.cashlessCards.value ?? 0;
  const cashlessApp = financialMetrics?.cashlessApp.value ?? 0;
  const totalReturns = financialMetrics?.returns.value ?? 0;
  const expenses = financialMetrics?.expenses.value ?? 0;
  const collections = financialMetrics?.collections.value ?? 0;
  const totalRevenue = financialMetrics?.totalRevenue.value ?? 0;
  
  // Функция для распределения возвратов с гарантией, что сумма округленных значений равна общей сумме
  const distributeReturns = (
    total: number,
    cash: number,
    cards: number,
    app: number,
    revenue: number
  ): { cashReturns: number; cardsReturns: number; appReturns: number } => {
    if (revenue === 0 || total === 0) {
      return { cashReturns: 0, cardsReturns: 0, appReturns: 0 };
    }

    const cashReturnsExact = total * (cash / revenue);
    const cardsReturnsExact = total * (cards / revenue);
    const appReturnsExact = total * (app / revenue);

    let cashReturns = Math.round(cashReturnsExact);
    let cardsReturns = Math.round(cardsReturnsExact);
    let appReturns = Math.round(appReturnsExact);

    const sum = cashReturns + cardsReturns + appReturns;
    const diff = total - sum;

    if (diff !== 0) {
      if (Math.abs(cashReturnsExact - cashReturns) >= Math.abs(cardsReturnsExact - cardsReturns) &&
          Math.abs(cashReturnsExact - cashReturns) >= Math.abs(appReturnsExact - appReturns)) {
        cashReturns += diff;
      } else if (Math.abs(cardsReturnsExact - cardsReturns) >= Math.abs(appReturnsExact - appReturns)) {
        cardsReturns += diff;
      } else {
        appReturns += diff;
      }
    }

    return { cashReturns, cardsReturns, appReturns };
  };
  
  // Распределение возвратов пропорционально выручке по каналам
  const { cashReturns, cardsReturns, appReturns } = distributeReturns(
    totalReturns,
    cash,
    cashlessCards,
    cashlessApp,
    totalRevenue
  );
  
  // Наличные к сдаче (БЕЗ инкассаций). В упрощённой Смене расходы не учитываем.
  const cashToHandOver = simplified ? cash - cashReturns : cash - cashReturns - expenses;

  // Наличные в кассе (фактическое состояние с учетом инкассаций)
  const cashInCashbox = cashbox?.currentCash ?? (simplified ? cash - cashReturns - collections : cash - cashReturns - expenses - collections);
  
  // Общий итог смены (чистые наличные к сдаче + чистые карты + чистое приложение)
  const totalShiftRevenue = cashToHandOver + (cashlessCards - cardsReturns) + (cashlessApp - appReturns);

  return (
    <Dialog open={isOpen} onOpenChange={(open) => { if (!open) handleClose(); }}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Закрыть смену</DialogTitle>
          <DialogDescription>
            Проверьте финансовые показатели смены и при необходимости добавьте комментарий перед закрытием.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Main block: Cash to hand over (shift result) */}
          <div className="rounded-lg border border-primary/20 bg-primary/5 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="text-sm font-semibold text-foreground">
                Наличные
              </div>
              <div className="text-2xl font-bold text-primary">
                {formatCurrency(cash)}
              </div>
            </div>
            
            {/* Breakdown */}
            <div className="pt-3 border-t border-border space-y-1.5">
              {cashReturns > 0 && (
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">Возвраты:</span>
                  <span className="font-medium text-destructive">–{formatCurrency(cashReturns)}</span>
                </div>
              )}
              {expenses > 0 && !simplified && (
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">Расходы:</span>
                  <span className="font-medium text-destructive">–{formatCurrency(expenses)}</span>
                </div>
              )}
              <div className="flex items-center justify-between text-xs pt-1 border-t border-border">
                <span className="text-muted-foreground font-medium">Итог к сдаче:</span>
                <span className="font-semibold">{formatCurrency(cashToHandOver)}</span>
              </div>
            </div>

            {/* Reference block: Cash in cashbox - visually connected as a hint */}
            <div className="pt-2 mt-2 border-t border-border/50">
              <div className="flex items-center justify-between text-xs text-muted-foreground/70">
                <div className="flex items-center gap-1">
                  <span>Наличные в кассе</span>
                  <Tooltip title={<span className="text-xs leading-tight">Фактическое состояние кассы с учётом остатков прошлых смен и инкассаций. При закрытии смены можно провести инкассацию всех средств из кассы.</span>}>
                    <Info className="h-3 w-3 text-muted-foreground/60 cursor-help flex-shrink-0" />
                  </Tooltip>
                </div>
                <span className="font-medium">{formatCurrency(cashInCashbox)}</span>
              </div>
            </div>
          </div>

          {/* Cards and App */}
          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-lg border border-border bg-muted/50 p-4 space-y-2">
              <div className="flex items-center justify-between">
                <div className="text-xs text-muted-foreground">Карты</div>
                <div className="text-lg font-semibold">{formatCurrency(cashlessCards)}</div>
              </div>
              {cardsReturns > 0 && (
                <div className="flex items-center justify-between text-xs pt-1 border-t border-border/50">
                  <span className="text-muted-foreground/70">Возвраты:</span>
                  <span className="font-medium text-destructive">–{formatCurrency(cardsReturns)}</span>
                </div>
              )}
            </div>
            <div className="rounded-lg border border-border bg-muted/50 p-4 space-y-2">
              <div className="flex items-center justify-between">
                <div className="text-xs text-muted-foreground">Приложение</div>
                <div className="text-lg font-semibold">{formatCurrency(cashlessApp)}</div>
              </div>
              {appReturns > 0 && (
                <div className="flex items-center justify-between text-xs pt-1 border-t border-border/50">
                  <span className="text-muted-foreground/70">Возвраты:</span>
                  <span className="font-medium text-destructive">–{formatCurrency(appReturns)}</span>
                </div>
              )}
            </div>
          </div>

          {/* Totals - horizontal block: Офлайн-оплата и Итог за смену */}
          <div className="pt-2 border-t border-border">
            <div className="rounded-lg border border-border overflow-hidden flex">
              <div className="flex-1 flex items-center justify-between gap-3 px-4 py-3 bg-muted/50 border-r border-border">
                <span className="text-xs text-muted-foreground">Офлайн-оплата</span>
                <span className="text-lg font-semibold">
                  {formatCurrency(cashToHandOver + (cashlessCards - cardsReturns))}
                </span>
              </div>
              <div className="flex-1 flex items-center justify-between gap-3 px-4 py-3 bg-primary/5">
                <span className="text-xs font-medium text-foreground">Итог за смену</span>
                <span className="text-lg font-bold text-primary">{formatCurrency(totalShiftRevenue)}</span>
              </div>
            </div>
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
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Комментарий к закрытию смены"
              />
            </FieldContent>
          </Field>

          {/* Инкассация всех средств - связана с кнопкой закрытия */}
          <div className="rounded-lg border border-border bg-muted/30 p-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Checkbox
                  checked={collectAllCash}
                  onChange={(e) => setCollectAllCash(e.target.checked)}
                />
                <Wallet className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm font-medium">Провести инкассацию</span>
                <Tooltip title={<span className="text-xs leading-tight">При закрытии смены все наличные средства из кассы будут автоматически инкассированы. Сумма включает остатки прошлых смен и текущую смену.</span>}>
                  <Info className="h-4 w-4 text-muted-foreground cursor-help" />
                </Tooltip>
              </div>
              {collectAllCash && (
                <div className="text-sm font-semibold">
                  {formatCurrency(cashInCashbox)}
                </div>
              )}
            </div>
          </div>
        </div>

        <DialogFooter>
          <div className="flex items-center justify-between w-full">
            <div>
              {onInterimReport && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleInterimReportClick}
                  disabled={loading || loadingInterimReport}
                  className="flex items-center gap-2"
                >
                  <FileText className="h-4 w-4" />
                  {loadingInterimReport ? 'Обработка...' : 'Промежуточный отчет'}
                </Button>
              )}
            </div>
            <div>
              <Button
                type="button"
                variant="destructive"
                onClick={handleConfirmClick}
                disabled={loading || loadingInterimReport}
              >
                {loading ? 'Обработка...' : 'Закрыть смену'}
              </Button>
            </div>
          </div>
        </DialogFooter>
      </DialogContent>

      {/* Confirmation dialog for closing shift */}
      <Dialog open={showConfirmDialog} onOpenChange={() => {}}>
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader showCloseButton={false}>
            <DialogTitle>Подтверждение закрытия смены</DialogTitle>
            <DialogDescription>
              {collectAllCash && cashInCashbox > 0 ? (
                <>
                  Сначала будет произведена инкассация всех средств из кассы на сумму{' '}
                  <span className="font-semibold">{formatCurrency(cashInCashbox)}</span>.
                  <br />
                  <br />
                  После этого смена будет автоматически закрыта и будет сформирован итоговый отчет.
                </>
              ) : (
                'Вы уверены, что хотите закрыть смену? После закрытия будет сформирован итоговый отчет.'
              )}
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
              variant="destructive"
              onClick={handleConfirm}
              disabled={loading}
            >
              {loading ? 'Обработка...' : 'Закрыть смену'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Confirmation dialog for interim report */}
      <Dialog open={showInterimReportConfirmDialog} onOpenChange={setShowInterimReportConfirmDialog}>
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle>Подтверждение печати промежуточного отчета</DialogTitle>
            <DialogDescription>
              Вы уверены, что хотите отправить промежуточный отчет на печать?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowInterimReportConfirmDialog(false)}
              disabled={loadingInterimReport}
            >
              Отмена
            </Button>
            <Button
              type="button"
              variant="default"
              onClick={handleInterimReport}
              disabled={loadingInterimReport}
            >
              {loadingInterimReport ? 'Обработка...' : 'Отправить на печать'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Dialog>
  );
};
