import type { IntlShape } from 'react-intl';
import { ChargeSubject, AccountType } from '@graphql/generated/graphql';
import type { MessageKey } from '@/src/generated/messages';
import { mapEnumStrict } from './mapEnumStrict';

export const TRANSACTION_SUBJECT_LABEL_IDS: Record<ChargeSubject, MessageKey> = {
  [ChargeSubject.Game]: 'formatters.transactionSubject.game',
  [ChargeSubject.Bar]: 'formatters.transactionSubject.bar',
  [ChargeSubject.Combo]: 'formatters.transactionSubject.combo',
} satisfies Record<ChargeSubject, MessageKey>;
export function getTransactionSubjectMessageKey(subject: ChargeSubject): MessageKey {
  return mapEnumStrict(TRANSACTION_SUBJECT_LABEL_IDS, subject);
}

export function formatTransactionSubjectLabel(intl: IntlShape, subject: ChargeSubject): string {
  const id = getTransactionSubjectMessageKey(subject);

  return intl.formatMessage({ id });
}

export function getTransactionSubjectOptions(
  intl: IntlShape
): Array<{ value: ChargeSubject; label: string }> {
  return Object.values(ChargeSubject).map((subject) => ({
    value: subject,
    label: formatTransactionSubjectLabel(intl, subject),
  }));
}

export function getAccountTypeFromSubject(
  subject: ChargeSubject | null | undefined
): AccountType.Gaming | AccountType.Bonus | undefined {
  if (!subject) return undefined;

  if (
    subject === ChargeSubject.Game ||
    subject === ChargeSubject.Bar ||
    subject === ChargeSubject.Combo
  ) {
    return AccountType.Gaming;
  }

  return undefined;
}
