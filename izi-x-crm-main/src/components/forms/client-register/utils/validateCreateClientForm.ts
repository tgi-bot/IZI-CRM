import type { useIntl } from 'react-intl';
import { isValidEmail, isValidPhone } from '@/src/components';
import type { CreateClientFormState, CreateClientFormValidationErrors } from '../types';

export type CreateClientFormValidationResult =
  | { ok: true }
  | { ok: false; errors: CreateClientFormValidationErrors };
export type { CreateClientFormValidationErrors };
export function validateCreateClientForm(
  state: CreateClientFormState,
  intl: ReturnType<typeof useIntl>
): CreateClientFormValidationResult {
  const errors: CreateClientFormValidationErrors = {};

  if (!state.firstName.trim()) {
    errors.firstName = intl.formatMessage({
      id: 'clientRegister.createClient.errors.firstNameRequired',
    });
  }

  if (!state.phone.trim()) {
    errors.phone = intl.formatMessage({ id: 'clientRegister.createClient.errors.phoneRequired' });
  } else if (!isValidPhone(state.phone.trim())) {
    errors.phone = intl.formatMessage({ id: 'clientRegister.createClient.errors.phoneInvalid' });
  }

  if (state.email.trim() && !isValidEmail(state.email.trim())) {
    errors.email = intl.formatMessage({ id: 'clientRegister.createClient.errors.emailInvalid' });
  }

  return Object.keys(errors).length > 0 ? { ok: false, errors } : { ok: true };
}
