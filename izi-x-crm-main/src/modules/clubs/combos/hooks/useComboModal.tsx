import { useState } from 'react';
import { useCurrentClub } from '@/src/pages/crm/hooks';
import type { ComboFieldsFragment } from '@graphql/generated/graphql';
import type { Mode, ComboFormState } from '../types';
import { useComboForm } from './useComboForm';
import { useComboTariffs } from './useComboTariffs';
import { useComboProducts } from './useComboProducts';
import { useComboSave } from './useComboSave';

export function useComboModal({
  currentPage,
  pageSize,
  filters,
}: {
  currentPage?: number;
  pageSize?: number;
  filters?: {
    clubId: string;
    isDeleted: boolean;
    search?: string;
    channel?: import('@graphql/generated/graphql').PurchaseChannel[];
  };
} = {}) {
  const { clubId } = useCurrentClub();

  const [combo, setCombo] = useState<ComboFieldsFragment | null | undefined>(undefined);

  const form = useComboForm(setCombo);
  const tariffs = useComboTariffs(form.form, form.setForm, clubId);
  const products = useComboProducts(form.form, form.setForm);
  const save = useComboSave(form.form, combo, form.handlers.close, {
    currentPage,
    pageSize,
    filters,
  });

  const mode: Mode = combo === undefined || combo === null ? 'create' : 'edit';
  const readOnly = combo !== undefined && combo !== null ? combo.deletedAt !== null : false;
  const isOpen = combo !== undefined;

  return {
    values: form.values,
    errors: form.errors,
    handlers: {
      setField: form.handlers.setField as <K extends keyof ComboFormState>(
        key: K
      ) => (value: ComboFormState[K]) => void,
      open: form.handlers.open,
      close: form.handlers.close,
      save: save.save,
      ...tariffs.handlers,
      ...products.handlers,
    },
    validate: form.validate,
    meta: {
      open: isOpen,
      mode,
      readOnly,
      loading: save.loading,
      editingCombo: combo,
    },
    clubId,
  };
}
