import type { IntlShape } from 'react-intl';
import { AccountType } from '@graphql/generated/graphql';
import type { MessageKey } from '@/src/generated/messages';
import { mapEnumStrict } from './mapEnumStrict';

export const ACCOUNT_TYPE_LABEL_IDS: Record<AccountType.Gaming | AccountType.Bonus, MessageKey> = {
  [AccountType.Gaming]: 'formatters.accountType.gaming',
  [AccountType.Bonus]: 'formatters.accountType.bonus',
} satisfies Record<AccountType.Gaming | AccountType.Bonus, MessageKey>;
export function getAccountTypeMessageKey(type: AccountType.Gaming | AccountType.Bonus): MessageKey {
  return mapEnumStrict(ACCOUNT_TYPE_LABEL_IDS, type);
}

export function formatAccountTypeLabel(
  intl: IntlShape,
  type: AccountType.Gaming | AccountType.Bonus
): string {
  const id = getAccountTypeMessageKey(type);

  return intl.formatMessage({ id });
}

export function getAccountTypeOptions(
  intl: IntlShape
): Array<{ value: AccountType.Gaming | AccountType.Bonus; label: string }> {
  return ([AccountType.Gaming, AccountType.Bonus] as const).map((type) => ({
    value: type,
    label: formatAccountTypeLabel(intl, type),
  }));
}

export type AccountTypeFilter = AccountType.Gaming | AccountType.Bonus;
