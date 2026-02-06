import type { IntlShape } from 'react-intl';
import { PaymentMethod } from '@graphql/generated/graphql';
import type { MessageKey } from '@/src/generated/messages';
import { mapEnumStrict } from './mapEnumStrict';

export const PAYMENT_METHOD_LABEL_IDS: Record<PaymentMethod, MessageKey> = {
  [PaymentMethod.Card]: 'formatters.paymentMethod.card',
  [PaymentMethod.ApplePay]: 'formatters.paymentMethod.applePay',
} satisfies Record<PaymentMethod, MessageKey>;
export function getPaymentMethodMessageKey(method: PaymentMethod): MessageKey {
  return mapEnumStrict(PAYMENT_METHOD_LABEL_IDS, method);
}

export function formatPaymentMethodLabel(intl: IntlShape, method: PaymentMethod): string {
  const id = getPaymentMethodMessageKey(method);

  return intl.formatMessage({ id });
}
