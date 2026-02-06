import { TopUpSource } from '@graphql/generated/graphql';

export type PaymentTypeKind = 'cash' | 'card' | 'app';

export interface TransactionWithPaymentSource {
  topUpSource?: TopUpSource | null;
  externalPayment?: { method?: unknown } | null;
}

/**
 * Resolves transaction to one of 3 payment type labels:
 * - cash: наличные в клубе (TopUpSource.Cash)
 * - card: карта через POS в клубе (TopUpSource.PosTerminal)
 * - app: приложение/онлайн (TopUpSource.Acquiring или externalPayment)
 */
export function getPaymentTypeKind(
  row: TransactionWithPaymentSource
): PaymentTypeKind | null {
  if (row.topUpSource === TopUpSource.Cash) return 'cash';
  if (row.topUpSource === TopUpSource.PosTerminal) return 'card';
  if (row.topUpSource === TopUpSource.Acquiring || row.externalPayment) return 'app';
  return null;
}
