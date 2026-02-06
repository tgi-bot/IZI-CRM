import type { useIntl } from 'react-intl';
import type { BookingMode } from '../types';
import type { Dayjs } from 'dayjs';

export type SessionBookingFormState = {
  clientId: string | null;
  bookingMode: BookingMode;
  deviceId: string | null;
  startAt: Dayjs | null;
  errors: SessionBookingFormValidationErrors;
};
export type SessionBookingFormValidationResult =
  | { ok: true }
  | { ok: false; errors: SessionBookingFormValidationErrors };
export interface SessionBookingFormValidationErrors {
  clientId?: string;
  deviceId?: string;
  startAt?: string;
}
export function validateSessionBookingForm(
  state: Omit<SessionBookingFormState, 'errors'>,
  intl: ReturnType<typeof useIntl>
): SessionBookingFormValidationResult {
  const errors: SessionBookingFormValidationErrors = {};

  if (!state.clientId) {
    errors.clientId = intl.formatMessage({ id: 'placeOrder.booking.errors.clientRequired' });
  }

  if (!state.deviceId) {
    errors.deviceId = intl.formatMessage({ id: 'placeOrder.booking.errors.deviceRequired' });
  }

  if (state.bookingMode === 'chooseTime' && !state.startAt) {
    errors.startAt = intl.formatMessage({ id: 'placeOrder.booking.errors.startAtRequired' });
  }

  return Object.keys(errors).length > 0 ? { ok: false, errors } : { ok: true };
}
