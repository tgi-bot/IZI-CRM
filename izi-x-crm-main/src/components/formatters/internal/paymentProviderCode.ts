import type { IntlShape } from 'react-intl';
import { PaymentProviderCode } from '@graphql/generated/graphql';
import type { MessageKey } from '@/src/generated/messages';
import { mapEnumStrict } from './mapEnumStrict';

export const PAYMENT_PROVIDER_CODE_LABEL_IDS: Record<PaymentProviderCode, MessageKey> = {
  [PaymentProviderCode.Cloudpayments]: 'formatters.paymentProviderCode.cloudpayments',
  [PaymentProviderCode.Stripe]: 'formatters.paymentProviderCode.stripe',
} satisfies Record<PaymentProviderCode, MessageKey>;
export function getPaymentProviderCodeMessageKey(code: PaymentProviderCode): MessageKey {
  return mapEnumStrict(PAYMENT_PROVIDER_CODE_LABEL_IDS, code);
}

export function formatPaymentProviderCodeLabel(intl: IntlShape, code: PaymentProviderCode): string {
  const id = getPaymentProviderCodeMessageKey(code);

  return intl.formatMessage({ id });
}
