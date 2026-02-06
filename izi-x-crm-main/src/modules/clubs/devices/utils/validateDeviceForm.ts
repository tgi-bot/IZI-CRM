import type { IntlShape } from 'react-intl';
import type { DeviceFormState } from '../hooks/useDeviceModal';

export type DeviceFormValidationResult =
  | { ok: true }
  | { ok: false; errors: DeviceFormValidationErrors };
export interface DeviceFormValidationErrors {
  name?: string;
  type?: string;
  uuid?: string;
}

const NAME_PATTERN = /^[0-9]{1,3}$/;

export function validateDeviceForm(
  state: DeviceFormState,
  intl: IntlShape
): DeviceFormValidationResult {
  const errors: DeviceFormValidationErrors = {};

  if (!state.name.trim()) {
    errors.name = intl.formatMessage({ id: 'devices.errors.nameRequired' });
  } else if (!NAME_PATTERN.test(state.name.trim())) {
    errors.name = intl.formatMessage({ id: 'devices.errors.nameInvalid' }, { maxLength: 3 });
  }

  return Object.keys(errors).length > 0 ? { ok: false, errors } : { ok: true };
}
