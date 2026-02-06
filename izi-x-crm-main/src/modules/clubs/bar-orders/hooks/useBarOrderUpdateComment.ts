import { useMutation, useApolloClient } from '@apollo/client/react';
import { useIntl } from 'react-intl';
import {
  UpdateOrderItemCommentDocument,
  GetPlayerProductOrdersDocument,
  BarOrderPlayerProductFieldsFragmentDoc,
  type UpdateOrderItemCommentMutation,
  type UpdateOrderItemCommentMutationVariables,
  type GetPlayerProductOrdersQueryVariables,
  type PlayerProductOrderStatus,
  type BarOrderPlayerProductFieldsFragment,
  OrderItemType,
} from '@graphql/generated/graphql';
import { makeFragmentData } from '@graphql/generated/fragment-masking';
import { useSnackbar } from '@/src/components';
import { useContext, useMemo } from 'react';
import { ClubContext } from '@/src/pages/crm/hooks';
import { UNKNOWN_GUEST_VALUE } from '@/src/components';

export interface UseBarOrderUpdateCommentParams {
  clubId?: string;
  currentPage?: number;
  pageSize?: number;
  filters?: {
    status?: PlayerProductOrderStatus[];
    playerId?: string | null;
    dateFrom?: string | null;
    dateTo?: string | null;
    search?: string;
  };
}
export function useBarOrderUpdateComment(params: UseBarOrderUpdateCommentParams = {}) {
  const snackbar = useSnackbar();
  const intl = useIntl();
  const apolloClient = useApolloClient();
  const clubContext = useContext(ClubContext);
  const clubId = params.clubId ?? clubContext?.clubId;
  const refetchQueries = useMemo(() => {
    if (!clubId || !params.currentPage || !params.pageSize) {
      return [];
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
      return params.filters.status.map((status) => ({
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
        } satisfies GetPlayerProductOrdersQueryVariables,
      }));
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
        } satisfies GetPlayerProductOrdersQueryVariables,
      },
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
  const [updateCommentMutation, { loading }] = useMutation<
    UpdateOrderItemCommentMutation,
    UpdateOrderItemCommentMutationVariables
  >(UpdateOrderItemCommentDocument, {
    refetchQueries,
    awaitRefetchQueries: true,
  });
  const submit = async (
    itemId: string,
    itemType: OrderItemType,
    comment: string | null,
    options?: { skipSnackbar?: boolean }
  ) => {
    const normalizedComment = comment && comment.trim().length > 0 ? comment.trim() : null;
    let optimisticProduct: BarOrderPlayerProductFieldsFragment | null = null;

    if (itemType === OrderItemType.Product) {
      try {
        const cacheId = apolloClient.cache.identify({
          __typename: 'PlayerProduct',
          id: itemId,
        });

        if (cacheId) {
          optimisticProduct = apolloClient.cache.readFragment<BarOrderPlayerProductFieldsFragment>({
            id: cacheId,
            fragment: BarOrderPlayerProductFieldsFragmentDoc,
            fragmentName: 'BarOrderPlayerProductFields',
          });
        }
      } catch {
        // Cache read failed, skip optimistic response
      }
    }

    await updateCommentMutation({
      variables: {
        input: {
          itemId,
          itemType,
          comment: normalizedComment,
        },
      },
      optimisticResponse:
        itemType === OrderItemType.Product && optimisticProduct
          ? ({
              updateOrderItemComment: {
                __typename: 'UpdateOrderItemCommentPayload',
                product: makeFragmentData(
                  {
                    ...optimisticProduct,
                    comment: normalizedComment,
                  },
                  BarOrderPlayerProductFieldsFragmentDoc
                ),
              },
            } satisfies UpdateOrderItemCommentMutation)
          : undefined,
      update(cache, { data }) {
        if (itemType !== OrderItemType.Product || !data?.updateOrderItemComment?.product) {
          return;
        }

        const cacheId = cache.identify({
          __typename: 'PlayerProduct',
          id: itemId,
        });

        if (!cacheId) return;
        const currentProduct = cache.readFragment<BarOrderPlayerProductFieldsFragment>({
          id: cacheId,
          fragment: BarOrderPlayerProductFieldsFragmentDoc,
          fragmentName: 'BarOrderPlayerProductFields',
        });

        if (!currentProduct) return;
        const updatedProduct: BarOrderPlayerProductFieldsFragment = {
          ...currentProduct,
          comment: normalizedComment,
        };

        cache.writeFragment({
          id: cacheId,
          fragment: BarOrderPlayerProductFieldsFragmentDoc,
          fragmentName: 'BarOrderPlayerProductFields',
          data: updatedProduct,
        });
      },
    });
    if (!options?.skipSnackbar) {
      snackbar.success(intl.formatMessage({ id: 'barOrders.success.commentUpdated' }));
    }
  };

  return {
    loading,
    submit,
  };
}
