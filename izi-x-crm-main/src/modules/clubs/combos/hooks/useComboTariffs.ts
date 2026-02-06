import { useCallback } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import { useLazyQuery } from '@apollo/client/react';
import { useIntl } from 'react-intl';
import {
  GetTariffDocument,
  TariffFieldsFragmentDoc,
  ExpirationRuleType,
  type GetTariffQuery,
} from '@graphql/generated/graphql';
import { useFragment as getFragmentData } from '@graphql/generated/fragment-masking';
import { useSnackbar } from '@/src/components';
import type { ComboFormState } from './../types';

export function useComboTariffs(
  form: ComboFormState,
  setForm: Dispatch<SetStateAction<ComboFormState>>,
  _clubId: string | undefined
) {
  const snackbar = useSnackbar();
  const intl = useIntl();
  const [getTariff] = useLazyQuery<GetTariffQuery>(GetTariffDocument);
  const addTariff = useCallback(
    async (tariffId: string) => {
      const { data } = await getTariff({
        variables: { id: tariffId },
      });

      if (!data?.tariff) {
        snackbar.error(intl.formatMessage({ id: 'combos.modal.errors.tariffNotFound' }));

        return;
      }

      const tariff = getFragmentData(TariffFieldsFragmentDoc, data.tariff);
      const hasTotalPlayTime =
        tariff.expirationRules?.some(
          (rule) => rule.ruleType === ExpirationRuleType.TotalPlayTime
        ) ?? false;
      const firstUsagePolicy = tariff.usagePolicies?.[0];

      if (!firstUsagePolicy) {
        snackbar.error(intl.formatMessage({ id: 'combos.modal.errors.tariffNoUsagePolicy' }));

        return;
      }

      const firstZoneId = firstUsagePolicy.prices?.[0]?.zoneId || '';

      if (!firstZoneId) {
        snackbar.error(
          intl.formatMessage({ id: 'combos.modal.errors.tariffNoZones' }) ||
            'Tariff has no zones configured in usage policy'
        );

        return;
      }

      setForm((prev) => ({
        ...prev,
        tariffs: [
          ...prev.tariffs,
          {
            tariffId,
            quantity: 1,
            usagePolicyId: firstUsagePolicy.id,
            zoneId: firstZoneId,
            purchaseMultiplier: 1,
            hasTotalPlayTime,
          },
        ],
        errors: { ...prev.errors, items: undefined },
      }));
    },
    [setForm, getTariff, intl]
  );
  const removeTariff = useCallback(
    (index: number) => {
      setForm((prev) => ({
        ...prev,
        tariffs: prev.tariffs.filter((_, i) => i !== index),
      }));
    },
    [setForm]
  );
  const updateTariffQuantity = useCallback(
    (index: number, quantity: number) => {
      const clampedQuantity = Math.min(Math.max(quantity, 1), 9999);

      setForm((prev) => ({
        ...prev,
        tariffs: prev.tariffs.map((t, i) =>
          i === index ? { ...t, quantity: clampedQuantity } : t
        ),
      }));
    },
    [setForm]
  );
  const updateTariffZone = useCallback(
    (index: number, zoneId: string) => {
      setForm((prev) => ({
        ...prev,
        tariffs: prev.tariffs.map((t, i) => (i === index ? { ...t, zoneId } : t)),
      }));
    },
    [setForm]
  );
  const updateTariff = useCallback(
    async (
      index: number,
      tariff: {
        tariffId: string;
        quantity: number;
        usagePolicyId?: string;
        zoneId?: string;
        purchaseMultiplier?: number;
      }
    ) => {
      const currentTariff = form.tariffs[index];
      const isTariffChanged = tariff.tariffId && tariff.tariffId !== currentTariff?.tariffId;

      if (isTariffChanged) {
        const { data } = await getTariff({
          variables: { id: tariff.tariffId },
        });

        if (!data?.tariff) {
          snackbar.error(intl.formatMessage({ id: 'combos.modal.errors.tariffNotFound' }));

          return;
        }

        const tariffData = getFragmentData(TariffFieldsFragmentDoc, data.tariff);
        const hasTotalPlayTime =
          tariffData.expirationRules?.some(
            (rule) => rule.ruleType === ExpirationRuleType.TotalPlayTime
          ) ?? false;
        const firstUsagePolicy = tariffData.usagePolicies?.[0];

        if (!firstUsagePolicy) {
          snackbar.error(intl.formatMessage({ id: 'combos.modal.errors.tariffNoUsagePolicy' }));

          return;
        }

        const firstZoneId = firstUsagePolicy.prices?.[0]?.zoneId || '';

        setForm((prev) => ({
          ...prev,
          tariffs: prev.tariffs.map((t, i) =>
            i === index
              ? {
                  ...t,
                  tariffId: tariff.tariffId,
                  quantity: tariff.quantity,
                  usagePolicyId: firstUsagePolicy.id,
                  zoneId: tariff.zoneId || firstZoneId || t.zoneId,
                  purchaseMultiplier: 1,
                  hasTotalPlayTime,
                }
              : t
          ),
        }));
      } else {
        setForm((prev) => ({
          ...prev,
          tariffs: prev.tariffs.map((t, i) =>
            i === index
              ? {
                  ...t,
                  tariffId: tariff.tariffId,
                  quantity: tariff.quantity,
                  usagePolicyId: tariff.usagePolicyId ?? t.usagePolicyId,
                  zoneId: tariff.zoneId ?? t.zoneId,
                  purchaseMultiplier: 1,
                }
              : t
          ),
        }));
      }
    },
    [form.tariffs, setForm, getTariff, intl]
  );

  return {
    handlers: {
      addTariff,
      removeTariff,
      updateTariff,
      updateTariffZone,
      updateTariffQuantity,
    },
  };
}
