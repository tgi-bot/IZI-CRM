import type { IntlShape } from 'react-intl';
import {
  ArrowDownCircle,
  ArrowUpCircle,
  RotateCcw,
  Settings,
  ArrowLeftRight,
  LogOut,
  type LucideIcon,
} from 'lucide-react';
import { TransactionType, TransactionDirection } from '@graphql/generated/graphql';
import type { Amount } from '@graphql/generated/graphql';
import type { MessageKey } from '@/src/generated/messages';
import { mapEnumStrict } from './mapEnumStrict';

export const TRANSACTION_TYPE_LABEL_IDS: Record<TransactionType, MessageKey> = {
  [TransactionType.TopUp]: 'formatters.transactionType.topUp',
  [TransactionType.Charge]: 'formatters.transactionType.charge',
  [TransactionType.Refund]: 'formatters.transactionType.refund',
  [TransactionType.Adjustment]: 'formatters.transactionType.adjustment',
  [TransactionType.Transfer]: 'formatters.transactionType.transfer',
  [TransactionType.Withdraw]: 'formatters.transactionType.withdraw',
} satisfies Record<TransactionType, MessageKey>;
export function getTransactionTypeMessageKey(type: TransactionType): MessageKey {
  return mapEnumStrict(TRANSACTION_TYPE_LABEL_IDS, type);
}

export function formatTransactionTypeLabel(intl: IntlShape, type: TransactionType): string {
  const id = getTransactionTypeMessageKey(type);

  return intl.formatMessage({ id });
}

export function getTransactionTypeOptions(
  intl: IntlShape
): Array<{ value: TransactionType; label: string }> {
  return Object.values(TransactionType).map((type) => ({
    value: type,
    label: formatTransactionTypeLabel(intl, type),
  }));
}

interface TransactionTypeMeta {
  icon: LucideIcon;
  sign: '+' | '-';
  positive: boolean;
}

export const TRANSACTION_TYPE_META: Partial<Record<TransactionType, TransactionTypeMeta>> & {
  WITHDRAW?: TransactionTypeMeta;
} = {
  [TransactionType.TopUp]: {
    icon: ArrowUpCircle,
    sign: '+',
    positive: true,
  },
  [TransactionType.Charge]: {
    icon: ArrowDownCircle,
    sign: '-',
    positive: false,
  },
  [TransactionType.Refund]: {
    icon: RotateCcw,
    sign: '+',
    positive: true,
  },
  [TransactionType.Adjustment]: {
    icon: Settings,
    sign: '-',
    positive: false,
  },
  [TransactionType.Transfer]: {
    icon: ArrowLeftRight,
    sign: '-',
    positive: false,
  },
  WITHDRAW: {
    icon: LogOut,
    sign: '-',
    positive: false,
  },
} as Partial<Record<TransactionType, TransactionTypeMeta>> & {
  WITHDRAW?: TransactionTypeMeta;
};
export function getTransactionTypeIcon(type: TransactionType): LucideIcon {
  return TRANSACTION_TYPE_META[type]?.icon || Settings;
}

export function isPositiveTransaction(type: TransactionType): boolean {
  return TRANSACTION_TYPE_META[type]?.positive ?? false;
}

export function getTransactionTypeSign(type: TransactionType): '+' | '-' {
  return TRANSACTION_TYPE_META[type]?.sign || '-';
}

export function formatTransactionAmount(
  amount: Amount,
  type: TransactionType,
  format: (amount: Amount) => string,
  direction?: TransactionDirection
): string {
  const formatted = format(amount);

  if (!formatted) return '';

  // For Adjustment, use provided direction to determine sign
  if (type === TransactionType.Adjustment && direction !== undefined) {
    const sign = direction === TransactionDirection.Credit ? '+' : '-';

    return `${sign}${formatted}`;
  }

  const sign = getTransactionTypeSign(type);

  return `${sign}${formatted}`;
}
