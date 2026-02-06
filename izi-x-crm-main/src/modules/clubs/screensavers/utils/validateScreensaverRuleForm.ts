import type { useIntl } from 'react-intl';

export type ScreensaverRuleFormValidationResult =
  | { ok: true }
  | { ok: false; errors: ScreensaverRuleFormValidationErrors };
export interface ScreensaverRuleFormValidationErrors {
  name?: string;
  scheduleId?: string;
  targetDeviceIds?: string;
  targetZoneIds?: string;
  mediaIds?: string;
}
export interface ScreensaverRuleFormState {
  name: string;
  scheduleId: string | null;
  targetDeviceIds: string[];
  targetZoneIds: string[];
  mediaIds: string[];
  errors: ScreensaverRuleFormValidationErrors;
}
export function validateScreensaverRuleForm(
  state: ScreensaverRuleFormState,
  intl: ReturnType<typeof useIntl>
): ScreensaverRuleFormValidationResult {
  const errors: ScreensaverRuleFormValidationErrors = {};

  if (!state.name.trim()) {
    errors.name = intl.formatMessage({ id: 'screensavers.form.errors.nameRequired' });
  }

  if (!state.scheduleId) {
    errors.scheduleId = intl.formatMessage({ id: 'screensavers.form.errors.scheduleRequired' });
  }

  if (state.targetDeviceIds.length === 0 && state.targetZoneIds.length === 0) {
    errors.targetDeviceIds = intl.formatMessage({ id: 'screensavers.form.errors.targetsRequired' });
    errors.targetZoneIds = intl.formatMessage({ id: 'screensavers.form.errors.targetsRequired' });
  }

  if (state.mediaIds.length === 0) {
    errors.mediaIds = intl.formatMessage({ id: 'screensavers.form.errors.mediaRequired' });
  }

  return Object.keys(errors).length > 0 ? { ok: false, errors } : { ok: true };
}
