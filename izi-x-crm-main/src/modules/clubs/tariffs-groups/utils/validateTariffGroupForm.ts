import type { useIntl } from 'react-intl';
import type { TariffGroupFormState } from '../hooks/useTariffGroupModal';

export type TariffGroupFormValidationResult =
  | { ok: true }
  | { ok: false; errors: TariffGroupFormValidationErrors };
export interface TariffGroupFormValidationErrors {
  name?: string;
}
export function validateTariffGroupForm(
  state: TariffGroupFormState,
  intl: ReturnType<typeof useIntl>
): TariffGroupFormValidationResult {
  const errors: TariffGroupFormValidationErrors = {};

  if (!state.name.trim()) {
    errors.name = intl.formatMessage({ id: 'tariffGroups.errors.groupNameRequired' });
  }

  return Object.keys(errors).length > 0 ? { ok: false, errors } : { ok: true };
}
