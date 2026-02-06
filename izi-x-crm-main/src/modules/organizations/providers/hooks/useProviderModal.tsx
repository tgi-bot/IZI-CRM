import { useCallback, useMemo, useState } from 'react';
import { useMutation, useQuery } from '@apollo/client/react';
import { useIntl } from 'react-intl';
import {
  CreatePaymentProviderDocument,
  UpdatePaymentProviderDocument,
  GetPaymentProvidersDocument,
  CreateOrganizationCashboxProviderDocument,
  UpdateOrganizationCashboxProviderDocument,
  GetCashboxProvidersDocument,
  CountriesDocument,
  type CreatePaymentProviderMutation,
  type CreatePaymentProviderMutationVariables,
  type UpdatePaymentProviderMutation,
  type UpdatePaymentProviderMutationVariables,
  type CreateOrganizationCashboxProviderMutation,
  type CreateOrganizationCashboxProviderMutationVariables,
  type UpdateOrganizationCashboxProviderMutation,
  type UpdateOrganizationCashboxProviderMutationVariables,
  type OrganizationPaymentProviderFieldsFragment,
  type OrganizationCashboxProviderFieldsFragment,
  type ProviderCredentialsInput,
  PaymentProviderCode,
  PaymentMethod,
  CashboxAdapter,
  CashierType,
  type GetPaymentProvidersQuery,
  type GetCashboxProvidersQuery,
} from '@graphql/generated/graphql';
import { useSnackbar } from '@/src/components';
import { useCurrentOrganization } from '@/src/pages/crm/hooks';
import {
  validatePaymentProviderForm,
  validateCashboxProviderForm,
  type PaymentProviderFormValidationErrors,
  type CashboxProviderFormValidationErrors,
} from '../utils/validateProviderForm';
import type { Provider } from '../types';

const CASHBOX_ADAPTER_DEFAULT_COUNTRY: Record<CashboxAdapter, string> = {
  [CashboxAdapter.Kkm]: 'RU',
  [CashboxAdapter.Printer]: 'AE',
};

type Mode = 'create' | 'edit';
export type PaymentProviderFormState = {
  name: string;
  providerCode: PaymentProviderCode | null;
  cloudpaymentsPublicId: string;
  cloudpaymentsApiSecret: string;
  stripePublishableKey: string;
  stripeSecretKey: string;
  stripeWebhookSecret: string;
  stripeApplePayEnabled: boolean;
  stripeApplePayMerchantId: string;
  errors: PaymentProviderFormValidationErrors;
};
export type CashboxProviderFormState = {
  adapter: CashboxAdapter | null;
  countryCode: string | null;
  cashierValue: string;
  errors: CashboxProviderFormValidationErrors;
};

const INITIAL_PAYMENT_FORM_STATE: PaymentProviderFormState = {
  name: '',
  providerCode: null,
  cloudpaymentsPublicId: '',
  cloudpaymentsApiSecret: '',
  stripePublishableKey: '',
  stripeSecretKey: '',
  stripeWebhookSecret: '',
  stripeApplePayEnabled: false,
  stripeApplePayMerchantId: '',
  errors: {},
};
const INITIAL_CASHBOX_FORM_STATE: CashboxProviderFormState = {
  adapter: null,
  countryCode: null,
  cashierValue: '',
  errors: {},
};

export function useProviderModal() {
  const snackbar = useSnackbar();
  const { organizationId } = useCurrentOrganization();
  const intl = useIntl();
  const [provider, setProvider] = useState<Provider | null | undefined>(undefined);
  const [providerType, setProviderType] = useState<'payment' | 'cashbox' | null>(null);
  const [paymentForm, setPaymentForm] = useState<PaymentProviderFormState>(
    INITIAL_PAYMENT_FORM_STATE
  );
  const [cashboxForm, setCashboxForm] = useState<CashboxProviderFormState>(
    INITIAL_CASHBOX_FORM_STATE
  );
  const { data: availablePaymentProvidersData } = useQuery<GetPaymentProvidersQuery>(
    GetPaymentProvidersDocument
  );
  const { data: availableCashboxProvidersData } = useQuery<GetCashboxProvidersQuery>(
    GetCashboxProvidersDocument
  );
  const availablePaymentProviders = availablePaymentProvidersData?.paymentProviders?.items ?? [];
  const availableCashboxProviders = availableCashboxProvidersData?.cashboxProviders?.items ?? [];
  const [createPaymentProvider, createPaymentState] = useMutation<
    CreatePaymentProviderMutation,
    CreatePaymentProviderMutationVariables
  >(CreatePaymentProviderDocument, {
    refetchQueries: ['GetOrganizationPaymentProviders'],
    awaitRefetchQueries: true,
  });
  const [updatePaymentProvider, updatePaymentState] = useMutation<
    UpdatePaymentProviderMutation,
    UpdatePaymentProviderMutationVariables
  >(UpdatePaymentProviderDocument, {
    refetchQueries: ['GetOrganizationPaymentProviders'],
    awaitRefetchQueries: true,
  });
  const [createCashboxProvider, createCashboxState] = useMutation<
    CreateOrganizationCashboxProviderMutation,
    CreateOrganizationCashboxProviderMutationVariables
  >(CreateOrganizationCashboxProviderDocument, {
    refetchQueries: ['GetOrganizationCashboxProviders'],
    awaitRefetchQueries: true,
  });
  const [updateCashboxProvider, updateCashboxState] = useMutation<
    UpdateOrganizationCashboxProviderMutation,
    UpdateOrganizationCashboxProviderMutationVariables
  >(UpdateOrganizationCashboxProviderDocument, {
    refetchQueries: ['GetOrganizationCashboxProviders'],
    awaitRefetchQueries: true,
  });
  const isOpen = provider !== undefined || providerType !== null;
  const getMode = (): Mode => {
    if (provider === undefined || provider === null) return 'create';

    return 'edit';
  };

  const mode = getMode();
  const open = (nextProvider: Provider | null) => {
    setProvider(nextProvider);
    if (nextProvider) {
      setProviderType(nextProvider.type);
      if (nextProvider.type === 'payment') {
        const enabledMethods = nextProvider.data.enabledMethods ?? [];
        const isApplePayEnabled = enabledMethods.includes(PaymentMethod.ApplePay);

        setPaymentForm({
          name: nextProvider.data.name ?? '',
          providerCode: nextProvider.data.providerCode,
          cloudpaymentsPublicId: '',
          cloudpaymentsApiSecret: '',
          stripePublishableKey: '',
          stripeSecretKey: '',
          stripeWebhookSecret: '',
          stripeApplePayEnabled: isApplePayEnabled,
          stripeApplePayMerchantId: '',
          errors: {},
        });
      } else {
        setCashboxForm({
          adapter: nextProvider.data.adapter,
          countryCode: nextProvider.data.countryCode,
          cashierValue: nextProvider.data.cashier?.value ?? '',
          errors: {},
        });
      }
    } else {
      setProviderType(null);
      setPaymentForm(INITIAL_PAYMENT_FORM_STATE);
      setCashboxForm(INITIAL_CASHBOX_FORM_STATE);
    }
  };

  const close = () => {
    setProvider(undefined);
    setProviderType(null);
    setPaymentForm(INITIAL_PAYMENT_FORM_STATE);
    setCashboxForm(INITIAL_CASHBOX_FORM_STATE);
  };

  const setProviderTypeField = (type: 'payment' | 'cashbox' | null) => {
    setProviderType(type);
    if (type === 'payment') {
      setCashboxForm(INITIAL_CASHBOX_FORM_STATE);
    } else if (type === 'cashbox') {
      setPaymentForm(INITIAL_PAYMENT_FORM_STATE);
    }
  };

  const setPaymentField =
    <K extends keyof PaymentProviderFormState>(key: K) =>
    (value: PaymentProviderFormState[K]) =>
      setPaymentForm((prev) => ({
        ...prev,
        [key]: value,
        errors:
          key !== 'errors' && key in prev.errors
            ? { ...prev.errors, [key]: undefined }
            : prev.errors,
      }));
  const setCashboxField =
    <K extends keyof CashboxProviderFormState>(key: K) =>
    (value: CashboxProviderFormState[K]) =>
      setCashboxForm((prev) => {
        const updated = {
          ...prev,
          [key]: value,
          errors:
            key !== 'errors' && key in prev.errors
              ? { ...prev.errors, [key]: undefined }
              : prev.errors,
        };

        if (
          key === 'adapter' &&
          value &&
          typeof value === 'string' &&
          value in CASHBOX_ADAPTER_DEFAULT_COUNTRY
        ) {
          updated.countryCode = CASHBOX_ADAPTER_DEFAULT_COUNTRY[value as CashboxAdapter];
          if ('countryCode' in updated.errors) {
            updated.errors = { ...updated.errors, countryCode: undefined };
          }
        }

        return updated;
      });
  const validatePayment = useCallback(() => {
    const result = validatePaymentProviderForm(paymentForm, intl);

    if (result.ok === false) {
      setPaymentForm((prev) => ({ ...prev, errors: result.errors }));
    }

    return result;
  }, [paymentForm, intl]);
  const validateCashbox = useCallback(() => {
    const result = validateCashboxProviderForm(cashboxForm, intl);

    if (result.ok === false) {
      setCashboxForm((prev) => ({ ...prev, errors: result.errors }));
    }

    return result;
  }, [cashboxForm, intl]);
  const savePayment = async () => {
    if (!paymentForm.providerCode) return;
    const credentials: ProviderCredentialsInput =
      paymentForm.providerCode === PaymentProviderCode.Cloudpayments
        ? {
            CLOUDPAYMENTS: {
              publicId: paymentForm.cloudpaymentsPublicId.trim(),
              apiSecret: paymentForm.cloudpaymentsApiSecret.trim(),
            },
          }
        : {
            STRIPE: {
              publishableKey: paymentForm.stripePublishableKey.trim(),
              secretKey: paymentForm.stripeSecretKey.trim(),
              webhookSecret: paymentForm.stripeWebhookSecret.trim(),
              applePay: paymentForm.stripeApplePayEnabled
                ? {
                    merchantId: paymentForm.stripeApplePayMerchantId.trim(),
                  }
                : undefined,
            },
          };

    if (provider?.type === 'payment') {
      await updatePaymentProvider({
        variables: {
          input: {
            id: provider.data.id,
            name: paymentForm.name.trim(),
            credentials,
          },
        },
      });
      snackbar.success(
        intl.formatMessage(
          { id: 'providers.payment.update.success' },
          { name: paymentForm.name.trim() }
        )
      );
    } else {
      await createPaymentProvider({
        variables: {
          input: {
            organizationId: organizationId!,
            name: paymentForm.name.trim(),
            credentials,
          },
        },
      });
      snackbar.success(
        intl.formatMessage(
          { id: 'providers.payment.create.success' },
          { name: paymentForm.name.trim() }
        )
      );
    }

    close();
  };

  const saveCashbox = async () => {
    if (!cashboxForm.adapter || !cashboxForm.countryCode) return;
    const input = {
      adapter: cashboxForm.adapter,
      countryCode: cashboxForm.countryCode,
      cashier: {
        type: CashierType.Hardcode,
        value: cashboxForm.cashierValue.trim(),
      },
    };

    if (provider?.type === 'cashbox') {
      await updateCashboxProvider({
        variables: {
          input: {
            id: provider.data.id,
            ...input,
          },
        },
      });
      snackbar.success(intl.formatMessage({ id: 'providers.cashbox.update.success' }));
    } else {
      await createCashboxProvider({
        variables: {
          input: {
            organizationId: organizationId!,
            ...input,
          },
        },
      });
      snackbar.success(intl.formatMessage({ id: 'providers.cashbox.create.success' }));
    }

    close();
  };

  const paymentErrors = paymentForm.errors;
  const cashboxErrors = cashboxForm.errors;
  const { errors: _paymentErrors, ...paymentValues } = paymentForm;
  const { errors: _cashboxErrors, ...cashboxValues } = cashboxForm;
  const { data: countriesData } = useQuery(CountriesDocument, {
    fetchPolicy: 'cache-first',
  });
  const availableCountries = useMemo(() => {
    return countriesData?.countries?.items ?? [];
  }, [countriesData?.countries?.items]);

  return {
    provider,
    providerType,
    isOpen,
    mode,
    handlers: {
      open,
      close,
      setProviderType: setProviderTypeField,
    },
    paymentModal: {
      values: paymentValues,
      errors: paymentErrors,
      handlers: {
        setField: setPaymentField,
        open: (p: OrganizationPaymentProviderFieldsFragment | null) =>
          open(p ? { type: 'payment', data: p } : null),
        close,
        save: savePayment,
      },
      validate: validatePayment,
      meta: {
        open: providerType === 'payment' && isOpen,
        mode,
        loading: createPaymentState.loading || updatePaymentState.loading,
        availableProviders: availablePaymentProviders,
      },
    },
    cashboxModal: {
      values: cashboxValues,
      errors: cashboxErrors,
      handlers: {
        setField: setCashboxField,
        open: (p: OrganizationCashboxProviderFieldsFragment | null) =>
          open(p ? { type: 'cashbox', data: p } : null),
        close,
        save: saveCashbox,
      },
      validate: validateCashbox,
      meta: {
        open: providerType === 'cashbox' && isOpen,
        mode,
        loading: createCashboxState.loading || updateCashboxState.loading,
        availableProviders: availableCashboxProviders,
        availableCountries,
      },
    },
    loading:
      (providerType === 'payment'
        ? createPaymentState.loading || updatePaymentState.loading
        : createCashboxState.loading || updateCashboxState.loading) || false,
  };
}
