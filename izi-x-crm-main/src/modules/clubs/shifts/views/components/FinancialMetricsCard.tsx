import React from 'react';
import { Tooltip } from 'antd';
import { Info } from 'lucide-react';
import { useShiftDashboardMode } from '../../context/ShiftDashboardModeContext';
import {
  TrendingUp,
  Wallet,
  CreditCard,
  Smartphone,
  RotateCcw,
  Receipt,
  Calculator,
  Star,
  Ticket,
  Boxes,
  ArrowUpCircle,
  ArrowDownCircle,
  Coins,
  Banknote,
  Gift,
  MinusCircle,
  PlusCircle,
  Sparkles,
  TrendingDown,
  ArrowUp,
  ArrowDown,
  Award,
  CircleDollarSign,
  UserCircle,
  X,
  Trophy,
  ArrowLeftCircle,
} from 'lucide-react';
import type { ShiftFinancialMetrics, ShiftMetricWithDelta } from '../../types';

interface FinancialMetricsCardProps {
  metrics: ShiftFinancialMetrics;
  currency?: string;
  /** Only render the "Выручка за смену" block (same as in Смена v2 Финансовые показатели) */
  onlyRevenue?: boolean;
}

type MetricKind = 'currency' | 'count' | 'duration';

interface MetricRowProps {
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  metric: ShiftMetricWithDelta;
  kind: MetricKind;
  highlight?: boolean;
  percentage?: number; // Percentage of total revenue
  transactionCount?: number; // Количество транзакций для среднего чека
  infoTooltip?: string; // Информационный tooltip
  iconClassName?: string; // Custom icon className
  iconBgClassName?: string; // Custom icon background className
  netValue?: number; // Чистая сумма с вычетом возвратов (для отображения снизу)
  returns?: number; // Сумма возвратов для этого канала
}

const formatCurrency = (value: number, currency: string) =>
  `${value.toLocaleString('ru-RU')} ${currency}`;

const formatCount = (value: number) => value.toLocaleString('ru-RU');

const formatDuration = (seconds: number): string => {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  if (hours > 0) {
    return `${hours}ч ${minutes}м`;
  }
  return `${minutes}м`;
};

// Custom icon component for balance
const CoinsCrossed: React.FC<{ className?: string }> = ({ className }) => (
  <div className="relative">
    <Coins className={className} />
    <div className="absolute top-1 left-1 right-1 h-0.5 bg-current rounded-full transform rotate-45 origin-center" />
  </div>
);

const MetricRow: React.FC<MetricRowProps> = ({ label, icon: Icon, metric, kind, highlight, percentage, transactionCount, infoTooltip, iconClassName, iconBgClassName, netValue, returns }) => {
  const metricValue = metric?.value ?? 0;
  let valueText: string;
  if (kind === 'currency') {
    valueText = formatCurrency(metricValue, '₽');
  } else if (kind === 'duration') {
    valueText = formatDuration(metricValue);
  } else {
    valueText = formatCount(metricValue);
  }

  const returnsText = returns !== undefined && returns > 0 ? formatCurrency(returns, '₽') : null;

  return (
    <div
      className={`relative flex flex-col gap-2 p-3 rounded-lg border overflow-hidden ${
        highlight
          ? 'bg-primary/5 border-primary/20 shadow-sm'
          : 'bg-muted/50 border-border'
      }`}
    >
      {transactionCount !== undefined && (
        <div className="absolute top-2 right-2 text-xs text-muted-foreground/70 whitespace-nowrap z-10">
          {formatCount(transactionCount)} {transactionCount === 1 ? 'транзакция' : transactionCount < 5 ? 'транзакции' : 'транзакций'}
        </div>
      )}
      <div className="flex items-center gap-3 min-w-0">
        <div className={`p-2 rounded-lg flex-shrink-0 ${iconBgClassName || (highlight ? 'bg-primary/15' : 'bg-primary/10')}`}>
          <Icon className={`h-5 w-5 ${iconClassName || (highlight ? 'text-primary' : 'text-primary')}`} />
        </div>
        <div className={`flex-1 min-w-0 overflow-hidden ${transactionCount !== undefined ? 'pr-24' : ''}`}>
          <div className={`flex items-center gap-1 text-xs mb-1 min-w-0 ${highlight ? 'text-foreground font-medium' : 'text-muted-foreground'}`}>
            <span className="truncate">{label}</span>
            {infoTooltip && (
              <Tooltip title={<span className="text-xs leading-tight">{infoTooltip}</span>}>
                <Info className="h-3 w-3 text-muted-foreground/60 cursor-help flex-shrink-0" />
              </Tooltip>
            )}
          </div>
          <div className={`truncate ${highlight ? 'text-xl font-bold' : 'text-lg font-semibold'}`}>
            {valueText}
            {percentage !== undefined && (
              <Tooltip title={<span className="text-xs leading-tight">Процент от общей выручки смены</span>}>
                <span className="ml-2 text-sm font-normal text-muted-foreground cursor-help whitespace-nowrap">
                  ({percentage.toFixed(1)}%)
                </span>
              </Tooltip>
            )}
          </div>
          {returnsText && (
            <div className="text-xs text-muted-foreground font-normal mt-0.5">
              Возвраты: –{returnsText}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// Функция для распределения возвратов с гарантией, что сумма округленных значений равна общей сумме
function distributeReturns(
  totalReturns: number,
  cash: number,
  cards: number,
  app: number,
  totalRevenue: number
): { cashReturns: number; cardsReturns: number; appReturns: number } {
  if (totalRevenue === 0 || totalReturns === 0) {
    return { cashReturns: 0, cardsReturns: 0, appReturns: 0 };
  }

  // Вычисляем точные значения
  const cashReturnsExact = totalReturns * (cash / totalRevenue);
  const cardsReturnsExact = totalReturns * (cards / totalRevenue);
  const appReturnsExact = totalReturns * (app / totalRevenue);

  // Округляем
  let cashReturns = Math.round(cashReturnsExact);
  let cardsReturns = Math.round(cardsReturnsExact);
  let appReturns = Math.round(appReturnsExact);

  // Корректируем, чтобы сумма совпадала с totalReturns
  const sum = cashReturns + cardsReturns + appReturns;
  const diff = totalReturns - sum;

  if (diff !== 0) {
    // Добавляем разницу к наибольшему значению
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
}

export const FinancialMetricsCard: React.FC<FinancialMetricsCardProps> = ({ metrics, onlyRevenue }) => {
  const { simplified } = useShiftDashboardMode();
  const totalRevenue = metrics.totalRevenue.value;
  const returns = metrics.returns.value;
  const cashPercentage = totalRevenue > 0 ? (metrics.cash.value / totalRevenue) * 100 : 0;
  const cardsPercentage = totalRevenue > 0 ? (metrics.cashlessCards.value / totalRevenue) * 100 : 0;
  const appPercentage = totalRevenue > 0 ? (metrics.cashlessApp.value / totalRevenue) * 100 : 0;
  
  // Распределение возвратов пропорционально выручке по каналам
  const { cashReturns, cardsReturns, appReturns } = distributeReturns(
    returns,
    metrics.cash.value,
    metrics.cashlessCards.value,
    metrics.cashlessApp.value,
    totalRevenue
  );

  if (onlyRevenue) {
    return (
      <div className="space-y-6">
        <div className="space-y-3">
          <div className="text-xs font-semibold text-muted-foreground uppercase">
            Выручка за смену
          </div>
          <div className="grid grid-cols-1 md:grid-cols-[0.7fr_0.7fr_1.2fr_1.2fr_1.2fr] gap-4">
            <MetricRow
              label="Выручка за смену"
              icon={TrendingUp}
              metric={metrics.totalRevenue}
              kind="currency"
              highlight
            />
            {returns > 0 && (
              <div className="relative flex flex-col gap-2 p-3 rounded-lg border overflow-hidden bg-destructive/10 border-destructive/20 shadow-sm">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="p-2 rounded-lg flex-shrink-0 bg-destructive/15">
                    <RotateCcw className="h-5 w-5 text-destructive" />
                  </div>
                  <div className="flex-1 min-w-0 overflow-hidden">
                    <div className="flex items-center gap-1 text-xs mb-1 min-w-0 text-foreground font-medium">
                      <span className="truncate">Возвраты</span>
                    </div>
                    <div className="truncate text-xl font-bold text-destructive">
                      –{formatCurrency(returns, '₽')}
                    </div>
                  </div>
                </div>
              </div>
            )}
            <MetricRow
              label="Наличные"
              icon={Banknote}
              metric={metrics.cash}
              kind="currency"
              highlight
              percentage={cashPercentage}
              returns={cashReturns > 0 ? cashReturns : undefined}
            />
            <MetricRow
              label="Карты"
              icon={CreditCard}
              metric={metrics.cashlessCards}
              kind="currency"
              highlight
              percentage={cardsPercentage}
              returns={cardsReturns > 0 ? cardsReturns : undefined}
            />
            <MetricRow
              label="Приложение"
              icon={Smartphone}
              metric={metrics.cashlessApp}
              kind="currency"
              highlight
              percentage={appPercentage}
              infoTooltip="Учитываются транзакции, выполненные после закрытия предыдущей смены"
              returns={appReturns > 0 ? appReturns : undefined}
            />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
        {/* Выручка за смену - выделенный блок */}
        <div className="space-y-3">
          <div className="text-xs font-semibold text-muted-foreground uppercase">
            Выручка за смену
          </div>
          <div className="grid grid-cols-1 md:grid-cols-[0.7fr_0.7fr_1.2fr_1.2fr_1.2fr] gap-4">
            <MetricRow
              label="Выручка за смену"
              icon={TrendingUp}
              metric={metrics.totalRevenue}
              kind="currency"
              highlight
            />
            {/* Возвраты - красный блок (расширенный) */}
            {returns > 0 && (
              <div className="relative flex flex-col gap-2 p-3 rounded-lg border overflow-hidden bg-destructive/10 border-destructive/20 shadow-sm">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="p-2 rounded-lg flex-shrink-0 bg-destructive/15">
                    <RotateCcw className="h-5 w-5 text-destructive" />
                  </div>
                  <div className="flex-1 min-w-0 overflow-hidden">
                    <div className="flex items-center gap-1 text-xs mb-1 min-w-0 text-foreground font-medium">
                      <span className="truncate">Возвраты</span>
                    </div>
                    <div className="truncate text-xl font-bold text-destructive">
                      –{formatCurrency(returns, '₽')}
                    </div>
                  </div>
                </div>
              </div>
            )}
            <MetricRow
              label="Наличные"
              icon={Banknote}
              metric={metrics.cash}
              kind="currency"
              highlight
              percentage={cashPercentage}
              returns={cashReturns > 0 ? cashReturns : undefined}
            />
            <MetricRow
              label="Карты"
              icon={CreditCard}
              metric={metrics.cashlessCards}
              kind="currency"
              highlight
              percentage={cardsPercentage}
              returns={cardsReturns > 0 ? cardsReturns : undefined}
            />
            <MetricRow
              label="Приложение"
              icon={Smartphone}
              metric={metrics.cashlessApp}
              kind="currency"
              highlight
              percentage={appPercentage}
              infoTooltip="Учитываются транзакции, выполненные после закрытия предыдущей смены"
              returns={appReturns > 0 ? appReturns : undefined}
            />
          </div>
        </div>

        {/* Выручка по направлениям */}
        <div className="space-y-3">
          <div className="text-xs font-semibold text-muted-foreground uppercase">
            Выручка по направлениям
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <MetricRow
              label="Тарифы"
              icon={Ticket}
              metric={metrics.sessionsRevenue}
              kind="currency"
              percentage={totalRevenue > 0 ? (metrics.sessionsRevenue.value / totalRevenue) * 100 : 0}
              infoTooltip="Выручка от тарифов, включая транзакции межсменного периода"
            />
            <MetricRow
              label="Товары"
              icon={Boxes}
              metric={metrics.barRevenue}
              kind="currency"
              percentage={totalRevenue > 0 ? (metrics.barRevenue.value / totalRevenue) * 100 : 0}
              infoTooltip="Выручка от товаров, включая транзакции межсменного периода"
            />
            <MetricRow
              label="Комбо наборы"
              icon={Gift}
              metric={metrics.comboRevenue}
              kind="currency"
              percentage={totalRevenue > 0 ? (metrics.comboRevenue.value / totalRevenue) * 100 : 0}
              infoTooltip="Выручка от комбо наборов, включая транзакции межсменного периода"
            />
            <MetricRow
              label="Пополнения"
              icon={ArrowUpCircle}
              metric={metrics.topupRevenue}
              kind="currency"
              percentage={totalRevenue > 0 ? (metrics.topupRevenue.value / totalRevenue) * 100 : 0}
              infoTooltip="Выручка от пополнений, включая транзакции межсменного периода"
            />
          </div>
        </div>

        {/* Средний чек */}
        <div className="space-y-3">
          <div className="text-xs font-semibold text-muted-foreground uppercase">
            Средний чек
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            {/* Общий средний чек - выделенный */}
            <MetricRow
              label="Общий"
              icon={Calculator}
              metric={metrics.averageCheck}
              kind="currency"
              highlight
              transactionCount={metrics.transactionCount.value}
              infoTooltip="Средний чек по всем транзакциям, включая выполненные в межсменный период"
            />
            {/* Составляющие компоненты */}
            <MetricRow
              label="Тарифы"
              icon={Ticket}
              metric={metrics.averageCheckSessions}
              kind="currency"
              transactionCount={metrics.sessionsTransactionCount}
              infoTooltip="Средний чек по тарифам, включая транзакции межсменного периода"
            />
            <MetricRow
              label="Товары"
              icon={Boxes}
              metric={metrics.averageCheckBar}
              kind="currency"
              transactionCount={metrics.barTransactionCount}
              infoTooltip="Средний чек по товарам, включая транзакции межсменного периода"
            />
            <MetricRow
              label="Комбо наборы"
              icon={Gift}
              metric={metrics.averageCheckCombo}
              kind="currency"
              transactionCount={metrics.comboTransactionCount}
              infoTooltip="Средний чек по комбо наборам, включая транзакции межсменного периода"
            />
            <MetricRow
              label="Пополнение"
              icon={ArrowUpCircle}
              metric={metrics.averageCheckTopup}
              kind="currency"
              transactionCount={metrics.topupTransactionCount}
              infoTooltip="Средний чек по пополнениям, включая транзакции межсменного периода"
            />
          </div>
        </div>

        {/* Дополнительная информация */}
        <div className="space-y-3">
          <div className="text-xs font-semibold text-muted-foreground uppercase">
            Дополнительная информация
          </div>
          
          {/* Первая строка */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-4">
            {/* Пополнения бонусами */}
            <MetricRow
              label="Пополнения бонусами"
              icon={ArrowUp}
              metric={metrics.bonusPayments}
              kind="currency"
            />

            {/* Списано бонусов */}
            <MetricRow
              label="Списано бонусов"
              icon={ArrowDown}
              metric={metrics.bonusesWrittenOff}
              kind="currency"
            />

            {/* Коррекция + */}
            <MetricRow
              label="Коррекция +"
              icon={PlusCircle}
              metric={metrics.balanceCorrectionPositive}
              kind="currency"
              infoTooltip="Корректировки баланса, включая выполненные вне смены"
            />

            {/* Коррекция – */}
            <MetricRow
              label="Коррекция –"
              icon={MinusCircle}
              metric={metrics.balanceCorrectionNegative}
              kind="currency"
              infoTooltip="Корректировки баланса, включая выполненные вне смены"
            />

            {/* Транзакции */}
            <MetricRow
              label="Транзакций"
              icon={Receipt}
              metric={metrics.transactionCount}
              kind="count"
              infoTooltip="Все транзакции, включая выполненные вне смены"
            />

            {/* Продано товаров */}
            <MetricRow
              label="Продано товаров"
              icon={Boxes}
              metric={{ value: metrics.productsSold, deltaPercent: 0 }}
              kind="count"
              infoTooltip="Продажи товаров, включая выполненные вне смены"
            />
          </div>

          {/* Вторая строка */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Расходы — скрыто в упрощённом режиме */}
            {!simplified && (
              <MetricRow
                label="Расходы"
                icon={ArrowDownCircle}
                metric={metrics.expenses}
                kind="currency"
              />
            )}

            {/* Инкассации */}
            <MetricRow
              label="Инкассации"
              icon={Wallet}
              metric={metrics.collections}
              kind="currency"
            />

            {/* Потрачено баланса */}
            <MetricRow
              label="Потрачено баланса"
              icon={CoinsCrossed}
              metric={metrics.accountBalanceSpent}
              kind="currency"
              infoTooltip="Операции списания баланса, включая выполненные вне смены"
            />

            {/* Потрачено бонусов */}
            <MetricRow
              label="Потрачено бонусов"
              icon={Trophy}
              metric={metrics.accountBonusesSpent}
              kind="currency"
              infoTooltip="Операции списания бонусов, включая выполненные вне смены"
            />
          </div>
        </div>
    </div>
  );
};
