import { useState } from 'react';
import { useMutation } from '@apollo/client/react';
import { useIntl } from 'react-intl';
import {
  SetClubPaymentMethodConfigsDocument,
  SetClubCashboxProviderConfigDocument,
  GetClubCashboxProviderConfigDocument,
  GetClubPaymentMethodConfigsDocument,
  type SetClubPaymentMethodConfigsMutation,
  type SetClubPaymentMethodConfigsMutationVariables,
  type SetClubCashboxProviderConfigMutation,
  type SetClubCashboxProviderConfigMutationVariables,
  type GetClubPaymentMethodConfigsQueryVariables,
  PaymentMethod,
} from '@graphql/generated/graphql';
import { useSnackbar } from '@/src/components';
import { useCurrentOrganization } from '@/src/pages/crm/hooks';
import { useProviderList } from '@/src/modules/organizations/providers/hooks/useProviderList';

export type ClubPaymentMethodConfigFormState = {
  cardProviderId: string | null;
  applePayProviderId: string | null;
  cashboxProviderId: string | null;
  errors: Record<string, string>;
};

const INITIAL_FORM_STATE: ClubPaymentMethodConfigFormState = {
  cardProviderId: null,
  applePayProviderId: null,
  cashboxProviderId: null,
  errors: {},
};

export function useClubPaymentMethodConfigModal() {
  const snackbar = useSnackbar();
  const { organizationId } = useCurrentOrganization();
  const intl = useIntl();
  const providersList = useProviderList({ organizationId: organizationId! });
  const paymentProvidersList = {
    providers: providersList.providers
      .filter(
        (
          p
        ): p is {
          type: 'payment';
          data: import('@graphql/generated/graphql').OrganizationPaymentProviderFieldsFragment;
        } => p.type === 'payment'
      )
      .map((p) => p.data),
    loading: providersList.loading,
  };
  const [clubId, setClubId] = useState<string | null>(null);
  const [form, setForm] = useState<ClubPaymentMethodConfigFormState>(INITIAL_FORM_STATE);
  const [setConfigs, { loading: loadingPaymentConfigs }] = useMutation<
    SetClubPaymentMethodConfigsMutation,
    SetClubPaymentMethodConfigsMutationVariables
  >(SetClubPaymentMethodConfigsDocument, {
    refetchQueries: () => {
      if (!organizationId) {
        return [];
      }

      return [
        {
          query: GetClubPaymentMethodConfigsDocument,
          variables: {
            limit: 100,
            offset: 0,
            filters: {
              organizationId,
            } as unknown as GetClubPaymentMethodConfigsQueryVariables['filters'],
          },
        },
      ];
    },
    awaitRefetchQueries: true,
  });
  const [setCashboxConfig, { loading: loadingCashboxConfig }] = useMutation<
    SetClubCashboxProviderConfigMutation,
    SetClubCashboxProviderConfigMutationVariables
  >(SetClubCashboxProviderConfigDocument, {
    refetchQueries: () => {
      if (!clubId) {
        return ['GetClubCashboxProviderConfigs'];
      }

      return [
        'GetClubCashboxProviderConfigs',
        {
          query: GetClubCashboxProviderConfigDocument,
          variables: { clubId },
        },
      ];
    },
    awaitRefetchQueries: true,
  });
  const loading = loadingPaymentConfigs || loadingCashboxConfig;
  const isOpen = clubId !== null;
  const open = (
    nextClubId: string,
    existingConfigs?: {
      paymentConfigs?: { method: PaymentMethod; providerId: string | null }[];
      cashboxProviderId?: string | null;
    }
  ) => {
    setClubId(nextClubId);
    setForm({
      cardProviderId:
        existingConfigs?.paymentConfigs?.find((c) => c.method === PaymentMethod.Card)?.providerId ??
        null,
      applePayProviderId:
        existingConfigs?.paymentConfigs?.find((c) => c.method === PaymentMethod.ApplePay)
          ?.providerId ?? null,
      cashboxProviderId: existingConfigs?.cashboxProviderId ?? null,
      errors: {},
    });
  };

  const close = () => {
    setClubId(null);
  };

  const setField =
    <K extends keyof ClubPaymentMethodConfigFormState>(key: K) =>
    (value: ClubPaymentMethodConfigFormState[K]) =>
      setForm((prev) => ({
        ...prev,
        [key]: value,
        errors:
          key !== 'errors' && key in prev.errors
            ? { ...prev.errors, [key]: undefined }
            : prev.errors,
      }));
  const save = async () => {
    if (!clubId) return;
    const patches = [
      {
        method: PaymentMethod.Card,
        organizationPaymentProviderId: form.cardProviderId,
      },
      {
        method: PaymentMethod.ApplePay,
        organizationPaymentProviderId: form.applePayProviderId,
      },
    ];

    await setConfigs({
      variables: {
        input: {
          clubId,
          patches,
        },
      },
    });
    await setCashboxConfig({
      variables: {
        input: {
          clubId,
          organizationCashboxProviderId: form.cashboxProviderId,
        },
      },
    });
    snackbar.success(intl.formatMessage({ id: 'paymentsConfigs.modal.saveSuccess' }));
    close();
  };

  const { errors, ...values } = form;

  return {
    values,
    errors,
    handlers: {
      setField,
      open,
      close,
      save,
    },
    meta: {
      open: isOpen,
      loading,
      clubId,
      paymentProviders: paymentProvidersList.providers,
    },
  };
}
