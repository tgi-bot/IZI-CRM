import { useCallback, useState } from 'react';
import { useApolloClient, useMutation } from '@apollo/client/react';
import { useIntl } from 'react-intl';
import {
  DeleteDeviceHoldDocument,
  type DeleteDeviceHoldMutation,
  type DeleteDeviceHoldMutationVariables,
} from '@graphql/generated/graphql';
import { useSnackbar } from '@/src/components';
import type { MessageKey } from '@/src/generated/messages';

export function useDeviceHoldDelete() {
  const snackbar = useSnackbar();
  const intl = useIntl();
  const apolloClient = useApolloClient();
  const t = (id: MessageKey) => intl.formatMessage({ id });

  const [loading, setLoading] = useState(false);
  const [isRefetching, setIsRefetching] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const [deleteHoldMutation] = useMutation<
    DeleteDeviceHoldMutation,
    DeleteDeviceHoldMutationVariables
  >(DeleteDeviceHoldDocument);

  const deleteHold = useCallback(
    async (id: string) => {
      setLoading(true);
      setError(null);
      try {
        const result = await deleteHoldMutation({
          variables: {
            id,
          },
        });

        if (result.error) {
          const errorMsg = result.error.message || t('controlCenter.errors.failed.deleteHold');

          snackbar.error(errorMsg);
          throw new Error(errorMsg);
        }

        setIsRefetching(true);
        try {
          await apolloClient.refetchQueries({
            include: ['GetDeviceHolds', 'GetSessionsForTimeline'],
          });
        } finally {
          setIsRefetching(false);
        }

        return result.data?.deleteDeviceHold?.success ?? false;
      } catch (err) {
        const errorMsg =
          err instanceof Error ? err.message : t('controlCenter.errors.failed.deleteHold');
        const e = new Error(errorMsg);

        setError(e);
        snackbar.error(errorMsg);
        throw e;
      } finally {
        setLoading(false);
      }
    },
    [apolloClient, deleteHoldMutation, snackbar, t]
  );

  return {
    deleteHold,
    loading: loading || isRefetching,
    error,
  };
}
