import { TransactionType, ChargeSubject } from '@graphql/generated/graphql';
import type { RefundableOperationType } from './refundSpec';

/**
 * Определяет тип операции для возврата по транзакции.
 * Возвраты: пополнение, оплата бара, комбо, тарифы.
 */
export function getRefundableOperationType(
  tx: { type: string; subject?: ChargeSubject | null }
): RefundableOperationType | null {
  if (tx.type === TransactionType.TopUp) return 'topUp';
  if (tx.type !== TransactionType.Charge) return null;
  if (tx.subject === ChargeSubject.Bar) return 'bar';
  if (tx.subject === ChargeSubject.Combo) return 'combo';
  if (tx.subject === ChargeSubject.Game) return 'tariff';
  return null;
}
