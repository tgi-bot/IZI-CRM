import type { useIntl } from 'react-intl';
import type { CreateHoldFormState } from '../hooks/useCreateHoldModal';

export type CreateHoldFormValidationResult =
  | { ok: true }
  | { ok: false; errors: CreateHoldFormValidationErrors };

export interface CreateHoldFormValidationErrors {
  device?: string;
  reason?: string;
  startDate?: string;
  startTime?: string;
  endDate?: string;
  endTime?: string;
}

export function validateCreateHoldForm(
  state: CreateHoldFormState,
  intl: ReturnType<typeof useIntl>
): CreateHoldFormValidationResult {
  const errors: CreateHoldFormValidationErrors = {};

  if (!state.deviceId) {
    errors.device = intl.formatMessage({ id: 'controlCenter.holds.modal.errors.deviceRequired' });
  }

  if (!state.reason.trim()) {
    errors.reason = intl.formatMessage({ id: 'controlCenter.holds.modal.errors.reasonRequired' });
  }

  if (!state.startDate) {
    errors.startDate = intl.formatMessage({
      id: 'controlCenter.holds.modal.errors.startDateRequired',
    });
  }

  if (!state.startTime) {
    errors.startTime = intl.formatMessage({
      id: 'controlCenter.holds.modal.errors.startTimeRequired',
    });
  }

  if (!state.endDate) {
    errors.endDate = intl.formatMessage({
      id: 'controlCenter.holds.modal.errors.endDateRequired',
    });
  }

  if (!state.endTime) {
    errors.endTime = intl.formatMessage({
      id: 'controlCenter.holds.modal.errors.endTimeRequired',
    });
  }

  if (state.startDate && state.endDate) {
    if (state.endDate.isBefore(state.startDate, 'day')) {
      errors.endDate = intl.formatMessage({
        id: 'controlCenter.holds.modal.errors.endDateBeforeStart',
      });
    }
  }

  if (state.startDate && state.endDate && state.startTime && state.endTime) {
    const from = state.startDate
      .hour(state.startTime.hour())
      .minute(state.startTime.minute())
      .second(0)
      .millisecond(0);
    const to = state.endDate
      .hour(state.endTime.hour())
      .minute(state.endTime.minute())
      .second(0)
      .millisecond(0);

    if (state.startDate.isSame(state.endDate, 'day')) {
      if (to.isBefore(from) || to.isSame(from)) {
        errors.endTime = intl.formatMessage({
          id: 'controlCenter.holds.modal.errors.endTimeBeforeStart',
        });
      }
    }
  }

  return Object.keys(errors).length > 0 ? { ok: false, errors } : { ok: true };
}
