import type { useIntl } from 'react-intl';
import type { ZoneFormState } from '../hooks/useZoneModal';

export type ZoneFormValidationResult =
  | { ok: true }
  | { ok: false; errors: ZoneFormValidationErrors };
export interface ZoneFormValidationErrors {
  name?: string;
}
export function validateZoneForm(
  state: ZoneFormState,
  intl: ReturnType<typeof useIntl>
): ZoneFormValidationResult {
  const errors: ZoneFormValidationErrors = {};

  if (!state.name.trim()) {
    errors.name = intl.formatMessage({ id: 'zones.errors.zoneNameRequired' });
  }

  return Object.keys(errors).length > 0 ? { ok: false, errors } : { ok: true };
}
