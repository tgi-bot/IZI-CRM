import { useCallback } from 'react';
import { useMutation } from '@apollo/client/react';
import type { MessageKey } from '@/src/generated/messages';
import { useSnackbar } from '@/src/components';
import {
  CreateTariffDiscountRuleDocument,
  UpdateTariffDiscountRuleDocument,
  type TariffDiscountRuleFieldsFragment,
} from '@graphql/generated/graphql';
import type { TariffDiscountRuleFormState } from './useTariffDiscountRuleModal';

export function useTariffDiscountRuleSave(params: {
  clubId: string;
  t: (id: MessageKey) => string;
  modal: {
    mode: 'create' | 'edit';
    editingRule: TariffDiscountRuleFieldsFragment | null;
    close: () => void;
  };
  submit: () => { ok: true; value: TariffDiscountRuleFormState } | { ok: false };
}) {
  const snackbar = useSnackbar();
  const [createRule, createMeta] = useMutation(CreateTariffDiscountRuleDocument, {
    refetchQueries: ['GetTariffDiscountRules'],
    awaitRefetchQueries: true,
  });
  const [updateRule, updateMeta] = useMutation(UpdateTariffDiscountRuleDocument, {
    refetchQueries: ['GetTariffDiscountRules'],
    awaitRefetchQueries: true,
  });
  const saving = createMeta.loading || updateMeta.loading;
  const save = useCallback(() => {
    if (saving) return;
    const result = params.submit();

    if (!result.ok) return;
    const value = result.value;
    const percent = Math.round(value.percent ?? 0);

    if (params.modal.mode === 'edit' && params.modal.editingRule) {
      void updateRule({
        variables: {
          id: params.modal.editingRule.id,
          input: {
            tariffGroupIds: value.tariffCategoryIds,
            tariffIds: value.tariffIds,
            playerGroupIds: value.playerGroupIds,
            percent,
          },
        },
      }).then(() => {
        snackbar.success(params.t('tariffDiscounts.toasts.updated'));
        params.modal.close();
      });

      return;
    }

    void createRule({
      variables: {
        input: {
          clubId: params.clubId,
          tariffGroupIds: value.tariffCategoryIds,
          tariffIds: value.tariffIds,
          playerGroupIds: value.playerGroupIds,
          percent,
        },
      },
    }).then(() => {
      snackbar.success(params.t('tariffDiscounts.toasts.created'));
      params.modal.close();
    });
  }, [createRule, params, saving, updateRule]);

  return { saving, save };
}
