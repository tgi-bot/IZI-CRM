import type { PromotionFieldsFragment } from '@graphql/generated/graphql';
import type { PromotionFormState } from '../hooks/usePromotionModal';

interface PromotionOptions {
  tariffs: Array<{ value: string; label: string }>;
  products: Array<{ value: string; label: string }>;
  combos: Array<{ value: string; label: string }>;
}

export function updatePromotionFromForm(
  promotion: PromotionFieldsFragment,
  formValues: PromotionFormState,
  options: PromotionOptions
): PromotionFieldsFragment {
  const getTargetObject = (
    targetType: 'tariff' | 'product' | 'combo' | null,
    targetId: string | null
  ) => {
    if (!targetType || !targetId) return null;

    const optionList =
      targetType === 'tariff'
        ? options.tariffs
        : targetType === 'product'
          ? options.products
          : options.combos;

    const option = optionList.find((opt) => opt.value === targetId);

    if (!option) return null;

    return {
      id: targetId,
      name: option.label,
    };
  };

  return {
    ...promotion,
    title: formValues.title.trim(),
    description: formValues.description.trim(),
    imageMediaId: formValues.imageMediaId,
    buttonText: formValues.buttonText.trim(),
    targetTariffId: formValues.targetType === 'tariff' ? formValues.targetId : null,
    targetProductId: formValues.targetType === 'product' ? formValues.targetId : null,
    targetComboId: formValues.targetType === 'combo' ? formValues.targetId : null,
    purchaseChannels: formValues.visibleIn,
    image: formValues.imageUrl
      ? {
          id: formValues.imageMediaId || '',
          url: formValues.imageUrl,
        }
      : null,
    targetTariff: getTargetObject('tariff', formValues.targetId),
    targetProduct: getTargetObject('product', formValues.targetId),
    targetCombo: getTargetObject('combo', formValues.targetId),
  };
}
