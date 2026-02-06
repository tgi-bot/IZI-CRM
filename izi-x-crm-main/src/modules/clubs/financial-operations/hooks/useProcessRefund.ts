import { useCallback } from 'react';
import { useMutation, useApolloClient } from '@apollo/client/react';
import {
  RefundTransactionDocument,
  type RefundTransactionMutation,
  type RefundTransactionMutationVariables,
} from '@graphql/generated/graphql';
import { useSnackbar } from '@/src/components';
import { getErrorMessage } from '@/src/core/errors';
import { useIntl } from 'react-intl';
import type { RefundModalSubmitData } from '../components/RefundModal';

export function useProcessRefund(clubId: string | null) {
  const intl = useIntl();
  const snackbar = useSnackbar();
  const apolloClient = useApolloClient();

  const [mutate, { loading }] = useMutation<
    RefundTransactionMutation,
    RefundTransactionMutationVariables
  >(RefundTransactionDocument);

  const processRefund = useCallback(
    async (data: RefundModalSubmitData): Promise<boolean> => {
      if (!clubId) return false;

      const amountMajor = data.amountMajor ?? undefined;
      const reason = data.reason?.trim() || undefined;
      const tagIds = data.tagIds?.length ? data.tagIds : undefined;

      try {
        await mutate({
          variables: {
            input: {
              clubId,
              originalTransactionId: data.transactionId,
              ...(amountMajor !== undefined && amountMajor > 0 && { amount: { major: amountMajor } }),
              ...(reason && { reason }),
              ...(tagIds && { tagIds }),
            },
          },
        });

        await apolloClient.refetchQueries({ include: 'active' });
        snackbar.success(intl.formatMessage({ id: 'financialOperations.modal.success.refund' }));
        return true;
      } catch (error) {
        snackbar.error(getErrorMessage(intl, error));
        return false;
      }
    },
    [clubId, mutate, apolloClient, snackbar, intl]
  );

  return { processRefund, isLoading: loading };
}
