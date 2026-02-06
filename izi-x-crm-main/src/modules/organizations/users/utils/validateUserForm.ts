import type { useIntl } from 'react-intl';
import type { UserFormState } from '../hooks/useUserModal';
import { isValidEmail } from '@/src/components';

export type UserFormValidationResult =
  | { ok: true }
  | { ok: false; errors: UserFormValidationErrors };
export interface UserFormValidationErrors {
  email?: string;
  roleAssignments?: string;
}
export function validateUserForm(
  state: UserFormState,
  intl: ReturnType<typeof useIntl>
): UserFormValidationResult {
  const errors: UserFormValidationErrors = {};

  if (!state.email.trim()) {
    errors.email = intl.formatMessage({ id: 'users.modal.errors.emailRequired' });
  } else if (!isValidEmail(state.email)) {
    errors.email = intl.formatMessage({ id: 'users.modal.errors.emailInvalid' });
  }

  if (state.roleAssignments.length === 0) {
    errors.roleAssignments = intl.formatMessage({
      id: 'users.modal.errors.roleAssignmentsRequired',
    });
  }

  return Object.keys(errors).length > 0 ? { ok: false, errors } : { ok: true };
}
