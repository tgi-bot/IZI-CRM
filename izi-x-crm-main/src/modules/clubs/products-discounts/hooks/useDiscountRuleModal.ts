import { useState } from 'react';
import { useIntl } from 'react-intl';
import type { MessageKey } from '@/src/generated/messages';
import type { ProductDiscountRuleFieldsFragment } from '@graphql/generated/graphql';

export interface DiscountRuleFormState {
  categoryIds: string[];
  productIds: string[];
  playerGroupIds: string[];
  percent: number | undefined;
}

const INITIAL_FORM_STATE: DiscountRuleFormState = {
  categoryIds: [],
  productIds: [],
  playerGroupIds: [],
  percent: undefined,
};

export interface DiscountRuleModalReturn {
  values: DiscountRuleFormState;
  errors: {
    percent?: string;
    target?: string;
  };
  meta: {
    open: boolean;
    mode: 'create' | 'edit';
    editingRule: ProductDiscountRuleFieldsFragment | null;
  };
  handlers: {
    openCreate: () => void;
    openEdit: (rule: ProductDiscountRuleFieldsFragment) => void;
    close: () => void;
    setField: <K extends keyof DiscountRuleFormState>(
      key: K
    ) => (value: DiscountRuleFormState[K]) => void;
    submit: () => { ok: true; value: DiscountRuleFormState } | { ok: false };
  };
}

function clampPercent(value: number): number {
  if (Number.isNaN(value)) return 0;
  if (value < 0) return 0;
  if (value > 100) return 100;

  return value;
}

export function useDiscountRuleModal(): DiscountRuleModalReturn {
  const intl = useIntl();
  const [open, setOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<ProductDiscountRuleFieldsFragment | null>(null);
  const [form, setForm] = useState<DiscountRuleFormState>(INITIAL_FORM_STATE);
  const [errors, setErrors] = useState<{ percent?: string; target?: string }>({});

  const mode: 'create' | 'edit' = editingRule ? 'edit' : 'create';

  const openCreate = () => {
    setEditingRule(null);
    setForm(INITIAL_FORM_STATE);
    setErrors({});
    setOpen(true);
  };

  const openEdit = (rule: ProductDiscountRuleFieldsFragment) => {
    setEditingRule(rule);
    setForm({
      categoryIds: rule.categoryIds,
      productIds: rule.productIds,
      playerGroupIds: rule.playerGroupIds,
      percent: Number(rule.percent),
    });
    setErrors({});
    setOpen(true);
  };

  const close = () => {
    setOpen(false);
  };

  const setField =
    <K extends keyof DiscountRuleFormState>(key: K) =>
    (value: DiscountRuleFormState[K]) => {
      setForm((prev) => ({ ...prev, [key]: value }));
      setErrors((prev) => {
        if (key === 'percent') {
          const { percent: _percent, ...rest } = prev;

          return rest;
        }

        if (key === 'categoryIds' || key === 'productIds') {
          const { target: _target, ...rest } = prev;

          return rest;
        }

        return prev;
      });
    };

  const submit = () => {
    const nextErrors: { percent?: string; target?: string } = {};

    if (form.percent === undefined || form.percent === null) {
      nextErrors.percent = intl.formatMessage({
        id: 'discounts.validation.percentRequired' satisfies MessageKey,
      });
    } else if (form.percent < 0 || form.percent > 100) {
      nextErrors.percent = intl.formatMessage({
        id: 'discounts.validation.percentRange' satisfies MessageKey,
      });
    }

    if (form.categoryIds.length === 0 && form.productIds.length === 0) {
      nextErrors.target = intl.formatMessage({
        id: 'discounts.validation.targetRequired' satisfies MessageKey,
      });
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);

      return { ok: false as const };
    }

    return {
      ok: true as const,
      value: {
        ...form,
        percent: clampPercent(form.percent ?? 0),
      },
    };
  };

  return {
    values: form,
    errors,
    meta: { open, mode, editingRule },
    handlers: { openCreate, openEdit, close, setField, submit },
  };
}
