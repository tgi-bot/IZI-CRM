import { useCallback } from 'react';
import { useMutation } from '@apollo/client/react';
import { useIntl } from 'react-intl';
import {
  CreateComboDocument,
  UpdateComboDocument,
  type CreateComboMutation,
  type CreateComboMutationVariables,
  type ComboFieldsFragment,
  type AmountInput,
  type UpdateComboMutation,
  type UpdateComboMutationVariables,
} from '@graphql/generated/graphql';
import { useSnackbar } from '@/src/components';
import { useCurrentClub } from '@/src/pages/crm/hooks';
import type { ComboFormState } from '../types';

export function useComboSave(
  form: ComboFormState,
  combo: ComboFieldsFragment | null | undefined,
  onClose: () => void,
  {
    currentPage: _currentPage,
    pageSize: _pageSize,
    filters: _filters,
  }: {
    currentPage?: number;
    pageSize?: number;
    filters?: {
      clubId: string;
      isDeleted: boolean;
      search?: string;
      channel?: import('@graphql/generated/graphql').PurchaseChannel[];
    };
  } = {}
) {
  const { clubId } = useCurrentClub();
  const intl = useIntl();
  const snackbar = useSnackbar();
  const refetchQueries = ['GetCombos'];
  const [createCombo, createState] = useMutation<CreateComboMutation, CreateComboMutationVariables>(
    CreateComboDocument,
    {
      refetchQueries,
      awaitRefetchQueries: true,
    }
  );
  const [updateCombo, updateState] = useMutation<UpdateComboMutation, UpdateComboMutationVariables>(
    UpdateComboDocument,
    {
      refetchQueries,
      awaitRefetchQueries: true,
    }
  );
  const save = useCallback(async () => {
    if (form.tariffs.length === 0 && form.products.length === 0) {
      snackbar.error(intl.formatMessage({ id: 'combos.modal.errors.noItems' }));

      return;
    }

    const input: {
      name: string;
      description?: string;
      price: AmountInput;
      maxBonusPercent?: number;
      saleStartDate?: string;
      saleEndDate?: string;
      imageMediaId?: string | null;
      purchaseChannels: typeof form.purchaseChannels;
      tariffs: Array<{
        tariffId: string;
        quantity: number;
        usagePolicyId: string;
        zoneId: string;
        purchaseMultiplier: number;
      }>;
      products: Array<{ productId: string; quantity: number }>;
    } = {
      name: form.name.trim(),
      description: form.description.trim() || undefined,
      price: { major: form.price },
      purchaseChannels: form.purchaseChannels,
      tariffs: form.tariffs.map((t) => ({
        tariffId: t.tariffId,
        quantity: t.quantity,
        usagePolicyId: t.usagePolicyId,
        zoneId: t.zoneId,
        purchaseMultiplier: 1,
      })),
      products: form.products,
    };

    if (combo) {
      input.imageMediaId = form.imageMediaId ?? null;
    } else {
      if (form.imageMediaId) {
        input.imageMediaId = form.imageMediaId;
      }
    }

    input.maxBonusPercent = form.maxBonusPercent;
    if (combo) {
      input.saleStartDate = form.saleStartDate ? new Date(form.saleStartDate).toISOString() : null;
      input.saleEndDate = form.saleEndDate ? new Date(form.saleEndDate).toISOString() : null;
    } else {
      if (form.saleStartDate) {
        input.saleStartDate = new Date(form.saleStartDate).toISOString();
      }

      if (form.saleEndDate) {
        input.saleEndDate = new Date(form.saleEndDate).toISOString();
      }
    }

    if (combo) {
      await updateCombo({
        variables: {
          id: combo.id,
          input: input,
        },
      });
      snackbar.success(
        intl.formatMessage({ id: 'combos.combo.update.success' }, { name: form.name.trim() })
      );
    } else {
      await createCombo({
        variables: {
          input: {
            ...input,
            clubId,
          },
        },
      });
      snackbar.success(
        intl.formatMessage({ id: 'combos.combo.create.success' }, { name: form.name.trim() })
      );
    }

    onClose();
  }, [form, combo, clubId, intl, createCombo, updateCombo, onClose]);

  return {
    save,
    loading: createState.loading || updateState.loading,
  };
}
