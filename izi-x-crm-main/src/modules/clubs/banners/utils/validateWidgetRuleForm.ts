import type { useIntl } from 'react-intl';

export enum WidgetSlotType {
  Free = 'free',
  Busy = 'busy',
}
export type WidgetRuleFormValidationResult =
  | { ok: true }
  | { ok: false; errors: WidgetRuleFormValidationErrors };
export interface WidgetRuleFormValidationErrors {
  name?: string;
  scheduleId?: string;
  targetDeviceIds?: string;
  targetZoneIds?: string;
  slots?: string;
  rotationSeconds?: string;
}
export interface WidgetFreeSlotState {
  index: number;
  mediaIds: string[];
}
export interface WidgetRuleFormState {
  name: string;
  scheduleId: string | null;
  targetDeviceIds: string[];
  targetZoneIds: string[];
  slots: {
    free: WidgetFreeSlotState[];
    busyMediaIds: string[];
    rotationSeconds: number | null;
  };
  errors: WidgetRuleFormValidationErrors;
}
export function validateWidgetRuleForm(
  state: WidgetRuleFormState,
  intl: ReturnType<typeof useIntl>
): WidgetRuleFormValidationResult {
  const errors: WidgetRuleFormValidationErrors = {};

  if (!state.name.trim()) {
    errors.name = intl.formatMessage({ id: 'banners.form.errors.nameRequired' });
  }

  if (!state.scheduleId) {
    errors.scheduleId = intl.formatMessage({ id: 'banners.form.errors.scheduleRequired' });
  }

  if (state.targetDeviceIds.length === 0 && state.targetZoneIds.length === 0) {
    errors.targetDeviceIds = intl.formatMessage({ id: 'banners.form.errors.targetsRequired' });
    errors.targetZoneIds = intl.formatMessage({ id: 'banners.form.errors.targetsRequired' });
  }

  const hasMediaInFreeSlots = state.slots.free.some((slot) => slot.mediaIds.length > 0);
  const hasMediaInBusy = state.slots.busyMediaIds.length > 0;

  if (!hasMediaInFreeSlots && !hasMediaInBusy) {
    errors.slots = intl.formatMessage({ id: 'banners.form.errors.slotsRequired' });
  }

  if (state.slots.rotationSeconds === null || state.slots.rotationSeconds === undefined) {
    errors.rotationSeconds = intl.formatMessage({
      id: 'banners.form.errors.rotationSecondsRequired',
    });
  } else if (state.slots.rotationSeconds < 1) {
    errors.rotationSeconds = intl.formatMessage({
      id: 'banners.form.errors.rotationSecondsMin',
    });
  } else if (state.slots.rotationSeconds > 999999) {
    errors.rotationSeconds = intl.formatMessage({
      id: 'banners.form.errors.rotationSecondsMax',
    });
  }

  return Object.keys(errors).length > 0 ? { ok: false, errors } : { ok: true };
}
