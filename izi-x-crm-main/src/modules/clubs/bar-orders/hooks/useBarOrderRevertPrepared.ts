import { useMutation } from '@apollo/client/react';
import { useIntl } from 'react-intl';
import {
  RevertPlayerProductPreparedDocument,
  GetPlayerProductOrdersDocument,
  GetOrdersDocument,
  type RevertPlayerProductPreparedMutation,
  type RevertPlayerProductPreparedMutationVariables,
  type GetPlayerProductOrdersQueryVariables,
} from '@graphql/generated/graphql';
import { useSnackbar } from '@/src/components';
import { useContext, useMemo } from 'react';
import { ClubContext } from '@/src/pages/crm/hooks';
import { UNKNOWN_GUEST_VALUE } from '@/src/components';
import type { UseBarOrderDeliverParams } from './useBarOrderDeliver';

export function useBarOrderRevertPrepared(params: UseBarOrderDeliverParams = {}) {
  const snackbar = useSnackbar();
  const intl = useIntl();
  const clubContext = useContext(ClubContext);
  const clubId = params.clubId ?? clubContext?.clubId;
  const refetchQueries = useMemo(() => {
    if (!clubId) return [];
    if (!params.currentPage || !params.pageSize) {
      return [GetPlayerProductOrdersDocument, GetOrdersDocument];
    }

    const playerId = params.filters?.playerId ?? null;
    const playerFilter =
      playerId === UNKNOWN_GUEST_VALUE
        ? { hasPhone: false }
        : playerId
          ? { playerIds: [playerId] }
          : undefined;
    const offset = (params.currentPage - 1) * params.pageSize;

    if (params.filters?.status && params.filters.status.length > 0) {
      return [
        ...params.filters.status.map((status) => ({
          query: GetPlayerProductOrdersDocument,
          variables: {
            filters: {
              clubId,
              status: [status],
              players: playerFilter,
              ...(params.filters?.dateFrom &&
                params.filters?.dateTo && {
                  dateRange: {
                    from: params.filters.dateFrom,
                    to: params.filters.dateTo,
                  },
                }),
              ...(params.filters?.search &&
                params.filters.search.trim().length >= 2 && {
                  search: params.filters.search.trim(),
                }),
            },
            limit: params.pageSize,
            offset,
          } as GetPlayerProductOrdersQueryVariables,
        })),
        GetOrdersDocument,
      ];
    }

    return [
      {
        query: GetPlayerProductOrdersDocument,
        variables: {
          filters: {
            clubId,
            ...(params.filters?.status &&
              params.filters.status.length > 0 && { status: params.filters.status }),
            players: playerFilter,
            ...(params.filters?.dateFrom &&
              params.filters?.dateTo && {
                dateRange: {
                  from: params.filters.dateFrom,
                  to: params.filters.dateTo,
                },
              }),
            ...(params.filters?.search &&
              params.filters.search.trim().length >= 2 && {
                search: params.filters.search.trim(),
              }),
          },
          limit: params.pageSize,
          offset,
        } as GetPlayerProductOrdersQueryVariables,
      },
      GetOrdersDocument,
    ];
  }, [
    clubId,
    params.currentPage,
    params.pageSize,
    params.filters?.status,
    params.filters?.playerId,
    params.filters?.dateFrom,
    params.filters?.dateTo,
    params.filters?.search,
  ]);
  const [revertPreparedMutation, { loading }] = useMutation<
    RevertPlayerProductPreparedMutation,
    RevertPlayerProductPreparedMutationVariables
  >(RevertPlayerProductPreparedDocument, {
    refetchQueries,
    awaitRefetchQueries: true,
  });
  const submit = async (
    playerProductId: string,
    options?: { productName?: string; skipSnackbar?: boolean }
  ) => {
    await revertPreparedMutation({
      variables: {
        input: {
          playerProductId,
        },
      },
    });
    if (!options?.skipSnackbar) {
      if (options?.productName) {
        snackbar.success(
          intl.formatMessage(
            { id: 'barOrders.success.revertPreparedWithName' },
            { name: options.productName }
          )
        );
      } else {
        snackbar.success(intl.formatMessage({ id: 'barOrders.success.revertPrepared' }));
      }
    }
  };

  return {
    loading,
    submit,
  };
}
