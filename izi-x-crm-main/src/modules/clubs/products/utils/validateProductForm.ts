import type { useIntl } from 'react-intl';
import type { ProductFormState } from '../hooks/useProductModal';
import type { MessageKey } from '@/src/generated/messages';

export type ProductFormValidationResult =
  | { ok: true }
  | { ok: false; errors: ProductFormValidationErrors };
export interface ProductFormValidationErrors {
  name?: string;
  categoryId?: string;
  price?: string;
}
export function validateProductForm(
  state: ProductFormState,
  intl: ReturnType<typeof useIntl>
): ProductFormValidationResult {
  const errors: ProductFormValidationErrors = {};

  if (!state.name.trim()) {
    errors.name = intl.formatMessage({ id: 'products.errors.nameRequired' as MessageKey });
  }

  if (!state.categoryId) {
    errors.categoryId = intl.formatMessage({
      id: 'products.errors.categoryRequired' as MessageKey,
    });
  }

  if (!state.price || state.price <= 0) {
    errors.price = intl.formatMessage({ id: 'products.errors.priceRequired' as MessageKey });
  }

  return Object.keys(errors).length > 0 ? { ok: false, errors } : { ok: true };
}
