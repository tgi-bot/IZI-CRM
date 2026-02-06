import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useCurrentClub } from '@/src/pages/crm/hooks';
import { useCurrentUserProfile } from '@/src/core/auth';
import { useStorage } from '@/src/core';
import { useSnackbar } from '@/src/components';
import { simulateCashboxHandshake } from '../utils/cashboxSimulation';

import type {
  Shift,
  ShiftMetrics,
  ShiftOperation,
  ShiftOperationResult,
  ShiftMetricWithDelta,
  ShiftCashboxMetrics,
  ShiftCloseData,
} from '../types';

/** Формат: "03.02.2026 в 10:14:32" */
function formatOperationTime(d: Date = new Date()): string {
  const pad = (n: number) => n.toString().padStart(2, '0');
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()} в ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

/**
 * Hook for shift dashboard data and operations
 */
export function useShiftDashboard() {
  const { clubId, club } = useCurrentClub();
  const user = useCurrentUserProfile();
  const storage = useStorage();
  const snackbar = useSnackbar();
  const [currentTime, setCurrentTime] = useState(() => Date.now());
  const [shift, setShift] = useState<Shift | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!clubId) {
      setShift(null);
      return;
    }
    const savedShift = storage.get<Shift | null>(`currentShift_${clubId}`, null);
    if (savedShift && savedShift.status === 'open') {
      setShift(savedShift);
    } else {
      setShift(null);
    }
  }, [clubId, storage]);

  useEffect(() => {
    if (shift && clubId) {
      storage.set(`currentShift_${clubId}`, shift);
    }
  }, [shift, clubId, storage]);

  useEffect(() => {
    const interval = setInterval(() => setCurrentTime(Date.now()), 1000);
    return () => clearInterval(interval);
  }, []);

  const createMetric = (value = 0, deltaPercent = 0): ShiftMetricWithDelta => ({
    value,
    deltaPercent,
  });

  const createCashbox = (): ShiftCashboxMetrics => ({
    currentCash: 0,
    collectionsCount: 0,
    collectionsAmount: 0,
    expensesAmount: 0,
  });

  const metrics: ShiftMetrics | null = useMemo(() => {
    if (shift?.status !== 'open') return null;

    let hallOccupancyHistory: Array<{ time: string; value: number }> = [];
    if (shift.startTime) {
      const startTime = new Date(shift.startTime);
      const now = new Date();
      const hoursPassed = Math.floor((now.getTime() - startTime.getTime()) / (60 * 60 * 1000));

      for (let i = 0; i < hoursPassed; i++) {
        const hourTime = new Date(startTime);
        hourTime.setHours(startTime.getHours() + i);
        const timeStr = hourTime.toLocaleTimeString('ru-RU', {
          hour: '2-digit',
          minute: '2-digit',
        });
        const values = [15, 25, 35, 45, 55, 58, 60, 62, 65, 68, 70, 72];
        hallOccupancyHistory.push({ time: timeStr, value: values[i] ?? 58 });
      }
    }

    return {
      financial: {
        totalRevenue: createMetric(95000, 0),
        cash: createMetric(55000, 0),
        cashlessCards: createMetric(25000, 0),
        cashlessApp: createMetric(15000, 0),
        bonusPayments: createMetric(3500, 0),
        bonusesWrittenOff: createMetric(1200, 0),
        balanceCorrectionPositive: createMetric(500, 0),
        balanceCorrectionNegative: createMetric(300, 0),
        returns: createMetric(1500, 0),
        returnsCount: 2,
        averageCheck: createMetric(1180, 0),
        averageCheckSessions: createMetric(3333, 0),
        averageCheckBar: createMetric(1250, 0),
        averageCheckCombo: createMetric(2000, 0),
        averageCheckTopup: createMetric(2000, 0),
        transactionCount: createMetric(80, 0),
        sessionsTransactionCount: 50,
        barTransactionCount: 20,
        comboTransactionCount: 7,
        topupTransactionCount: 3,
        productsSold: 45,
        expenses: createMetric(2500, 0),
        collections: createMetric(0, 0),
        accountBalanceSpent: createMetric(12000, 0),
        accountBonusesSpent: createMetric(3500, 0),
        sessionsRevenue: createMetric(60000, 0),
        sessionsRevenueCash: createMetric(35000, 0),
        sessionsRevenueCashlessCards: createMetric(18000, 0),
        sessionsRevenueCashlessApp: createMetric(7000, 0),
        barRevenue: createMetric(25000, 0),
        barRevenueCash: createMetric(12000, 0),
        barRevenueCashlessCards: createMetric(8000, 0),
        barRevenueCashlessApp: createMetric(5000, 0),
        comboRevenue: createMetric(8000, 0),
        comboRevenueCash: createMetric(4000, 0),
        comboRevenueCashlessCards: createMetric(3000, 0),
        comboRevenueCashlessApp: createMetric(1000, 0),
        topupRevenue: createMetric(2000, 0),
        topupRevenueCash: createMetric(2000, 0),
        topupRevenueCashlessCards: createMetric(0, 0),
        topupRevenueCashlessApp: createMetric(0, 0),
      },
      operational: {
        activeSessions: 18,
        freePCs: 22,
        bookings: 6,
        hallOccupancy: 58,
        hallOccupancyHistory,
        extensions: 8,
        transfers: 3,
        averageSessionDuration: 7200,
        completedSessions: 42,
        newClientsKnown: 8,
        newClientsUnknown: 5,
        returningGuests: 15,
      },
      cashbox: {
        currentCash: 88300,
        collectionsCount: 0,
        collectionsAmount: 0,
        expensesAmount: 2500,
      },
    };
  }, [shift?.status, shift?.startTime]);

  const error = null;
  const canManageShift = true;

  const handleOperation = useCallback(
    async (operation: ShiftOperation, data?: ShiftCloseData): Promise<ShiftOperationResult> => {
      const shouldShowGlobalLoading = operation !== 'open';
      if (shouldShowGlobalLoading) {
        setLoading(true);
      }

      try {
        switch (operation) {
          case 'open': {
            await simulateCashboxHandshake('open-shift');
            const shiftStartTime = new Date(Date.now() - 6 * 60 * 60 * 1000 - 17 * 60 * 1000);
            const newShift: Shift = {
              id: `shift-${Date.now()}`,
              clubId: clubId ?? '',
              status: 'open',
              startTime: shiftStartTime.toISOString(),
              endTime: null,
              adminId: user?.id ?? null,
              adminName: user?.name ?? user?.email ?? 'Администратор',
              createdAt: shiftStartTime.toISOString(),
              updatedAt: new Date().toISOString(),
            };

            storage.set(`currentShift_${clubId}`, newShift);
            setShift(newShift);
            window.dispatchEvent(new Event('shiftUpdated'));
            const openTime = formatOperationTime(new Date());
            snackbar.success(
              React.createElement(
                'div',
                { className: 'flex flex-col gap-1' },
                React.createElement('span', { className: 'font-semibold' }, `Кассовая смена открыта ${openTime}.`),
                React.createElement('span', { className: 'text-sm opacity-95' }, 'Все операции будут учитываться в рамках текущей смены.')
              ),
              10000
            );

            return {
              success: true,
              shift: newShift,
            };
          }
          case 'close': {
            if (!shift || shift.status !== 'open') {
              return {
                success: false,
                message: 'Смена не открыта',
              };
            }

            let collectionAmount = 0;
            if (data?.collectAllCash && metrics?.cashbox) {
              collectionAmount = metrics.cashbox.currentCash;
            }

            await simulateCashboxHandshake('close-shift');

            const closedShift: Shift = {
              ...shift,
              status: 'closed',
              endTime: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
              comment: data?.comment,
            };

            if (metrics && collectionAmount > 0) {
              const updatedMetrics: ShiftMetrics = {
                ...metrics,
                financial: {
                  ...metrics.financial,
                  collections: {
                    value: metrics.financial.collections.value + collectionAmount,
                    deltaPercent: 0,
                  },
                },
                cashbox: {
                  ...metrics.cashbox,
                  collectionsCount: metrics.cashbox.collectionsCount + 1,
                  collectionsAmount: metrics.cashbox.collectionsAmount + collectionAmount,
                  currentCash: metrics.cashbox.currentCash - collectionAmount,
                },
              };
              storage.set(`shiftMetrics_${closedShift.id}`, updatedMetrics);
            } else if (metrics) {
              storage.set(`shiftMetrics_${closedShift.id}`, metrics);
            }

            setShift(null);

            const closedShifts = storage.get<Shift[]>(`closedShifts_${clubId}`, []);
            closedShifts.unshift(closedShift);
            if (closedShifts.length > 100) {
              closedShifts.splice(100);
            }
            storage.set(`closedShifts_${clubId}`, closedShifts);
            storage.remove(`currentShift_${clubId}`);

            window.dispatchEvent(new Event('shiftUpdated'));

            const closeTime = formatOperationTime(new Date());
            const currency = club?.currency ?? 'RUB';

            if (collectionAmount > 0) {
              snackbar.success(
                React.createElement(
                  'div',
                  { className: 'flex flex-col gap-1' },
                  React.createElement('span', { className: 'font-semibold' }, `Кассовая смена закрыта ${closeTime}.`),
                  React.createElement('span', { className: 'text-sm opacity-95' }, 'Все операции за период зафиксированы.')
                ),
                8000
              );
              const collectionAmountStr = collectionAmount.toLocaleString('ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
              snackbar.success(
                React.createElement(
                  'div',
                  { className: 'flex flex-col gap-1' },
                  React.createElement('span', { className: 'font-semibold' }, 'Инкассация выполнена.'),
                  React.createElement('span', { className: 'text-sm opacity-95' }, `Из кассы изъято: ${collectionAmountStr} ${currency}.`)
                ),
                8000
              );
            } else {
              snackbar.success(
                React.createElement(
                  'div',
                  { className: 'flex flex-col gap-1' },
                  React.createElement('span', { className: 'font-semibold' }, `Кассовая смена закрыта ${closeTime}.`),
                  React.createElement('span', { className: 'text-sm opacity-95' }, 'Все операции за период зафиксированы.')
                ),
                8000
              );
            }

            return {
              success: true,
              shift: closedShift,
            };
          }

          case 'interim-report': {
            if (!shift || shift.status !== 'open') {
              return {
                success: false,
                message: 'Смена не открыта',
              };
            }
            await simulateCashboxHandshake('interim-report');
            snackbar.success('Промежуточный отчет отправлен на печать');
            return {
              success: true,
            };
          }

          case 'collection': {
            if (!shift || shift.status !== 'open') {
              return {
                success: false,
                message: 'Смена не открыта',
              };
            }
            const collAmount = data?.collectionAmount ?? 0;
            await simulateCashboxHandshake('collection');
            const collTime = formatOperationTime(new Date());
            const collCurrency = club?.currency ?? 'RUB';
            const collAmountStr = collAmount.toLocaleString('ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
            snackbar.success(
              React.createElement(
                'div',
                { className: 'flex flex-col gap-1' },
                React.createElement('span', { className: 'font-semibold' }, `Инкассация выполнена ${collTime}.`),
                React.createElement('span', { className: 'text-sm opacity-95' }, `Из кассы изъято: ${collAmountStr} ${collCurrency}.`)
              ),
              8000
            );
            return {
              success: true,
            };
          }

          default:
            return {
              success: false,
              message: 'Неизвестная операция',
            };
        }
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'Произошла ошибка';
        snackbar.error(errorMessage);
        return {
          success: false,
          message: errorMessage,
        };
      } finally {
        if (shouldShowGlobalLoading) {
          setLoading(false);
        }
      }
    },
    [clubId, club, user, shift, metrics, storage, snackbar]
  );

  const shiftDuration =
    shift?.startTime && shift.status === 'open'
      ? Math.floor((currentTime - new Date(shift.startTime).getTime()) / 1000)
      : null;

  return {
    shift,
    metrics,
    loading,
    error,
    currentTime,
    shiftDuration,
    canManageShift,
    handleOperation,
    refetch: () => {},
  };
}
