import type { useIntl } from 'react-intl';
import { ExpirationRuleType } from '@graphql/generated/graphql';
import type { TariffFormState } from '../hooks/useTariffModal';
import dayjs from 'dayjs';

export type TariffFormValidationResult =
  | { ok: true }
  | { ok: false; errors: TariffFormValidationErrors };
export interface TariffFormValidationErrors {
  name?: string;
  salesPolicies?: string;
  usagePolicies?: string;
  expirationRules?: string;
}
export function validateTariffForm(
  state: TariffFormState,
  intl: ReturnType<typeof useIntl>
): TariffFormValidationResult {
  const errors: TariffFormValidationErrors = {};

  if (!state.name.trim()) {
    errors.name = intl.formatMessage({ id: 'tariffs.errors.nameRequired' });
  }

  if (!state.salesPolicies || state.salesPolicies.length === 0) {
    errors.salesPolicies = intl.formatMessage({
      id: 'tariffs.errors.salesPoliciesRequired',
    });
  }

  if (!state.usagePolicies || state.usagePolicies.length === 0) {
    errors.usagePolicies = intl.formatMessage({
      id: 'tariffs.errors.usagePoliciesRequired',
    });
  } else {
    for (let i = 0; i < state.usagePolicies.length; i++) {
      const policy = state.usagePolicies[i];
      const pricesByZone = policy.pricesByZone || {};

      const hasValidPrice = Object.values(pricesByZone).some((price) => price > 0);

      if (!hasValidPrice) {
        errors.usagePolicies = intl.formatMessage({
          id: 'tariffs.errors.usagePolicyAtLeastOneZoneRequired',
        });
        break;
      }

      const hasInvalidPrice = Object.values(pricesByZone).some((price) => price < 0);

      if (hasInvalidPrice) {
        errors.usagePolicies = intl.formatMessage({
          id: 'tariffs.errors.usagePolicyInvalidPrice',
        });
        break;
      }
    }
  }

  if (state.expirationRules && state.expirationRules.length > 0) {
    for (let i = 0; i < state.expirationRules.length; i++) {
      const rule = state.expirationRules[i];

      // Skip validation if ruleType is not selected
      if (!rule.ruleType) {
        continue;
      }

      if (
        rule.ruleType === ExpirationRuleType.TotalPlayTime ||
        rule.ruleType === ExpirationRuleType.TimeFromPurchase ||
        rule.ruleType === ExpirationRuleType.TimeFromFirstUse ||
        rule.ruleType === ExpirationRuleType.Uses
      ) {
        if (!rule.value || rule.value <= 0) {
          errors.expirationRules = intl.formatMessage({
            id: 'tariffs.errors.expirationRuleValueRequired',
          });
          break;
        }
      }

      if (rule.ruleType === ExpirationRuleType.FixedDate) {
        if (!rule.fixedDate) {
          errors.expirationRules = intl.formatMessage({
            id: 'tariffs.errors.expirationRuleDateRequired',
          });
          break;
        }

        const selectedDate = dayjs(rule.fixedDate);
        const today = dayjs().startOf('day');

        if (selectedDate.isBefore(today) || selectedDate.isSame(today)) {
          errors.expirationRules = intl.formatMessage({
            id: 'tariffs.errors.expirationRuleDateNotInPast',
          });
          break;
        }
      }
    }
  }

  return Object.keys(errors).length > 0 ? { ok: false, errors } : { ok: true };
}
