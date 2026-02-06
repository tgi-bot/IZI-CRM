import { useState } from 'react';
import { useIntl } from 'react-intl';
import type { MessageKey } from '@/src/generated/messages';
import type { TariffDiscountRuleFieldsFragment } from '@graphql/generated/graphql';

export interface TariffDiscountRuleFormState {
  tariffCategoryIds: string[];
  tariffIds: string[];
  playerGroupIds: string[];
  percent: number | undefined;
}

const INITIAL_FORM_STATE: TariffDiscountRuleFormState = {
  tariffCategoryIds: [],
  tariffIds: [],
  playerGroupIds: [],
  percent: undefined,
};

export interface TariffDiscountRuleModalReturn {
  values: TariffDiscountRuleFormState;
  errors: {
    percent?: string;
    target?: string;
  };
  meta: {
    open: boolean;
    mode: 'create' | 'edit';
    editingRule: TariffDiscountRuleFieldsFragment | null;
  };
  handlers: {
    openCreate: () => void;
    openEdit: (rule: TariffDiscountRuleFieldsFragment) => void;
    close: () => void;
    setField: <K extends keyof TariffDiscountRuleFormState>(
      key: K
    ) => (value: TariffDiscountRuleFormState[K]) => void;
    submit: () => { ok: true; value: TariffDiscountRuleFormState } | { ok: false };
  };
}

function clampPercent(value: number): number {
  if (Number.isNaN(value)) return 0;
  if (value < 0) return 0;
  if (value > 100) return 100;

  return value;
}

export function useTariffDiscountRuleModal(): TariffDiscountRuleModalReturn {
  const intl = useIntl();
  const [open, setOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<TariffDiscountRuleFieldsFragment | null>(null);
  const [form, setForm] = useState<TariffDiscountRuleFormState>(INITIAL_FORM_STATE);
  const [errors, setErrors] = useState<{ percent?: string; target?: string }>({});

  const mode: 'create' | 'edit' = editingRule ? 'edit' : 'create';

  const openCreate = () => {
    setEditingRule(null);
    setForm(INITIAL_FORM_STATE);
    setErrors({});
    setOpen(true);
  };

  const openEdit = (rule: TariffDiscountRuleFieldsFragment) => {
    setEditingRule(rule);
    setForm({
      tariffCategoryIds: rule.tariffGroupIds,
      tariffIds: rule.tariffIds,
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
    <K extends keyof TariffDiscountRuleFormState>(key: K) =>
    (value: TariffDiscountRuleFormState[K]) => {
      setForm((prev) => ({ ...prev, [key]: value }));
      setErrors((prev) => {
        if (key === 'percent') {
          const { percent: _percent, ...rest } = prev;

          return rest;
        }

        if (key === 'tariffCategoryIds' || key === 'tariffIds') {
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
        id: 'tariffDiscounts.validation.percentRequired' satisfies MessageKey,
      });
    } else if (form.percent < 0 || form.percent > 100) {
      nextErrors.percent = intl.formatMessage({
        id: 'tariffDiscounts.validation.percentRange' satisfies MessageKey,
      });
    }

    if (form.tariffCategoryIds.length === 0 && form.tariffIds.length === 0) {
      nextErrors.target = intl.formatMessage({
        id: 'tariffDiscounts.validation.targetRequired' satisfies MessageKey,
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
