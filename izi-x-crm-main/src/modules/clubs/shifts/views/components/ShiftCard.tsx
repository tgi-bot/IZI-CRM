import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Clock, Calendar, Wallet, CreditCard, Smartphone, TrendingUp, Banknote, RotateCcw, MessageSquare } from 'lucide-react';
import { Tooltip } from 'antd';
import { Card, CardContent } from '@/src/components';
import { Button } from '@/src/components';
import { cn } from '@/src/components';
import { useShiftDashboardMode } from '../../context/ShiftDashboardModeContext';
import type { Shift, ShiftMetrics } from '../../types';
import { FinancialMetricsCard } from './FinancialMetricsCard';
import { OperationalMetricsCard } from './OperationalMetricsCard';

interface ShiftCardProps {
  shift: Shift;
  shiftNumber: number;
  metrics?: ShiftMetrics | null;
}

const formatCurrency = (value: number): string => `${value.toLocaleString('ru-RU')}\u00A0₽`;

const formatDateTime = (dateString: string | null): string => {
  if (!dateString) return '—';
  return new Date(dateString).toLocaleString('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const formatDuration = (startTime: string | null, endTime: string | null): string => {
  if (!startTime) return '—';
  
  const start = new Date(startTime);
  const end = endTime ? new Date(endTime) : new Date();
  const diffMs = end.getTime() - start.getTime();
  const diffSeconds = Math.floor(diffMs / 1000);
  
  const hours = Math.floor(diffSeconds / 3600);
  const minutes = Math.floor((diffSeconds % 3600) / 60);
  const seconds = diffSeconds % 60;
  
  // Формат HH:MM:SS с ведущими нулями
  const pad = (n: number) => n.toString().padStart(2, '0');
  return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
};

export const ShiftCard: React.FC<ShiftCardProps> = ({
  shift,
  shiftNumber,
  metrics,
}) => {
  const { simplified } = useShiftDashboardMode();
  const [isExpanded, setIsExpanded] = useState(false);

  const handleToggle = () => {
    setIsExpanded(!isExpanded);
  };

  const cash = metrics?.financial.cash.value ?? 0;
  const cashlessCards = metrics?.financial.cashlessCards.value ?? 0;
  const cashlessApp = metrics?.financial.cashlessApp.value ?? 0;
  const totalReturns = metrics?.financial.returns.value ?? 0;
  const totalRevenue = metrics?.financial.totalRevenue.value ?? 0;
  const expenses = metrics?.financial.expenses.value ?? 0;
  const cashlessTotal = cashlessCards + cashlessApp;
  const total = totalRevenue;
  const currentCash = metrics?.cashbox.currentCash ?? 0;
  
  // Чистая сумма: Итого – Возвраты – Расходы
  const netAmount = total - totalReturns - expenses;
  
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
  
  // Чистые суммы с вычетом возвратов
  const cashNet = cash - cashReturns;
  const cashlessCardsNet = cashlessCards - cardsReturns;
  const cashlessAppNet = cashlessApp - appReturns;

  return (
    <Card className="overflow-hidden">
      <CardContent className="p-4">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          {/* Основная информация - горизонтально */}
          <div className="flex items-center gap-4 flex-wrap flex-1 min-w-0">
            {/* Номер смены — фиксированная ширина под 4 цифры, чтобы колонки не съезжали при 1→10→100 */}
            <div className="flex items-center gap-1.5 min-w-[4.5rem]">
              <span className="text-sm font-semibold text-muted-foreground">№</span>
              <span className="text-base font-bold tabular-nums text-right w-10">{shiftNumber}</span>
            </div>

            {/* Комментарий к смене — у закрытой показываем текст при наведении, у открытой иконка disabled */}
            <Tooltip
              title={
                <span className="text-xs leading-tight whitespace-pre-wrap">
                  {shift.status === 'closed'
                    ? (shift.comment?.trim() ? shift.comment.trim() : 'Комментарий не оставлен')
                    : 'Комментарий будет доступен при закрытии смены'}
                </span>
              }
              placement="top"
            >
              <span
                className={cn(
                  'inline-flex items-center justify-center w-7 h-7 rounded-md transition-colors',
                  shift.status === 'closed'
                    ? 'text-muted-foreground hover:text-foreground hover:bg-muted/50 cursor-help'
                    : 'text-muted-foreground/50 cursor-default opacity-60'
                )}
                title={shift.status === 'closed' ? 'Комментарий к смене' : 'Комментарий при закрытии'}
              >
                <MessageSquare className="h-4 w-4" />
              </span>
            </Tooltip>

            {/* Разделитель */}
            <div className="h-6 w-px bg-border" />

            {/* Даты */}
            <div className="flex items-center gap-4">
              {/* Дата открытия */}
              <div className="flex items-center gap-1.5">
                <Calendar className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                <span className="text-sm whitespace-nowrap">
                  {formatDateTime(shift.startTime)}
                </span>
              </div>

              {/* Дата закрытия или статус открытой смены */}
              <div className="flex items-center gap-1.5 min-w-[140px]">
                <Calendar className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                <span className="text-sm whitespace-nowrap">
                  {shift.endTime ? (
                    formatDateTime(shift.endTime)
                  ) : (
                    <span className="text-muted-foreground">Открыта</span>
                  )}
                </span>
              </div>
            </div>

            {/* Разделитель */}
            <div className="h-6 w-px bg-border" />

            {/* Длительность */}
            <div className="flex items-center gap-1.5">
              <Clock className="h-4 w-4 text-muted-foreground flex-shrink-0" />
              <span className="text-sm whitespace-nowrap">
                {formatDuration(shift.startTime, shift.endTime)}
              </span>
            </div>
          </div>

          {/* Финансовые показатели - справа, основной акцент на смене */}
          <div className="flex items-center gap-3">
            {/* Разделитель */}
            <div className="h-6 w-px bg-border" />
            
            {/* Фиксированный контейнер с двумя основными колонками (Итого и Факт) */}
            <div className="flex items-center gap-0 min-w-[280px] w-[280px]">
              {/* Колонка 1: Итого */}
              <div className="flex flex-col items-end w-[140px] pr-3">
                <span className="text-sm text-muted-foreground">Итого:</span>
                <span className="text-base font-bold">{formatCurrency(total)}</span>
              </div>
              
              {/* Вертикальный разделитель */}
              <div className="h-6 w-px bg-border" />
              
              {/* Колонка 2: Факт */}
              <div className="flex flex-col items-end w-[140px] pl-3">
                <span className="text-sm text-muted-foreground">Факт:</span>
                <span className="text-base font-bold">{formatCurrency(netAmount)}</span>
              </div>
            </div>
            
            {/* Вторичный показатель "В кассе" - приглушенный, меньший размер */}
            <Tooltip title={<span className="text-xs leading-tight">Текущий остаток наличных средств в кассе, не переданных в инкассацию. Сумма накапливается в течение смены и уменьшается при проведении инкассации.</span>}>
              <div className="flex flex-col items-end min-w-[140px] pl-3 cursor-help">
                <span className="text-[10px] text-muted-foreground/60">В кассе после смены:</span>
                <span className="text-xs font-normal text-muted-foreground/70">{formatCurrency(currentCash)}</span>
              </div>
            </Tooltip>
          </div>

          {/* Кнопка раскрытия */}
          <Button
            variant="ghost"
            size="sm"
            onClick={handleToggle}
            className="flex-shrink-0"
          >
            {isExpanded ? (
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
          </Button>
        </div>
      </CardContent>

      {/* Раскрытое содержимое */}
      {isExpanded && metrics && (
        <CardContent className="pt-0 space-y-8 p-6">
          {simplified ? (
            <FinancialMetricsCard metrics={metrics.financial} onlyRevenue />
          ) : (
            <>
              {/* Финансовые показатели */}
              <div className="space-y-6">
                <div className="text-2xl font-semibold leading-none tracking-tight">
                  Финансовые показатели
                </div>
                <FinancialMetricsCard metrics={metrics.financial} />
              </div>

              {/* Разделитель */}
              <div className="border-t border-border" />

              {/* Операционные показатели */}
              <div className="space-y-6">
                <div className="text-2xl font-semibold leading-none tracking-tight">
                  Операционные показатели
                </div>
                <OperationalMetricsCard metrics={metrics.operational} shift={shift} shiftEndTime={shift.endTime} />
              </div>
            </>
          )}
        </CardContent>
      )}
    </Card>
  );
};
