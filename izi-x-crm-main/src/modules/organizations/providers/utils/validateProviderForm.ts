import type { useIntl } from 'react-intl';
import { PaymentProviderCode } from '@graphql/generated/graphql';
import type { PaymentProviderFormState, CashboxProviderFormState } from '../hooks/useProviderModal';

export type PaymentProviderFormValidationErrors = {
  name?: string;
  providerCode?: string;
  cloudpaymentsPublicId?: string;
  cloudpaymentsApiSecret?: string;
  stripePublishableKey?: string;
  stripeSecretKey?: string;
  stripeWebhookSecret?: string;
  stripeApplePayMerchantId?: string;
};
export type CashboxProviderFormValidationErrors = {
  adapter?: string;
  countryCode?: string;
  cashierValue?: string;
};
export type ProviderFormValidationResult<T extends 'payment' | 'cashbox'> = T extends 'payment'
  ? { ok: true } | { ok: false; errors: PaymentProviderFormValidationErrors }
  : { ok: true } | { ok: false; errors: CashboxProviderFormValidationErrors };
export function validatePaymentProviderForm(
  state: PaymentProviderFormState,
  intl: ReturnType<typeof useIntl>
): ProviderFormValidationResult<'payment'> {
  const errors: PaymentProviderFormValidationErrors = {};

  if (!state.name.trim()) {
    errors.name = intl.formatMessage({ id: 'providers.payment.errors.nameRequired' });
  }

  if (!state.providerCode) {
    errors.providerCode = intl.formatMessage({
      id: 'providers.payment.errors.providerCodeRequired',
    });
  }

  if (state.providerCode === PaymentProviderCode.Cloudpayments) {
    if (!state.cloudpaymentsPublicId?.trim()) {
      errors.cloudpaymentsPublicId = intl.formatMessage({
        id: 'providers.payment.errors.cloudpaymentsPublicIdRequired',
      });
    }

    if (!state.cloudpaymentsApiSecret?.trim()) {
      errors.cloudpaymentsApiSecret = intl.formatMessage({
        id: 'providers.payment.errors.cloudpaymentsApiSecretRequired',
      });
    }
  }

  if (state.providerCode === PaymentProviderCode.Stripe) {
    if (!state.stripePublishableKey?.trim()) {
      errors.stripePublishableKey = intl.formatMessage({
        id: 'providers.payment.errors.stripePublishableKeyRequired',
      });
    }

    if (!state.stripeSecretKey?.trim()) {
      errors.stripeSecretKey = intl.formatMessage({
        id: 'providers.payment.errors.stripeSecretKeyRequired',
      });
    }

    if (!state.stripeWebhookSecret?.trim()) {
      errors.stripeWebhookSecret = intl.formatMessage({
        id: 'providers.payment.errors.stripeWebhookSecretRequired',
      });
    }

    if (state.stripeApplePayEnabled) {
      if (!state.stripeApplePayMerchantId?.trim()) {
        errors.stripeApplePayMerchantId = intl.formatMessage({
          id: 'providers.payment.errors.stripeApplePayMerchantIdRequired',
        });
      }
    }
  }

  return Object.keys(errors).length > 0
    ? ({ ok: false, errors } as ProviderFormValidationResult<'payment'>)
    : ({ ok: true } as ProviderFormValidationResult<'payment'>);
}

export function validateCashboxProviderForm(
  state: CashboxProviderFormState,
  intl: ReturnType<typeof useIntl>
): ProviderFormValidationResult<'cashbox'> {
  const errors: CashboxProviderFormValidationErrors = {};

  if (!state.adapter) {
    errors.adapter = intl.formatMessage({ id: 'providers.cashbox.errors.adapterRequired' });
  }

  if (!state.countryCode) {
    errors.countryCode = intl.formatMessage({ id: 'providers.cashbox.errors.countryCodeRequired' });
  }

  if (!state.cashierValue?.trim()) {
    errors.cashierValue = intl.formatMessage({
      id: 'providers.cashbox.errors.cashierValueRequired',
    });
  }

  return Object.keys(errors).length > 0
    ? ({ ok: false, errors } as ProviderFormValidationResult<'cashbox'>)
    : ({ ok: true } as ProviderFormValidationResult<'cashbox'>);
}
