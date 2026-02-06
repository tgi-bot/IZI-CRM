import { useCallback, useMemo, useState } from 'react';
import { useMutation } from '@apollo/client/react';
import { useIntl } from 'react-intl';
import {
  CreateTariffDocument,
  UpdateTariffDocument,
  EarlyEndTimeBehavior,
  RefundMode,
  ExpirationRuleType,
  type CreateTariffMutation,
  type CreateTariffMutationVariables,
  type TariffFieldsFragment,
  type UpdateTariffMutation,
  type UpdateTariffMutationVariables,
  type TariffExpirationRuleInput,
  type TariffSalesPolicyInput,
  type TariffUsagePolicyInput,
  type PurchaseChannel,
  type TimeUnit,
  type ZoneFieldsFragment,
} from '@graphql/generated/graphql';
import { useSnackbar } from '@/src/components';
import { useCurrentClub, useCurrencyConverters } from '@/src/pages/crm/hooks';
import { validateTariffForm, type TariffFormValidationErrors } from '../utils/validateTariffForm';

type Mode = 'create' | 'edit' | 'view';
export type TariffExpirationRuleForm = {
  ruleType: ExpirationRuleType | null;
  value: number | null;
  unit: TimeUnit | null;
  fixedDate: string | null;
};
export type TariffSalesPolicyForm = {
  scheduleId: string;
  purchaseChannels: PurchaseChannel[];
};
export type TariffUsagePolicyForm = {
  startScheduleId: string;
  extraFinishScheduleId: string | null;
  pricesByZone: Record<string, number>;
};
export type TariffFormState = {
  name: string;
  tariffGroupId: string | null;
  description: string | null;
  maxBonusPercent: number;
  earlyEndTimeBehavior: EarlyEndTimeBehavior;
  refundMode: RefundMode | null;
  expirationRules: TariffExpirationRuleForm[];
  salesPolicies: TariffSalesPolicyForm[];
  usagePolicies: TariffUsagePolicyForm[];
  errors: TariffFormValidationErrors;
};

const INITIAL_FORM_STATE: TariffFormState = {
  name: '',
  tariffGroupId: null,
  description: null,
  maxBonusPercent: 0,
  earlyEndTimeBehavior: EarlyEndTimeBehavior.Keep,
  refundMode: null,
  expirationRules: [],
  salesPolicies: [],
  usagePolicies: [],
  errors: {},
};

export function useTariffModal({
  currentPage: _currentPage,
  pageSize: _pageSize,
  filters: _filters,
  allZones,
}: {
  currentPage?: number;
  pageSize?: number;
  filters?: {
    clubId: string;
    isDeleted: boolean;
    search?: string;
    tariffGroupIds?: string[];
    channel?: PurchaseChannel[];
  };
  allZones?: ZoneFieldsFragment[];
} = {}) {
  const { clubId } = useCurrentClub();
  const intl = useIntl();
  const snackbar = useSnackbar();
  const { convertMinorToMajor: toMajorNumber } = useCurrencyConverters();
  const refetchQueries = ['GetTariffs'];
  const [tariff, setTariff] = useState<TariffFieldsFragment | null | undefined>(undefined);
  const [form, setForm] = useState<TariffFormState>(INITIAL_FORM_STATE);
  const [createTariff, createState] = useMutation<
    CreateTariffMutation,
    CreateTariffMutationVariables
  >(CreateTariffDocument, {
    refetchQueries,
    awaitRefetchQueries: true,
  });
  const [updateTariff, updateState] = useMutation<
    UpdateTariffMutation,
    UpdateTariffMutationVariables
  >(UpdateTariffDocument, {
    refetchQueries,
    awaitRefetchQueries: true,
  });
  const mode: Mode = tariff === undefined || tariff === null ? 'create' : 'edit';
  const readOnly = tariff !== undefined && tariff !== null ? tariff.deletedAt !== null : false;
  const isOpen = tariff !== undefined;
  const open = (nextTariff: TariffFieldsFragment | null) => {
    setTariff(nextTariff);
    setForm(
      nextTariff
        ? {
            name: nextTariff.name,
            tariffGroupId: nextTariff.tariffGroupId ?? null,
            description: nextTariff.description ?? null,
            maxBonusPercent: nextTariff.maxBonusPercent,
            earlyEndTimeBehavior: nextTariff.earlyEndTimeBehavior,
            refundMode: nextTariff.refundMode ?? null,
            expirationRules: nextTariff.expirationRules.map((rule) => ({
              ruleType: rule.ruleType,
              value: rule.value ?? null,
              unit: rule.unit ?? null,
              fixedDate: rule.fixedDate ?? null,
            })),
            salesPolicies: nextTariff.salesPolicies.map((policy) => ({
              scheduleId: policy.scheduleId,
              purchaseChannels: policy.purchaseChannels,
            })),
            usagePolicies: nextTariff.usagePolicies.map((policy) => {
              const pricesByZone: Record<string, number> = Object.fromEntries(
                policy.prices.map((p) => [p.zoneId, toMajorNumber(p.price)])
              );

              return {
                startScheduleId: policy.startScheduleId,
                extraFinishScheduleId: policy.extraFinishScheduleId ?? null,
                pricesByZone,
              };
            }),
            errors: {},
          }
        : INITIAL_FORM_STATE
    );
  };

  const close = () => {
    setTariff(undefined);
  };

  const setField =
    <K extends keyof TariffFormState>(key: K) =>
    (value: TariffFormState[K]) =>
      setForm((prev) => ({
        ...prev,
        [key]: value,
        errors: key in prev.errors ? { ...prev.errors, [key]: undefined } : prev.errors,
      }));
  const save = async () => {
    const expirationRulesInput: TariffExpirationRuleInput[] | undefined =
      form.expirationRules.length > 0
        ? form.expirationRules
            .filter((rule) => rule.ruleType !== null)
            .map((rule) => {
              if (rule.ruleType === ExpirationRuleType.FixedDate) {
                return {
                  ruleType: rule.ruleType,
                  fixedDate: rule.fixedDate ?? undefined,
                };
              }

              return {
                ruleType: rule.ruleType!,
                value: rule.value ?? undefined,
                unit: rule.unit ?? undefined,
              };
            })
        : undefined;
    const salesPoliciesInput: TariffSalesPolicyInput[] = form.salesPolicies.map((policy) => ({
      scheduleId: policy.scheduleId,
      purchaseChannels: policy.purchaseChannels,
    }));
    const usagePoliciesInput: TariffUsagePolicyInput[] = form.usagePolicies.map((policy) => ({
      startScheduleId: policy.startScheduleId,
      extraFinishScheduleId: policy.extraFinishScheduleId ?? undefined,
      prices: Object.entries(policy.pricesByZone)
        .filter(([, major]) => Number.isFinite(major) && major > 0)
        .map(([zoneId, major]) => ({
          zoneId,
          price: { major },
        })),
    }));

    if (tariff) {
      await updateTariff({
        variables: {
          id: tariff.id,
          input: {
            name: form.name.trim(),
            tariffGroupId: form.tariffGroupId ?? undefined,
            description: form.description?.trim() ?? undefined,
            maxBonusPercent: form.maxBonusPercent,
            earlyEndTimeBehavior: form.earlyEndTimeBehavior,
            refundMode: form.refundMode,
            expirationRules: expirationRulesInput,
            salesPolicies: salesPoliciesInput,
            usagePolicies: usagePoliciesInput,
          },
        },
      });
      snackbar.success(
        intl.formatMessage({ id: 'tariffs.tariff.update.success' }, { name: form.name.trim() })
      );
    } else {
      await createTariff({
        variables: {
          input: {
            clubId,
            name: form.name.trim(),
            tariffGroupId: form.tariffGroupId ?? undefined,
            description: form.description?.trim() ?? undefined,
            maxBonusPercent: form.maxBonusPercent,
            earlyEndTimeBehavior: form.earlyEndTimeBehavior,
            refundMode: form.refundMode,
            expirationRules: expirationRulesInput,
            salesPolicies: salesPoliciesInput,
            usagePolicies: usagePoliciesInput,
          },
        },
      });
      snackbar.success(
        intl.formatMessage({ id: 'tariffs.tariff.create.success' }, { name: form.name.trim() })
      );
    }

    close();
  };

  const validate = useCallback(() => {
    const result = validateTariffForm(form, intl);

    if (result.ok === false) {
      setForm((prev) => ({ ...prev, errors: result.errors }));
    }

    return result;
  }, [form, intl]);
  // Always use all zones from club for both create and edit modes
  const zones = useMemo(() => {
    return allZones ?? [];
  }, [allZones]);

  return {
    values: {
      name: form.name,
      tariffGroupId: form.tariffGroupId,
      description: form.description,
      maxBonusPercent: form.maxBonusPercent,
      earlyEndTimeBehavior: form.earlyEndTimeBehavior,
      refundMode: form.refundMode,
      expirationRules: form.expirationRules,
      salesPolicies: form.salesPolicies,
      usagePolicies: form.usagePolicies,
    },
    errors: form.errors,
    handlers: {
      setField,
      open,
      close,
      save,
    },
    validate,
    meta: {
      open: isOpen,
      mode,
      readOnly,
      loading: createState.loading || updateState.loading,
      editingTariff: tariff,
    },
    zones,
  };
}
