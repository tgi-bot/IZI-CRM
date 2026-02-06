import type { useIntl } from 'react-intl';
import type { PlayerGroupFormState } from '../hooks/usePlayerGroupModal';

export type PlayerGroupFormValidationResult =
  | { ok: true }
  | { ok: false; errors: PlayerGroupFormValidationErrors };
export interface PlayerGroupFormValidationErrors {
  name?: string;
}
export function validatePlayerGroupForm(
  state: PlayerGroupFormState,
  intl: ReturnType<typeof useIntl>
): PlayerGroupFormValidationResult {
  const errors: PlayerGroupFormValidationErrors = {};

  if (!state.name.trim()) {
    errors.name = intl.formatMessage({ id: 'playersGroups.errors.nameRequired' });
  }

  return Object.keys(errors).length > 0 ? { ok: false, errors } : { ok: true };
}
