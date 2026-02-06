import { TransactionType } from '@graphql/generated/graphql';

/**
 * Поля, которые могут быть использованы для фильтрации/настройки транзакций
 */
export type TransactionFieldKey = 'accountType' | 'subject' | 'direction';
/**
 * Определяет, какие поля доступны для каждого типа транзакции
 * Используется для:
 * - Фильтрации транзакций (transactionFilters.ts)
 * - Настройки тегов транзакций (transactionTagFields.ts)
 */
export const TRANSACTION_FIELDS_BY_TYPE: Record<TransactionType, TransactionFieldKey[]> = {
  [TransactionType.Adjustment]: ['accountType', 'direction'],
  [TransactionType.Charge]: ['accountType', 'subject'],
  [TransactionType.Refund]: ['accountType', 'subject'],
  [TransactionType.TopUp]: ['accountType'],
  [TransactionType.Transfer]: [],
  [TransactionType.Withdraw]: [],
};
/**
 * Возвращает список полей для одного типа транзакции
 * Используется для фильтров (когда выбран один тип)
 * Если тип не выбран, возвращает все поля (для фильтров)
 */
export function getFieldsForType(type: TransactionType | null): TransactionFieldKey[] {
  if (!type) {
    return ['accountType', 'subject', 'direction'];
  }

  return TRANSACTION_FIELDS_BY_TYPE[type] ?? [];
}

/**
 * Возвращает список полей для одного типа транзакции (для тегов)
 * Если тип не выбран, возвращает пустой массив (не показываем дополнительные поля)
 */
export function getFieldsForTypeInTag(type: TransactionType | null): TransactionFieldKey[] {
  if (!type) {
    return [];
  }

  return TRANSACTION_FIELDS_BY_TYPE[type] ?? [];
}
