import type { useIntl } from 'react-intl';
import type { ProductCategoryFormState } from '../hooks/useProductCategoryModal';

export type ProductCategoryFormValidationResult =
  | { ok: true }
  | { ok: false; errors: ProductCategoryFormValidationErrors };
export interface ProductCategoryFormValidationErrors {
  name?: string;
}
export function validateProductCategoryForm(
  state: ProductCategoryFormState,
  intl: ReturnType<typeof useIntl>
): ProductCategoryFormValidationResult {
  const errors: ProductCategoryFormValidationErrors = {};

  if (!state.name.trim()) {
    errors.name = intl.formatMessage({ id: 'productCategories.errors.categoryNameRequired' });
  }

  return Object.keys(errors).length > 0 ? { ok: false, errors } : { ok: true };
}
