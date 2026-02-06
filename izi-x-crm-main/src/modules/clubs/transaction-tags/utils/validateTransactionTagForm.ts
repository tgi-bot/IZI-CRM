import type { useIntl } from 'react-intl';
import type { TransactionTagFormState } from '../hooks/useTransactionTagModal';

export type TransactionTagFormValidationResult =
  | { ok: true }
  | { ok: false; errors: TransactionTagFormValidationErrors };
export interface TransactionTagFormValidationErrors {
  title?: string;
  applicableTypes?: string;
}
export function validateTransactionTagForm(
  state: TransactionTagFormState,
  intl: ReturnType<typeof useIntl>
): TransactionTagFormValidationResult {
  const errors: TransactionTagFormValidationErrors = {};

  if (!state.title.trim()) {
    errors.title = intl.formatMessage({ id: 'transactionTags.errors.titleRequired' });
  }

  if (!state.applicableTypes) {
    errors.applicableTypes = intl.formatMessage({
      id: 'transactionTags.errors.applicableTypesRequired',
    });
  }

  return Object.keys(errors).length > 0 ? { ok: false, errors } : { ok: true };
}
