import type { useIntl } from 'react-intl';
import { ComboFormState } from '../types';

export type ComboFormValidationResult =
  | { ok: true }
  | { ok: false; errors: ComboFormValidationErrors };
export interface ComboFormValidationErrors {
  name?: string;
  items?: string;
}
export function validateComboForm(
  state: ComboFormState,
  intl: ReturnType<typeof useIntl>
): ComboFormValidationResult {
  const errors: ComboFormValidationErrors = {};

  if (!state.name.trim()) {
    errors.name = intl.formatMessage({ id: 'combos.modal.errors.nameRequired' });
  }

  if (state.tariffs.length === 0 && state.products.length === 0) {
    errors.items = intl.formatMessage({ id: 'combos.modal.errors.noItems' });
  }

  return Object.keys(errors).length > 0 ? { ok: false, errors } : { ok: true };
}
