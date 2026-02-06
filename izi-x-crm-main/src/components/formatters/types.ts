import type { IntlShape } from 'react-intl';
import type { LucideIcon } from 'lucide-react';
import type {
  ChargeSubject,
  TimeUnit,
  TransactionDirection,
  TransactionType,
} from '@graphql/generated/graphql';
import type { Amount } from '@graphql/generated/graphql';
import type { formatCurrency } from './internal/clubCurrency';

export interface Formatters {
  // Locale & basic formatting
  locale: string;
  formatDate: (timestamp: number | string, format?: 'short' | 'long' | 'datetime') => string;
  formatTime: (timestamp: number | string) => string;
  formatNumber: (value: unknown) => string;
  formatPhone: (value: string | number | null | undefined, patterns?: readonly string[]) => string;
  formatPlayerName: (name?: string | null, surname?: string | null, fallback?: string) => string;
  formatTimeUnitLabelWithCount: (unit: TimeUnit, count: number) => string;

  formatTransactionTypeLabel: {
    (type: TransactionType): string;
    (intl: IntlShape, type: TransactionType): string;
  };
  TRANSACTION_TYPE_META: Partial<
    Record<TransactionType, { icon: LucideIcon; sign: '+' | '-'; positive: boolean }>
  > & {
    WITHDRAW?: { icon: LucideIcon; sign: '+' | '-'; positive: boolean };
  };
  getTransactionTypeIcon: (type: TransactionType) => LucideIcon;
  isPositiveTransaction: (type: TransactionType) => boolean;
  formatTransactionSubjectLabel: {
    (subject: ChargeSubject): string;
    (intl: IntlShape, subject: ChargeSubject): string;
  };

  // Domain helpers used in non-React flows (cashbox, etc)
  formatCurrency: (amount: number, currency?: Parameters<typeof formatCurrency>[1]) => string;
  getCurrencyMultiplier: (currency: string | null) => number;
  minorToMajor: (minor: number, currencyMultiplier: number) => number;

  // Convenience (used around transactions)
  formatTransactionAmount: (
    amount: Amount,
    type: TransactionType,
    format: (amount: Amount) => string,
    direction?: TransactionDirection
  ) => string;
  getTransactionDirectionFromType: (type: TransactionType) => TransactionDirection | undefined;

  // Escape hatch (rare): allows using the same intl in other helper factories without importing useIntl again.
  intl: IntlShape;
}
