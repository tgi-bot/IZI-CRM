import { useCallback, useState } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import { useIntl } from 'react-intl';
import type { ComboFieldsFragment } from '@graphql/generated/graphql';
import { ExpirationRuleType } from '@graphql/generated/graphql';
import { validateComboForm } from '../utils/validateComboForm';
import type { ComboFormState } from './../types';
import { INITIAL_FORM_STATE as INITIAL_STATE } from './../types';
import { useCurrencyConverters } from '@/src/pages/crm/hooks';

export function useComboForm(
  setCombo: Dispatch<SetStateAction<ComboFieldsFragment | null | undefined>>
) {
  const intl = useIntl();
  const { convertMinorToMajor: toMajorNumber } = useCurrencyConverters();
  const [form, setForm] = useState<ComboFormState>(INITIAL_STATE);

  const open = useCallback(
    (nextCombo: ComboFieldsFragment | null) => {
      setCombo(nextCombo);
      if (nextCombo) {
        const tariffs = nextCombo.tariffs.map((t) => {
          const hasTotalPlayTime =
            t.tariff?.expirationRules?.some(
              (rule) => rule.ruleType === ExpirationRuleType.TotalPlayTime
            ) ?? false;

          return {
            tariffId: t.tariffId,
            quantity: t.quantity,
            usagePolicyId: t.usagePolicyId,
            zoneId: t.zoneId,
            purchaseMultiplier: 1,
            hasTotalPlayTime,
          };
        });

        setForm({
          name: nextCombo.name,
          description: nextCombo.description || '',
          price: toMajorNumber(nextCombo.price),
          maxBonusPercent: nextCombo.maxBonusPercent ?? 0,
          saleStartDate: nextCombo.saleStartDate
            ? new Date(nextCombo.saleStartDate).toISOString()
            : null,
          saleEndDate: nextCombo.saleEndDate ? new Date(nextCombo.saleEndDate).toISOString() : null,
          imageMediaId: nextCombo.imageMediaId,
          imageUrl: nextCombo.image?.url || null,
          purchaseChannels: nextCombo.purchaseChannels || [],
          tariffs,
          products: nextCombo.products.map((p) => ({
            productId: p.productId,
            quantity: p.quantity,
          })),
          errors: {},
        });
      } else {
        setForm(INITIAL_STATE);
      }
    },
    [setCombo]
  );

  const close = useCallback(() => {
    setCombo(undefined);
  }, [setCombo]);

  const setField =
    <K extends keyof ComboFormState>(key: K) =>
    (value: ComboFormState[K]) => {
      setForm((prev) => ({
        ...prev,
        [key]: value,
        errors: key in prev.errors ? { ...prev.errors, [key]: undefined } : prev.errors,
      }));
    };

  const validate = useCallback(() => {
    const result = validateComboForm(form, intl);

    if (result.ok === false) {
      setForm((prev) => ({ ...prev, errors: result.errors }));
    }

    return result;
  }, [form, intl]);

  return {
    form,
    setForm,
    values: {
      name: form.name,
      description: form.description,
      price: form.price,
      maxBonusPercent: form.maxBonusPercent,
      saleStartDate: form.saleStartDate,
      saleEndDate: form.saleEndDate,
      imageMediaId: form.imageMediaId,
      imageUrl: form.imageUrl,
      purchaseChannels: form.purchaseChannels,
      tariffs: form.tariffs,
      products: form.products,
    },
    errors: form.errors,
    handlers: {
      setField,
      open,
      close,
    },
    validate,
  };
}
