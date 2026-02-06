import React from 'react';
import { AppLoading, EmptyState } from '@/src/components';
import { AlertCircle } from 'lucide-react';
import { cn } from '@/src/components';
import { Card, CardContent } from '@/src/components';
import { useShiftDashboardMode } from '../context/ShiftDashboardModeContext';
import { FinancialMetricsCard } from './components/FinancialMetricsCard';
import { OperationalMetricsCard } from './components/OperationalMetricsCard';
import type { Shift, ShiftMetrics, ShiftMetricWithDelta } from '../types';

interface ShiftDashboardViewProps {
  shift: Shift | null;
  metrics: ShiftMetrics | null;
  loading: boolean;
  error: Error | null;
}

// Mock metrics for blurred preview when shift is closed
const createMockMetric = (value = 0, deltaPercent = 0): ShiftMetricWithDelta => ({
  value,
  deltaPercent,
});

const MOCK_METRICS: ShiftMetrics = {
  financial: {
    totalRevenue: createMockMetric(0),
    cash: createMockMetric(0),
    cashlessCards: createMockMetric(0),
    cashlessApp: createMockMetric(0),
    bonusPayments: createMockMetric(0),
    bonusesWrittenOff: createMockMetric(0),
    balanceCorrectionPositive: createMockMetric(0),
    balanceCorrectionNegative: createMockMetric(0),
    returns: createMockMetric(0),
    returnsCount: 0,
    averageCheck: createMockMetric(0),
    averageCheckSessions: createMockMetric(0),
    averageCheckBar: createMockMetric(0),
    averageCheckCombo: createMockMetric(0),
    averageCheckTopup: createMockMetric(0),
    transactionCount: createMockMetric(0),
    sessionsTransactionCount: 0,
    barTransactionCount: 0,
    comboTransactionCount: 0,
    topupTransactionCount: 0,
    productsSold: 0,
    expenses: createMockMetric(0),
    collections: createMockMetric(0),
    accountBalanceSpent: createMockMetric(0),
    accountBonusesSpent: createMockMetric(0),
    sessionsRevenue: createMockMetric(0),
    sessionsRevenueCash: createMockMetric(0),
    sessionsRevenueCashlessCards: createMockMetric(0),
    sessionsRevenueCashlessApp: createMockMetric(0),
    barRevenue: createMockMetric(0),
    barRevenueCash: createMockMetric(0),
    barRevenueCashlessCards: createMockMetric(0),
    barRevenueCashlessApp: createMockMetric(0),
    comboRevenue: createMockMetric(0),
    comboRevenueCash: createMockMetric(0),
    comboRevenueCashlessCards: createMockMetric(0),
    comboRevenueCashlessApp: createMockMetric(0),
    topupRevenue: createMockMetric(0),
    topupRevenueCash: createMockMetric(0),
    topupRevenueCashlessCards: createMockMetric(0),
    topupRevenueCashlessApp: createMockMetric(0),
  },
  operational: {
    activeSessions: 0,
    freePCs: 0,
    bookings: 0,
    hallOccupancy: 0,
    hallOccupancyHistory: [],
    extensions: 0,
    transfers: 0,
    averageSessionDuration: 0,
    completedSessions: 0,
    newClientsKnown: 0,
    newClientsUnknown: 0,
    returningGuests: 0,
  },
  cashbox: {
    currentCash: 0,
    collectionsCount: 0,
    collectionsAmount: 0,
    expensesAmount: 0,
  },
};

export const ShiftDashboardView: React.FC<ShiftDashboardViewProps> = ({
  shift,
  metrics,
  loading,
  error,
}) => {
  const { simplified } = useShiftDashboardMode();

  if (loading) {
    return <AppLoading fullscreen={false} />;
  }

  if (error) {
    return (
      <EmptyState
        icon={AlertCircle}
        title="Ошибка загрузки данных"
        description={error.message || 'Не удалось загрузить данные смены'}
      />
    );
  }

  const isShiftOpen = shift?.status === 'open';
  const displayMetrics = isShiftOpen ? metrics : MOCK_METRICS;

  if (simplified) {
    return (
      <div className="space-y-6">
        <div className={cn('relative', !isShiftOpen && 'min-h-[300px]')}>
          <div className={cn(!isShiftOpen && 'blur-sm pointer-events-none')}>
            <Card>
              <CardContent className="p-6">
                <div className="text-2xl font-semibold leading-none tracking-tight mb-6">
                  Финансовые показатели
                </div>
                <FinancialMetricsCard metrics={displayMetrics.financial} onlyRevenue />
              </CardContent>
            </Card>
          </div>
          {!isShiftOpen && (
            <div className="absolute inset-0 flex items-center justify-center bg-background/80 backdrop-blur-sm rounded-lg z-10">
              <div className="text-center space-y-2 px-6">
                <AlertCircle className="h-12 w-12 mx-auto text-muted-foreground" />
                <h3 className="text-lg font-semibold">Смена закрыта</h3>
                <p className="text-sm text-muted-foreground max-w-md">
                  Откройте смену, чтобы начать работу и увидеть актуальные данные
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Metrics with blur overlay if shift is closed */}
      <div className={cn('relative', !isShiftOpen && 'min-h-[400px]')}>
        <div className={cn(!isShiftOpen && 'blur-sm pointer-events-none')}>
          {displayMetrics ? (
            <Card>
              <CardContent className="space-y-8 p-6">
                {/* Финансовые показатели */}
                <div className="space-y-6">
                  <div className="text-2xl font-semibold leading-none tracking-tight">
                    Финансовые показатели
                  </div>
                  <FinancialMetricsCard 
                    metrics={displayMetrics.financial}
                  />
                </div>

                {/* Разделитель */}
                <div className="border-t border-border" />

                {/* Операционные показатели */}
                <div className="space-y-6">
                  <div className="text-2xl font-semibold leading-none tracking-tight">
                    Операционные показатели
                  </div>
                  <OperationalMetricsCard 
                    metrics={displayMetrics.operational} 
                    shift={shift} 
                  />
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardContent className="p-12">
                <div className="text-center text-muted-foreground">
                  Данные метрик недоступны
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Overlay message when shift is closed */}
        {!isShiftOpen && (
          <div className="absolute inset-0 flex items-center justify-center bg-background/80 backdrop-blur-sm rounded-lg z-10">
            <div className="text-center space-y-2 px-6">
              <AlertCircle className="h-12 w-12 mx-auto text-muted-foreground" />
              <h3 className="text-lg font-semibold">Смена закрыта</h3>
              <p className="text-sm text-muted-foreground max-w-md">
                Откройте смену, чтобы начать работу и увидеть актуальные данные
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
