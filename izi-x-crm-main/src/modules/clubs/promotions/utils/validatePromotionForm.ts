import type { useIntl } from 'react-intl';
import type { PromotionFormState } from '../hooks/usePromotionModal';

export type PromotionFormValidationResult =
  | { ok: true }
  | { ok: false; errors: PromotionFormValidationErrors };
export interface PromotionFormValidationErrors {
  title?: string;
  description?: string;
  buttonText?: string;
  targetType?: string;
  targetId?: string;
}
export function validatePromotionForm(
  state: PromotionFormState,
  intl: ReturnType<typeof useIntl>
): PromotionFormValidationResult {
  const errors: PromotionFormValidationErrors = {};

  if (!state.title.trim()) {
    errors.title = intl.formatMessage({ id: 'promotions.modal.errors.titleRequired' });
  }

  if (!state.description.trim()) {
    errors.description = intl.formatMessage({ id: 'promotions.modal.errors.descriptionRequired' });
  }

  if (!state.buttonText.trim()) {
    errors.buttonText = intl.formatMessage({ id: 'promotions.modal.errors.buttonTextRequired' });
  }

  if (!state.targetType) {
    errors.targetType = intl.formatMessage({ id: 'promotions.modal.errors.targetTypeRequired' });
  }

  if (!state.targetId) {
    errors.targetId = intl.formatMessage({ id: 'promotions.modal.errors.targetIdRequired' });
  }

  return Object.keys(errors).length > 0 ? { ok: false, errors } : { ok: true };
}
