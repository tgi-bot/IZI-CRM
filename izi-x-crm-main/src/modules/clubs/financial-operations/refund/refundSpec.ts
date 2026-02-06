/**
 * Спецификация возвратов (Возврат).
 *
 * Отмена транзакции — внутренний реверс на баланс, без кассы.
 * Возврат — возврат денег клиенту по каналу оплаты (нал/карта/приложение).
 */

export type RefundPaymentChannel = 'cash' | 'card' | 'app';

export type RefundableOperationType = 'topUp' | 'bar' | 'combo' | 'tariff';

export interface RefundChannelRule {
  requiresShift: boolean;
  requiresCashbox: boolean;
  descriptionKey: string;
}

export const REFUND_CHANNEL_RULES: Record<RefundPaymentChannel, RefundChannelRule> = {
  cash: {
    requiresShift: true,
    requiresCashbox: true,
    descriptionKey: 'refund.spec.channel.cash',
  },
  card: {
    requiresShift: false,
    requiresCashbox: true,
    descriptionKey: 'refund.spec.channel.card',
  },
  app: {
    requiresShift: false,
    requiresCashbox: false,
    descriptionKey: 'refund.spec.channel.app',
  },
};
