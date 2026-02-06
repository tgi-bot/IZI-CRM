/**
 * Shift types and interfaces
 */

export type ShiftStatus = 'open' | 'closed' | 'pending';

export interface Shift {
  id: string;
  clubId: string;
  status: ShiftStatus;
  startTime: string | null;
  endTime: string | null;
  adminId: string | null;
  adminName: string | null;
  createdAt: string;
  updatedAt: string;
  /** Comment left when closing the shift; shown in history on hover */
  comment?: string;
}

export interface ShiftMetricWithDelta {
  value: number;
  /**
   * Delta in percent relative to previous shift.
   * Positive — growth, negative — decline.
   */
  deltaPercent: number;
}

export interface ShiftFinancialMetrics {
  totalRevenue: ShiftMetricWithDelta;
  cash: ShiftMetricWithDelta;
  cashlessCards: ShiftMetricWithDelta;
  cashlessApp: ShiftMetricWithDelta;
  bonusPayments: ShiftMetricWithDelta;
  bonusesWrittenOff: ShiftMetricWithDelta;
  balanceCorrectionPositive: ShiftMetricWithDelta;
  balanceCorrectionNegative: ShiftMetricWithDelta;
  returns: ShiftMetricWithDelta;
  returnsCount: number;
  averageCheck: ShiftMetricWithDelta;
  averageCheckSessions: ShiftMetricWithDelta;
  averageCheckBar: ShiftMetricWithDelta;
  averageCheckCombo: ShiftMetricWithDelta;
  averageCheckTopup: ShiftMetricWithDelta;
  transactionCount: ShiftMetricWithDelta;
  sessionsTransactionCount: number;
  barTransactionCount: number;
  comboTransactionCount: number;
  topupTransactionCount: number;
  productsSold: number;
  expenses: ShiftMetricWithDelta;
  collections: ShiftMetricWithDelta;
  accountBalanceSpent: ShiftMetricWithDelta;
  accountBonusesSpent: ShiftMetricWithDelta;
  sessionsRevenue: ShiftMetricWithDelta;
  sessionsRevenueCash: ShiftMetricWithDelta;
  sessionsRevenueCashlessCards: ShiftMetricWithDelta;
  sessionsRevenueCashlessApp: ShiftMetricWithDelta;
  barRevenue: ShiftMetricWithDelta;
  barRevenueCash: ShiftMetricWithDelta;
  barRevenueCashlessCards: ShiftMetricWithDelta;
  barRevenueCashlessApp: ShiftMetricWithDelta;
  comboRevenue: ShiftMetricWithDelta;
  comboRevenueCash: ShiftMetricWithDelta;
  comboRevenueCashlessCards: ShiftMetricWithDelta;
  comboRevenueCashlessApp: ShiftMetricWithDelta;
  topupRevenue: ShiftMetricWithDelta;
  topupRevenueCash: ShiftMetricWithDelta;
  topupRevenueCashlessCards: ShiftMetricWithDelta;
  topupRevenueCashlessApp: ShiftMetricWithDelta;
}

export interface ShiftOperationalMetrics {
  activeSessions: number;
  freePCs: number;
  bookings: number;
  hallOccupancy: number;
  hallOccupancyHistory: Array<{ time: string; value: number }>;
  extensions: number;
  transfers: number;
  averageSessionDuration: number;
  completedSessions: number;
  newClientsKnown: number;
  newClientsUnknown: number;
  returningGuests: number;
}

export interface ShiftCashboxMetrics {
  currentCash: number;
  collectionsCount: number;
  collectionsAmount: number;
  expensesAmount: number;
}

export interface ShiftMetrics {
  financial: ShiftFinancialMetrics;
  operational: ShiftOperationalMetrics;
  cashbox: ShiftCashboxMetrics;
}

export type ShiftOperation = 'open' | 'close' | 'interim-report' | 'collection';

export interface ShiftCloseData {
  comment?: string;
  collectAllCash?: boolean;
  collectionAmount?: number;
  collectionComment?: string;
}

export interface ShiftOperationResult {
  success: boolean;
  message?: string;
  shift?: Shift;
}
