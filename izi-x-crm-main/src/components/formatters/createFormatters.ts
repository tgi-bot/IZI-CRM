import type { IntlShape } from 'react-intl';
import type { ChargeSubject, TransactionType } from '@graphql/generated/graphql';
import { formatCurrency } from './internal/clubCurrency';
import { getCurrencyMultiplier, minorToMajor } from './internal/currencyMultiplier';
import {
  formatDate as formatDatePure,
  formatNumber as formatNumberPure,
  formatPhone,
  formatPlayerName,
  formatTime as formatTimePure,
} from './internal/baseFormat';
import { getTimeUnitMessageKey } from './internal/timeUnit';
import {
  formatTransactionTypeLabel,
  getTransactionTypeIcon,
  isPositiveTransaction,
  TRANSACTION_TYPE_META,
  formatTransactionAmount,
} from './internal/transactionType';
import { formatTransactionSubjectLabel } from './internal/transactionSubject';
import { getTransactionDirectionFromType } from './internal/transactionDirection';
import type { Formatters } from './types';

function isIntlShape(value: unknown): value is IntlShape {
  if (typeof value !== 'object' || value === null) return false;
  if (!('formatMessage' in value)) return false;

  const maybe = value as { formatMessage?: unknown };

  return typeof maybe.formatMessage === 'function';
}

export function createFormatters(intl: IntlShape): Formatters {
  const locale = intl.locale || 'ru-RU';

  return {
    intl,
    locale,
    formatDate: (timestamp, format = 'short') => formatDatePure(timestamp, format, locale),
    formatTime: (timestamp) => formatTimePure(timestamp, locale),
    formatNumber: (value) => formatNumberPure(value, locale),
    formatPhone,
    formatPlayerName,
    formatTimeUnitLabelWithCount: (unit, count) =>
      intl.formatMessage({ id: getTimeUnitMessageKey(unit) }, { count }),

    formatTransactionTypeLabel: ((a: TransactionType | IntlShape, b?: TransactionType) => {
      if (isIntlShape(a)) return formatTransactionTypeLabel(a, b!);

      return formatTransactionTypeLabel(intl, a);
    }) as Formatters['formatTransactionTypeLabel'],
    TRANSACTION_TYPE_META,
    getTransactionTypeIcon,
    isPositiveTransaction,
    formatTransactionAmount,

    formatTransactionSubjectLabel: ((a: ChargeSubject | IntlShape, b?: ChargeSubject) => {
      if (isIntlShape(a)) return formatTransactionSubjectLabel(a, b!);

      return formatTransactionSubjectLabel(intl, a);
    }) as Formatters['formatTransactionSubjectLabel'],
    getTransactionDirectionFromType,

    formatCurrency,
    getCurrencyMultiplier,
    minorToMajor,
  };
}
