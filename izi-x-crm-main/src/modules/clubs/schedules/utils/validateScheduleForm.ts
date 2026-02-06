import type { useIntl } from 'react-intl';
import type { ScheduleFormState } from '../hooks/useScheduleModal';
import type { MessageKey } from '@/src/generated/messages';

export type ScheduleFormValidationResult =
  | { ok: true }
  | { ok: false; errors: ScheduleFormValidationErrors };
export interface ScheduleFormValidationErrors {
  name?: string;
  daysOfWeek?: string;
  timeIntervals?: string;
}
export function validateScheduleForm(
  state: ScheduleFormState,
  intl: ReturnType<typeof useIntl>
): ScheduleFormValidationResult {
  const errors: ScheduleFormValidationErrors = {};

  if (!state.name.trim()) {
    errors.name = intl.formatMessage({ id: 'schedules.modal.errors.nameRequired' as MessageKey });
  }

  if (state.daysOfWeek.length === 0) {
    errors.daysOfWeek = intl.formatMessage({
      id: 'schedules.modal.errors.daysOfWeekRequired' as MessageKey,
    });
  }

  for (let i = 0; i < state.timeIntervals.length; i++) {
    const interval = state.timeIntervals[i];

    if (!interval.from || !interval.to) {
      errors.timeIntervals = intl.formatMessage({
        id: 'schedules.modal.errors.timeIntervalsInvalid' as MessageKey,
      });
      break;
    }

    const fromTime = interval.from.split(':').map(Number);
    const toTime = interval.to.split(':').map(Number);
    const fromMinutes = fromTime[0] * 60 + fromTime[1];
    const toMinutes = toTime[0] * 60 + toTime[1];

    if (fromMinutes >= toMinutes) {
      errors.timeIntervals = intl.formatMessage({
        id: 'schedules.modal.errors.timeIntervalsInvalid' as MessageKey,
      });
      break;
    }
  }

  return Object.keys(errors).length > 0 ? { ok: false, errors } : { ok: true };
}
