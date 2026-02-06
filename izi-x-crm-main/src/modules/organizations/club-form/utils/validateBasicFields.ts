import type { useIntl } from 'react-intl';
import { isValidPhone } from '@/src/components';
import type { ClubDataFormState } from '../types';

export type BasicFieldsValidationResult =
  | { ok: true }
  | { ok: false; errors: BasicFieldsValidationErrors };
export interface BasicFieldsValidationErrors {
  name?: string;
  contactPhone?: string;
  countryCode?: string;
  city?: string;
  address?: string;
  coordinates?: string;
  currency?: string;
  timezone?: string;
}
export function validateBasicFields(state: ClubDataFormState, intl: ReturnType<typeof useIntl>) {
  const nextErrors: BasicFieldsValidationErrors = {};

  if (!state.name.trim()) nextErrors.name = intl.formatMessage({ id: 'clubs.errors.nameRequired' });

  if (!state.contactPhone.trim()) {
    nextErrors.contactPhone = intl.formatMessage({ id: 'clubs.errors.phoneRequired' });
  } else if (!isValidPhone(state.contactPhone.trim())) {
    nextErrors.contactPhone = intl.formatMessage({ id: 'clubs.errors.phoneInvalid' });
  }

  if (!state.countryCode.trim())
    nextErrors.countryCode = intl.formatMessage({ id: 'clubs.errors.countryRequired' });
  if (!state.city.trim()) nextErrors.city = intl.formatMessage({ id: 'clubs.errors.cityRequired' });
  if (!state.address.trim())
    nextErrors.address = intl.formatMessage({ id: 'clubs.errors.addressRequired' });
  if (!state.coordinates)
    nextErrors.coordinates = intl.formatMessage({ id: 'clubs.errors.coordinatesRequired' });
  if (!state.currency.trim())
    nextErrors.currency = intl.formatMessage({ id: 'clubs.errors.currencyRequired' });
  if (!state.timezone.trim())
    nextErrors.timezone = intl.formatMessage({ id: 'clubs.errors.timezoneRequired' });

  if (Object.keys(nextErrors).length > 0) {
    return { ok: false, errors: nextErrors };
  }

  return { ok: true };
}
