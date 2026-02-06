import type { IntlShape } from 'react-intl';
import { ExpirationRuleType } from '@graphql/generated/graphql';
import type { MessageKey } from '@/src/generated/messages';
import { mapEnumStrict } from './mapEnumStrict';

export const EXPIRATION_RULE_TYPE_LABEL_IDS = {
  [ExpirationRuleType.Uses]: 'formatters.expirationRuleType.uses',
  [ExpirationRuleType.TimeFromPurchase]: 'formatters.expirationRuleType.timeFromPurchase',
  [ExpirationRuleType.TimeFromFirstUse]: 'formatters.expirationRuleType.timeFromFirstUse',
  [ExpirationRuleType.TotalPlayTime]: 'formatters.expirationRuleType.totalPlayTime',
  [ExpirationRuleType.FixedDate]: 'formatters.expirationRuleType.fixedDate',
} satisfies Record<ExpirationRuleType, MessageKey>;
export function getExpirationRuleTypeMessageKey(ruleType: ExpirationRuleType): MessageKey {
  return mapEnumStrict(EXPIRATION_RULE_TYPE_LABEL_IDS, ruleType);
}

export function formatExpirationRuleTypeLabel(
  intl: IntlShape,
  ruleType: ExpirationRuleType
): string {
  const id = getExpirationRuleTypeMessageKey(ruleType);

  return intl.formatMessage({ id });
}

export function getExpirationRuleTypeOptions(intl: IntlShape): Array<{
  value: ExpirationRuleType;
  label: string;
}> {
  return [
    ExpirationRuleType.TimeFromPurchase,
    ExpirationRuleType.TimeFromFirstUse,
    ExpirationRuleType.TotalPlayTime,
    ExpirationRuleType.Uses,
    ExpirationRuleType.FixedDate,
  ].map((ruleType) => ({
    value: ruleType,
    label: formatExpirationRuleTypeLabel(intl, ruleType),
  }));
}
