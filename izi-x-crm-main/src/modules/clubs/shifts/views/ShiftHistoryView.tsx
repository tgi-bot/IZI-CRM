import React, { useState } from 'react';
import { AppLoading, EmptyState } from '@/src/components';
import { AlertCircle } from 'lucide-react';
import { useStorage } from '@/src/core';
import { ShiftCard } from './components/ShiftCard';
import { useShiftHistory } from '../hooks/useShiftHistory';
import type { ShiftMetrics } from '../types';

export const ShiftHistoryView: React.FC = () => {
  const storage = useStorage();
  const { shifts, loading, error } = useShiftHistory();
  const [shiftMetrics, setShiftMetrics] = useState<Map<string, ShiftMetrics>>(new Map());

  // Load metrics for all shifts on mount
  React.useEffect(() => {
    if (shifts.length === 0) return;

    const newMetrics = new Map(shiftMetrics);
    let hasNew = false;

    // Define metrics data for cashbox calculation
    const metricsDataByShiftId: Record<string, { cash: number; returns: number; expenses: number; collections: number }> = {
      'shift-example-3': { cash: 58000, returns: 2200, expenses: 4200, collections: 45000 },
      'shift-example-2': { cash: 68000, returns: 1800, expenses: 3500, collections: 50000 },
      'shift-example-1': { cash: 85000, returns: 2500, expenses: 4500, collections: 60000 },
      'shift-open-1': { cash: 55000, returns: 1500, expenses: 2500, collections: 0 },
      'shift-closed-1': { cash: 85000, returns: 2500, expenses: 4500, collections: 60000 },
      'shift-closed-2': { cash: 68000, returns: 1800, expenses: 3500, collections: 50000 },
      'shift-closed-3': { cash: 58000, returns: 2200, expenses: 4200, collections: 45000 },
    };

    // Sort shifts chronologically (oldest to newest) for cashbox calculation
    const sortedShiftsChronologically = [...shifts].sort((a, b) => {
      const aTime = a.startTime ? new Date(a.startTime).getTime() : 0;
      const bTime = b.startTime ? new Date(b.startTime).getTime() : 0;
      return aTime - bTime; // Oldest first
    });

    // Calculate cashbox for each shift in chronological order
    const cashboxByShiftId = new Map<string, number>();
    sortedShiftsChronologically.forEach((shift) => {
      // Get shift metrics data - для открытой смены используем данные из 'shift-open-1'
      const shiftDataKey = shift.status === 'open' ? 'shift-open-1' : shift.id;
      const shiftData = metricsDataByShiftId[shiftDataKey] || 
        metricsDataByShiftId[shift.id] ||
        (shift.status === 'open' ? metricsDataByShiftId['shift-open-1'] : metricsDataByShiftId['shift-closed-1']) ||
        { cash: 0, returns: 0, expenses: 0, collections: 0 };

      // Get previous shift's cashbox (from previous shift in chronological order)
      const shiftIndex = sortedShiftsChronologically.findIndex(s => s.id === shift.id);
      const previousShift = shiftIndex > 0 ? sortedShiftsChronologically[shiftIndex - 1] : null;
      const previousCashbox = previousShift ? (cashboxByShiftId.get(previousShift.id) ?? 0) : 0;

      // Calculate: previous cashbox + cash - returns - expenses - collections
      const currentCashbox = previousCashbox + shiftData.cash - shiftData.returns - shiftData.expenses - shiftData.collections;
      // Для открытой смены сохраняем также с ключом 'shift-open-1' для совместимости
      if (shift.status === 'open') {
        cashboxByShiftId.set('shift-open-1', currentCashbox);
      }
      cashboxByShiftId.set(shift.id, currentCashbox);
    });

    shifts.forEach((shift, index) => {
      if (!newMetrics.has(shift.id)) {
        hasNew = true;
        
        // Try to load saved metrics from storage (for closed shifts with collections)
        const savedMetrics = storage.get<ShiftMetrics | null>(`shiftMetrics_${shift.id}`, null);
        if (savedMetrics) {
          newMetrics.set(shift.id, savedMetrics);
          hasNew = true;
          return;
        }
        
        // TODO: Load metrics from API
        // For now, create mock metrics with different values for each shift
        const shiftIndex = shifts.length - index; // Reverse index for shift number
        
        // Different metrics for each shift
        // Note: For current open shift, metrics should come from dashboard
        const metricsByShift: Record<string, ShiftMetrics> = {
          // Current open shift (shift 4) - will use metrics from dashboard if available
          // For now using mock metrics, but structure is ready for real data
          'shift-open-1': {
            // Open shift - current metrics
            financial: {
              totalRevenue: { value: 95000, deltaPercent: 0 },
              cash: { value: 55000, deltaPercent: 0 },
              cashlessCards: { value: 25000, deltaPercent: 0 },
              cashlessApp: { value: 15000, deltaPercent: 0 },
              bonusPayments: { value: 3500, deltaPercent: 0 },
              bonusesWrittenOff: { value: 1200, deltaPercent: 0 },
              balanceCorrectionPositive: { value: 500, deltaPercent: 0 },
              balanceCorrectionNegative: { value: 300, deltaPercent: 0 },
              returns: { value: 1500, deltaPercent: 0 },
              returnsCount: 2,
              averageCheck: { value: 1180, deltaPercent: 0 },
              averageCheckSessions: { value: 3333, deltaPercent: 0 },
              averageCheckBar: { value: 1250, deltaPercent: 0 },
              averageCheckCombo: { value: 2000, deltaPercent: 0 },
              averageCheckTopup: { value: 2000, deltaPercent: 0 },
              transactionCount: { value: 80, deltaPercent: 0 },
              sessionsTransactionCount: 50,
              barTransactionCount: 20,
              comboTransactionCount: 7,
              topupTransactionCount: 3,
              productsSold: 45,
              expenses: { value: 2500, deltaPercent: 0 },
              collections: { value: 0, deltaPercent: 0 },
              accountBalanceSpent: { value: 12000, deltaPercent: 0 },
              accountBonusesSpent: { value: 3500, deltaPercent: 0 },
              sessionsRevenue: { value: 60000, deltaPercent: 0 },
              sessionsRevenueCash: { value: 35000, deltaPercent: 0 },
              sessionsRevenueCashlessCards: { value: 18000, deltaPercent: 0 },
              sessionsRevenueCashlessApp: { value: 7000, deltaPercent: 0 },
              barRevenue: { value: 25000, deltaPercent: 0 },
              barRevenueCash: { value: 12000, deltaPercent: 0 },
              barRevenueCashlessCards: { value: 8000, deltaPercent: 0 },
              barRevenueCashlessApp: { value: 5000, deltaPercent: 0 },
              comboRevenue: { value: 8000, deltaPercent: 0 },
              comboRevenueCash: { value: 4000, deltaPercent: 0 },
              comboRevenueCashlessCards: { value: 3000, deltaPercent: 0 },
              comboRevenueCashlessApp: { value: 1000, deltaPercent: 0 },
              topupRevenue: { value: 2000, deltaPercent: 0 },
              topupRevenueCash: { value: 2000, deltaPercent: 0 },
              topupRevenueCashlessCards: { value: 0, deltaPercent: 0 },
              topupRevenueCashlessApp: { value: 0, deltaPercent: 0 },
            },
            operational: {
              activeSessions: 18,
              freePCs: 22,
              bookings: 6,
              hallOccupancy: 58,
              hallOccupancyHistory: [], // Will be generated dynamically based on shift start time
              extensions: 8,
              transfers: 3,
              averageSessionDuration: 7200,
              completedSessions: 42,
              newClientsKnown: 8,
              newClientsUnknown: 5,
              returningGuests: 15,
            },
            cashbox: {
              // currentCash будет переопределен ниже из cashboxByShiftId
              currentCash: 88300, // Временное значение, будет переопределено
              collectionsCount: 0,
              collectionsAmount: 0,
              expensesAmount: 2500,
            },
          },
          'shift-closed-1': {
            // Yesterday's shift - good performance
            financial: {
              totalRevenue: { value: 145000, deltaPercent: 0 },
              cash: { value: 85000, deltaPercent: 0 },
              cashlessCards: { value: 40000, deltaPercent: 0 },
              cashlessApp: { value: 20000, deltaPercent: 0 },
              bonusPayments: { value: 6500, deltaPercent: 0 },
              returns: { value: 2500, deltaPercent: 0 },
              returnsCount: 4,
              averageCheck: { value: 1320, deltaPercent: 0 },
              averageCheckSessions: { value: 3800, deltaPercent: 0 },
              averageCheckBar: { value: 1400, deltaPercent: 0 },
              averageCheckCombo: { value: 2400, deltaPercent: 0 },
              averageCheckTopup: { value: 3000, deltaPercent: 0 },
              transactionCount: { value: 110, deltaPercent: 0 },
              sessionsTransactionCount: 25,
              barTransactionCount: 25,
              comboTransactionCount: 5,
              topupTransactionCount: 1,
              productsSold: 65,
              expenses: { value: 4500, deltaPercent: 0 },
              collections: { value: 60000, deltaPercent: 0 },
              accountBalanceSpent: { value: 18000, deltaPercent: 0 },
              accountBonusesSpent: { value: 6500, deltaPercent: 0 },
              sessionsRevenue: { value: 95000, deltaPercent: 0 },
              sessionsRevenueCash: { value: 55000, deltaPercent: 0 },
              sessionsRevenueCashlessCards: { value: 28000, deltaPercent: 0 },
              sessionsRevenueCashlessApp: { value: 12000, deltaPercent: 0 },
              barRevenue: { value: 35000, deltaPercent: 0 },
              barRevenueCash: { value: 18000, deltaPercent: 0 },
              barRevenueCashlessCards: { value: 10000, deltaPercent: 0 },
              barRevenueCashlessApp: { value: 7000, deltaPercent: 0 },
              comboRevenue: { value: 12000, deltaPercent: 0 },
              comboRevenueCash: { value: 7000, deltaPercent: 0 },
              comboRevenueCashlessCards: { value: 3000, deltaPercent: 0 },
              comboRevenueCashlessApp: { value: 2000, deltaPercent: 0 },
              topupRevenue: { value: 3000, deltaPercent: 0 },
              topupRevenueCash: { value: 3000, deltaPercent: 0 },
              topupRevenueCashlessCards: { value: 0, deltaPercent: 0 },
              topupRevenueCashlessApp: { value: 0, deltaPercent: 0 },
            },
            operational: {
              activeSessions: 28,
              freePCs: 12,
              bookings: 12,
              hallOccupancy: 72,
              hallOccupancyHistory: [
                { time: '10:00', value: 25 },
                { time: '12:00', value: 45 },
                { time: '14:00', value: 65 },
                { time: '16:00', value: 75 },
                { time: '18:00', value: 80 },
                { time: '20:00', value: 70 },
                { time: '22:00', value: 55 },
              ],
              extensions: 15,
              transfers: 7,
              averageSessionDuration: 7800,
              completedSessions: 58,
              newClientsKnown: 12,
              newClientsUnknown: 7,
              returningGuests: 22,
            },
            cashbox: {
              currentCash: cashboxByShiftId.get('shift-example-1') ?? 37300,
              collectionsCount: 2,
              collectionsAmount: 60000,
              expensesAmount: 4500,
            },
          },
          'shift-closed-2': {
            // 2 days ago - average performance
            financial: {
              totalRevenue: { value: 112000, deltaPercent: 0 },
              cash: { value: 68000, deltaPercent: 0 },
              cashlessCards: { value: 30000, deltaPercent: 0 },
              cashlessApp: { value: 14000, deltaPercent: 0 },
              bonusPayments: { value: 4200, deltaPercent: 0 },
              returns: { value: 1800, deltaPercent: 0 },
              returnsCount: 3,
              averageCheck: { value: 1240, deltaPercent: 0 },
              averageCheckSessions: { value: 3600, deltaPercent: 0 },
              averageCheckBar: { value: 1300, deltaPercent: 0 },
              averageCheckCombo: { value: 2200, deltaPercent: 0 },
              averageCheckTopup: { value: 3000, deltaPercent: 0 },
              transactionCount: { value: 90, deltaPercent: 0 },
              sessionsTransactionCount: 20,
              barTransactionCount: 20,
              comboTransactionCount: 4,
              topupTransactionCount: 1,
              productsSold: 52,
              expenses: { value: 3500, deltaPercent: 0 },
              collections: { value: 50000, deltaPercent: 0 },
              accountBalanceSpent: { value: 14000, deltaPercent: 0 },
              accountBonusesSpent: { value: 4200, deltaPercent: 0 },
              sessionsRevenue: { value: 72000, deltaPercent: 0 },
              sessionsRevenueCash: { value: 44000, deltaPercent: 0 },
              sessionsRevenueCashlessCards: { value: 20000, deltaPercent: 0 },
              sessionsRevenueCashlessApp: { value: 8000, deltaPercent: 0 },
              barRevenue: { value: 28000, deltaPercent: 0 },
              barRevenueCash: { value: 14000, deltaPercent: 0 },
              barRevenueCashlessCards: { value: 8000, deltaPercent: 0 },
              barRevenueCashlessApp: { value: 6000, deltaPercent: 0 },
              comboRevenue: { value: 9000, deltaPercent: 0 },
              comboRevenueCash: { value: 5000, deltaPercent: 0 },
              comboRevenueCashlessCards: { value: 2500, deltaPercent: 0 },
              comboRevenueCashlessApp: { value: 1500, deltaPercent: 0 },
              topupRevenue: { value: 3000, deltaPercent: 0 },
              topupRevenueCash: { value: 3000, deltaPercent: 0 },
              topupRevenueCashlessCards: { value: 0, deltaPercent: 0 },
              topupRevenueCashlessApp: { value: 0, deltaPercent: 0 },
            },
            operational: {
              activeSessions: 22,
              freePCs: 18,
              bookings: 9,
              hallOccupancy: 62,
              hallOccupancyHistory: [
                { time: '10:00', value: 18 },
                { time: '12:00', value: 38 },
                { time: '14:00', value: 58 },
                { time: '16:00', value: 68 },
                { time: '18:00', value: 70 },
                { time: '20:00', value: 60 },
                { time: '22:00', value: 48 },
              ],
              extensions: 10,
              transfers: 4,
              averageSessionDuration: 6900,
              completedSessions: 45,
              newClientsKnown: 6,
              newClientsUnknown: 4,
              returningGuests: 18,
            },
            cashbox: {
              currentCash: cashboxByShiftId.get('shift-example-2') ?? 19300,
              collectionsCount: 1,
              collectionsAmount: 50000,
              expensesAmount: 3500,
            },
          },
          'shift-closed-3': {
            // 3 days ago - lower performance (24 hour shift)
            financial: {
              totalRevenue: { value: 98000, deltaPercent: 0 },
              cash: { value: 58000, deltaPercent: 0 },
              cashlessCards: { value: 28000, deltaPercent: 0 },
              cashlessApp: { value: 12000, deltaPercent: 0 },
              bonusPayments: { value: 3800, deltaPercent: 0 },
              returns: { value: 2200, deltaPercent: 0 },
              returnsCount: 5,
              averageCheck: { value: 1150, deltaPercent: 0 },
              averageCheckSessions: { value: 3400, deltaPercent: 0 },
              averageCheckBar: { value: 1200, deltaPercent: 0 },
              averageCheckCombo: { value: 2000, deltaPercent: 0 },
              averageCheckTopup: { value: 4000, deltaPercent: 0 },
              transactionCount: { value: 85, deltaPercent: 0 },
              sessionsTransactionCount: 50,
              barTransactionCount: 20,
              comboTransactionCount: 7,
              topupTransactionCount: 3,
              productsSold: 48,
              expenses: { value: 4200, deltaPercent: 0 },
              collections: { value: 45000, deltaPercent: 0 },
              accountBalanceSpent: { value: 11000, deltaPercent: 0 },
              accountBonusesSpent: { value: 3800, deltaPercent: 0 },
              sessionsRevenue: { value: 62000, deltaPercent: 0 },
              sessionsRevenueCash: { value: 36000, deltaPercent: 0 },
              sessionsRevenueCashlessCards: { value: 18000, deltaPercent: 0 },
              sessionsRevenueCashlessApp: { value: 8000, deltaPercent: 0 },
              barRevenue: { value: 24000, deltaPercent: 0 },
              barRevenueCash: { value: 12000, deltaPercent: 0 },
              barRevenueCashlessCards: { value: 8000, deltaPercent: 0 },
              barRevenueCashlessApp: { value: 4000, deltaPercent: 0 },
              comboRevenue: { value: 8000, deltaPercent: 0 },
              comboRevenueCash: { value: 5000, deltaPercent: 0 },
              comboRevenueCashlessCards: { value: 2000, deltaPercent: 0 },
              comboRevenueCashlessApp: { value: 1000, deltaPercent: 0 },
              topupRevenue: { value: 4000, deltaPercent: 0 },
              topupRevenueCash: { value: 4000, deltaPercent: 0 },
              topupRevenueCashlessCards: { value: 0, deltaPercent: 0 },
              topupRevenueCashlessApp: { value: 0, deltaPercent: 0 },
            },
            operational: {
              activeSessions: 20,
              freePCs: 20,
              bookings: 7,
              hallOccupancy: 55,
              hallOccupancyHistory: [
                { time: '10:00', value: 20 },
                { time: '11:00', value: 28 },
                { time: '12:00', value: 35 },
                { time: '13:00', value: 42 },
                { time: '14:00', value: 50 },
                { time: '15:00', value: 55 },
                { time: '16:00', value: 60 },
                { time: '17:00', value: 63 },
                { time: '18:00', value: 65 },
                { time: '19:00', value: 62 },
                { time: '20:00', value: 58 },
                { time: '21:00', value: 52 },
                { time: '22:00', value: 45 },
                { time: '23:00', value: 38 },
                { time: '00:00', value: 30 },
                { time: '01:00', value: 22 },
                { time: '02:00', value: 15 },
                { time: '03:00', value: 12 },
                { time: '04:00', value: 10 },
                { time: '05:00', value: 11 },
                { time: '06:00', value: 12 },
                { time: '07:00', value: 15 },
                { time: '08:00', value: 18 },
                { time: '09:00', value: 19 },
              ],
              extensions: 9,
              transfers: 3,
              averageSessionDuration: 7500,
              completedSessions: 52,
              newClientsKnown: 10,
              newClientsUnknown: 6,
              returningGuests: 20,
            },
            cashbox: {
              currentCash: cashboxByShiftId.get('shift-example-3') ?? 6600,
              collectionsCount: 1,
              collectionsAmount: 45000,
              expensesAmount: 4200,
            },
          },
        };

        // For open shifts, use open shift metrics template with dynamic history
        // For closed shifts, use metrics by shift ID or default
        let mockMetrics: ShiftMetrics;
        if (shift.status === 'open') {
          // Use open shift metrics template for any open shift
          const baseMetrics = metricsByShift['shift-open-1'] || metricsByShift['shift-closed-2'];
          // Generate dynamic history based on shift start time (realistic time, not round)
          const startTime = shift.startTime ? new Date(shift.startTime) : new Date(Date.now() - 6 * 60 * 60 * 1000 - 17 * 60 * 1000);
          const now = new Date();
          const hoursPassed = Math.floor((now.getTime() - startTime.getTime()) / (60 * 60 * 1000));
          
          const history: Array<{ time: string; value: number }> = [];
          for (let i = 0; i < hoursPassed; i++) {
            const hourTime = new Date(startTime);
            hourTime.setHours(startTime.getHours() + i);
            const timeStr = hourTime.toLocaleTimeString('ru-RU', {
              hour: '2-digit',
              minute: '2-digit',
            });
            const values = [15, 25, 35, 45, 55, 58, 60, 62, 65, 68, 70, 72];
            history.push({ time: timeStr, value: values[i] || 58 });
          }
          
          // Use calculated cashbox for open shift
          // Для открытой смены используем 'shift-open-1' как ключ для cashboxByShiftId
          const cashboxKey = 'shift-open-1';
          const calculatedCashbox = cashboxByShiftId.get(cashboxKey) ?? baseMetrics.cashbox.currentCash;
          
          mockMetrics = {
            ...baseMetrics,
            cashbox: {
              ...baseMetrics.cashbox,
              currentCash: calculatedCashbox,
            },
            operational: {
              ...baseMetrics.operational,
              hallOccupancyHistory: history,
            },
          };
        } else {
          mockMetrics = metricsByShift[shift.id] || metricsByShift['shift-closed-2'];
          
          // Generate hallOccupancyHistory for closed shifts based on actual shift duration
          // First hour: from actual start time to next :00 (e.g., 1:27 to 2:00)
          // Last hour: from previous :00 to actual end time (e.g., 1:00 to 1:11)
          // Middle hours: full hours from :00 to :00
          let hallOccupancyHistory: Array<{ time: string; value: number }> = [];
          if (shift.startTime && shift.endTime) {
            const startTime = new Date(shift.startTime);
            const endTime = new Date(shift.endTime);
            
            // First hour: from actual start time to next :00
            // If shift started at 1:27, first hour is 1:27-2:00
            const firstHourStart = new Date(startTime);
            const firstHourEnd = new Date(startTime);
            firstHourEnd.setMinutes(0, 0, 0);
            // If start time is not exactly at :00, move to next hour
            if (startTime.getTime() > firstHourEnd.getTime()) {
              firstHourEnd.setHours(firstHourEnd.getHours() + 1);
            }
            
            // Last hour: from previous :00 to actual end time
            // If shift ended at 1:11, last hour is 1:00-1:11
            const lastHourStart = new Date(endTime);
            lastHourStart.setMinutes(0, 0, 0);
            const lastHourEnd = new Date(endTime);
            
            // If first hour end is after last hour start, we only have one partial hour
            if (firstHourEnd.getTime() > lastHourStart.getTime()) {
              // Only one hour: from start to end
              const timeStr = startTime.toLocaleTimeString('ru-RU', {
                hour: '2-digit',
                minute: '2-digit',
              });
              hallOccupancyHistory.push({ 
                time: timeStr, 
                value: 35 
              });
            } else {
              // First hour (partial): from start time to next :00
              const firstTimeStr = startTime.toLocaleTimeString('ru-RU', {
                hour: '2-digit',
                minute: '2-digit',
              });
              hallOccupancyHistory.push({ 
                time: firstTimeStr, 
                value: 30 
              });
              
              // Full hours in between (if any)
              const fullHoursStart = new Date(firstHourEnd);
              const fullHoursEnd = new Date(lastHourStart);
              const fullHoursCount = Math.floor((fullHoursEnd.getTime() - fullHoursStart.getTime()) / (60 * 60 * 1000));
              
              for (let i = 0; i < fullHoursCount; i++) {
                const hourTime = new Date(fullHoursStart);
                hourTime.setHours(fullHoursStart.getHours() + i);
                const timeStr = hourTime.toLocaleTimeString('ru-RU', {
                  hour: '2-digit',
                  minute: '2-digit',
                });
                
                const baseValue = 35 + (i % 10) * 5;
                hallOccupancyHistory.push({ 
                  time: timeStr, 
                  value: baseValue 
                });
              }
              
              // Last hour (partial): from previous :00 to end time
              const lastTimeStr = lastHourStart.toLocaleTimeString('ru-RU', {
                hour: '2-digit',
                minute: '2-digit',
              });
              hallOccupancyHistory.push({ 
                time: lastTimeStr, 
                value: 40 
              });
            }
          }
          
          // Use calculated cashbox for closed shifts
          const calculatedCashbox = cashboxByShiftId.get(shift.id) ?? mockMetrics.cashbox.currentCash;
          
          mockMetrics = {
            ...mockMetrics,
            operational: {
              ...mockMetrics.operational,
              hallOccupancyHistory: hallOccupancyHistory.length > 0 ? hallOccupancyHistory : mockMetrics.operational.hallOccupancyHistory,
            },
            cashbox: {
              ...mockMetrics.cashbox,
              currentCash: calculatedCashbox,
            },
          };
        }
        newMetrics.set(shift.id, mockMetrics);
      }
    });

    if (hasNew) {
      setShiftMetrics(newMetrics);
    }
  }, [shifts, shiftMetrics, storage]);

  if (loading) {
    return <AppLoading fullscreen={false} />;
  }

  if (error) {
    return (
      <EmptyState
        icon={AlertCircle}
        title="Ошибка загрузки данных"
        description={error.message || 'Не удалось загрузить историю смен'}
      />
    );
  }

  if (shifts.length === 0) {
    return (
      <EmptyState
        icon={AlertCircle}
        title="Нет смен"
        description="История смен пуста"
      />
    );
  }

  return (
    <div className="space-y-4">
      {shifts.map((shift, index) => (
        <ShiftCard
          key={shift.id}
          shift={shift}
          shiftNumber={shifts.length - index} // Номер смены (от большего к меньшему)
          metrics={shiftMetrics.get(shift.id) || null}
        />
      ))}
    </div>
  );
};
