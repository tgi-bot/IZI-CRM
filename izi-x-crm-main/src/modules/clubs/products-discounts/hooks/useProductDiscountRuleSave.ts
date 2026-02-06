import { useCallback } from 'react';
import { useMutation } from '@apollo/client/react';
import type { MessageKey } from '@/src/generated/messages';
import { useSnackbar } from '@/src/components';
import {
  CreateProductDiscountRuleDocument,
  UpdateProductDiscountRuleDocument,
  type ProductDiscountRuleFieldsFragment,
} from '@graphql/generated/graphql';
import type { DiscountRuleFormState } from './useDiscountRuleModal';

export function useProductDiscountRuleSave(params: {
  clubId: string;
  t: (id: MessageKey) => string;
  modal: {
    mode: 'create' | 'edit';
    editingRule: ProductDiscountRuleFieldsFragment | null;
    close: () => void;
  };
  submit: () => { ok: true; value: DiscountRuleFormState } | { ok: false };
}) {
  const snackbar = useSnackbar();
  const [createRule, createMeta] = useMutation(CreateProductDiscountRuleDocument, {
    refetchQueries: ['GetProductDiscountRules'],
    awaitRefetchQueries: true,
  });
  const [updateRule, updateMeta] = useMutation(UpdateProductDiscountRuleDocument, {
    refetchQueries: ['GetProductDiscountRules'],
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
            categoryIds: value.categoryIds,
            productIds: value.productIds,
            playerGroupIds: value.playerGroupIds,
            percent,
          },
        },
      }).then(() => {
        snackbar.success(params.t('discounts.toasts.updated'));
        params.modal.close();
      });

      return;
    }

    void createRule({
      variables: {
        input: {
          clubId: params.clubId,
          categoryIds: value.categoryIds,
          productIds: value.productIds,
          playerGroupIds: value.playerGroupIds,
          percent,
        },
      },
    }).then(() => {
      snackbar.success(params.t('discounts.toasts.created'));
      params.modal.close();
    });
  }, [createRule, params, saving, updateRule]);

  return { saving, save };
}
