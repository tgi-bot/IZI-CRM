import type { IntlShape } from 'react-intl';
import { TransactionDirection, TransactionType } from '@graphql/generated/graphql';
import type { MessageKey } from '@/src/generated/messages';
import { mapEnumStrict } from './mapEnumStrict';

export const TRANSACTION_DIRECTION_LABEL_IDS: Record<TransactionDirection, MessageKey> = {
  [TransactionDirection.Credit]: 'formatters.transactionDirection.credit',
  [TransactionDirection.Debit]: 'formatters.transactionDirection.debit',
} satisfies Record<TransactionDirection, MessageKey>;
export function getTransactionDirectionMessageKey(direction: TransactionDirection): MessageKey {
  return mapEnumStrict(TRANSACTION_DIRECTION_LABEL_IDS, direction);
}

export function formatTransactionDirectionLabel(
  intl: IntlShape,
  direction: TransactionDirection
): string {
  const id = getTransactionDirectionMessageKey(direction);

  return intl.formatMessage({ id });
}

export function getTransactionDirectionOptions(
  intl: IntlShape
): Array<{ value: TransactionDirection; label: string }> {
  return Object.values(TransactionDirection).map((direction) => ({
    value: direction,
    label: formatTransactionDirectionLabel(intl, direction),
  }));
}

/**
 * Maps transaction type to direction relative to player balance
 * According to tutorial 12:
 * - CREDIT = SYSTEM → player (credit to player balance)
 * - DEBIT = player → SYSTEM (debit from player balance)
 */
const TRANSACTION_TYPE_TO_DIRECTION: Partial<Record<TransactionType, TransactionDirection>> = {
  [TransactionType.TopUp]: TransactionDirection.Credit,
  [TransactionType.Refund]: TransactionDirection.Credit,
  [TransactionType.Charge]: TransactionDirection.Debit,
  [TransactionType.Adjustment]: TransactionDirection.Debit,
} satisfies Partial<Record<TransactionType, TransactionDirection>>;

/**
 * Validation mapping for all possible TransactionDirection values
 * Used for runtime validation via mapEnumStrict
 */
const TRANSACTION_DIRECTION_VALIDATION: Record<TransactionDirection, TransactionDirection> = {
  [TransactionDirection.Credit]: TransactionDirection.Credit,
  [TransactionDirection.Debit]: TransactionDirection.Debit,
} satisfies Record<TransactionDirection, TransactionDirection>;

/**
 * Determines transaction direction relative to player balance
 * According to tutorial 12:
 * - CREDIT = SYSTEM → player (credit to player balance)
 * - DEBIT = player → SYSTEM (debit from player balance)
 */
export function getTransactionDirectionFromType(
  type: TransactionType
): TransactionDirection | undefined {
  const direction = TRANSACTION_TYPE_TO_DIRECTION[type];

  if (direction === undefined) {
    return undefined;
  }

  return mapEnumStrict(TRANSACTION_DIRECTION_VALIDATION, direction);
}
