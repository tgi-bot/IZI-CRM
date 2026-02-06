import { TransactionType, AccountType } from '@graphql/generated/graphql';
import type { TransactionFieldsFragment } from '@graphql/generated/graphql';

/**
 * Тип транзакции для отображения в UI:
 * Пополнение (принять оплату, пополнить бонусы), Корректировка, Списание,
 * Отмена (отмена транзакции), Возврат (возврат из кассы), Перевод, Вывод.
 */
export type TransactionDisplayType =
  | 'topUp'       // Пополнение
  | 'adjustment'  // Корректировка
  | 'charge'      // Списание
  | 'refundReversal' // Отмена (отмена транзакции)
  | 'refundCash'  // Возврат (для будущих сценариев)
  | 'transfer'    // Перевод
  | 'withdraw';   // Вывод

const DISPLAY_TYPE_I18N_PREFIX = 'transactions.displayType.';

export function getTransactionDisplayTypeLabelKey(displayType: TransactionDisplayType): string {
  return `${DISPLAY_TYPE_I18N_PREFIX}${displayType}`;
}

/**
 * Определяет тип транзакции для отображения по данным транзакции.
 */
export function getTransactionDisplayType(
  row: Pick<
    TransactionFieldsFragment,
    'type' | 'creditAccount' | 'debitAccount'
  >
): TransactionDisplayType {
  const { type, creditAccount, debitAccount } = row;

  switch (type) {
    case TransactionType.TopUp:
      return 'topUp';
    case TransactionType.Charge:
      return 'charge';
    case TransactionType.Refund:
      return 'refundReversal';
    case TransactionType.Transfer:
      return 'transfer';
    case TransactionType.Withdraw:
      return 'withdraw';
    case TransactionType.Adjustment: {
      const creditToPlayer = Boolean(creditAccount?.player);
      const debitFromPlayer = Boolean(debitAccount?.player);
      const creditBonus = creditAccount?.type === AccountType.Bonus;
      const debitBonus = debitAccount?.type === AccountType.Bonus;
      if (creditToPlayer && creditBonus) return 'topUp';   // пополнение бонусов
      if (debitFromPlayer && debitBonus) return 'charge'; // списание бонусов
      return 'adjustment';                                // корректировка (игровой баланс)
    }
    default:
      return 'adjustment';
  }
}
