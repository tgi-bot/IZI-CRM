import { useCallback, useState } from 'react';
import { useMutation } from '@apollo/client/react';
import { useIntl } from 'react-intl';
import {
  UpdateTransactionDocument,
  GetClubTransactionsDocument,
  TransactionFieldsFragmentDoc,
  TransactionType,
  type UpdateTransactionMutation,
  type UpdateTransactionMutationVariables,
  type TransactionFieldsFragment,
} from '@graphql/generated/graphql';
import { useFragment as getFragmentData } from '@graphql/generated/fragment-masking';
import { useSnackbar } from '@/src/components';

export function useTransactionEdit(transaction: TransactionFieldsFragment) {
  const snackbar = useSnackbar();
  const intl = useIntl();
  const clubId = transaction.club?.id;
  const [isEditing, setIsEditing] = useState(false);
  const [tagIds, setTagIds] = useState<string[]>(transaction.tagIds || []);
  const [reason, setReason] = useState<string>(transaction.reason || '');
  const [updateTransaction, { loading }] = useMutation<
    UpdateTransactionMutation,
    UpdateTransactionMutationVariables
  >(UpdateTransactionDocument, {
    refetchQueries: [
      {
        query: GetClubTransactionsDocument,
        variables: {
          filters: {
            clubId,
          },
          limit: 50,
          offset: 0,
        },
      },
    ],
    awaitRefetchQueries: true,
  });
  const startEdit = useCallback(() => {
    setTagIds(transaction.tagIds || []);
    setReason(transaction.reason || '');
    setIsEditing(true);
  }, [transaction]);
  const cancelEdit = useCallback(() => {
    setTagIds(transaction.tagIds || []);
    setReason(transaction.reason || '');
    setIsEditing(false);
  }, [transaction]);
  const save = useCallback(async () => {
    const input: {
      tagIds?: string[];
      reason?: string | null;
    } = {};

    if (tagIds.length > 0) {
      input.tagIds = tagIds;
    } else {
      input.tagIds = [];
    }

    const canEditReason =
      transaction.type === TransactionType.Refund ||
      transaction.type === TransactionType.Adjustment;

    if (canEditReason) {
      if (reason.trim()) {
        input.reason = reason.trim();
      } else {
        input.reason = null;
      }
    }

    try {
      const result = await updateTransaction({
        variables: {
          id: transaction.id,
          input,
        },
        update(cache, { data }) {
          if (!data?.updateTransaction) return;
          const updatedTransaction = getFragmentData(
            TransactionFieldsFragmentDoc,
            data.updateTransaction
          );
          const cacheId = cache.identify({
            __typename: 'Transaction',
            id: transaction.id,
          });

          if (!cacheId) return;
          cache.writeFragment({
            id: cacheId,
            fragment: TransactionFieldsFragmentDoc,
            fragmentName: 'TransactionFields',
            data: updatedTransaction as unknown as TransactionFieldsFragment,
          });
        },
      });

      if (result.data?.updateTransaction) {
        snackbar.success(intl.formatMessage({ id: 'transactions.view.editSuccess' }));
        setIsEditing(false);
        const updatedTransaction = getFragmentData(
          TransactionFieldsFragmentDoc,
          result.data.updateTransaction
        );

        return updatedTransaction;
      }

      return null;
    } catch {
      snackbar.error(intl.formatMessage({ id: 'errors.server.detailGeneric' }));

      return null;
    }
  }, [tagIds, reason, transaction, updateTransaction, intl]);

  return {
    isEditing,
    tagIds,
    reason,
    loading,
    setTagIds,
    setReason,
    startEdit,
    cancelEdit,
    save,
  };
}
