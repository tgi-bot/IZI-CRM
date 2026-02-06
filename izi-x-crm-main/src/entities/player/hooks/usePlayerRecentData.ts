import { useMemo } from 'react';
import { useQuery } from '@apollo/client/react';
import {
  GetClubPlayerDocument,
  TransactionFieldsFragmentDoc,
  OrderListItemFragmentDoc,
  PlayerTariffListItemFragmentDoc,
  PlayerProductListItemFragmentDoc,
  PlayerComboListItemFragmentDoc,
  PlayerProductOrderFieldsFragmentDoc,
  SessionFieldsFragmentDoc,
  type GetClubPlayerQuery,
  type GetClubPlayerQueryVariables,
  type ClubPlayerListFieldsFragment,
} from '@graphql/generated/graphql';
import { useFragment as getFragmentData } from '@graphql/generated/fragment-masking';
import { UNKNOWN_GUEST_VALUE } from '@/src/components';

export function usePlayerRecentData(player: ClubPlayerListFieldsFragment) {
  const { data, loading } = useQuery<GetClubPlayerQuery, GetClubPlayerQueryVariables>(
    GetClubPlayerDocument,
    {
      variables: {
        clubId: player.clubId,
        playerId: player.playerId,
        playerFilter:
          player.playerId === UNKNOWN_GUEST_VALUE
            ? { hasPhone: false }
            : { playerIds: [player.playerId] },
      },
      fetchPolicy: 'cache-and-network',
      errorPolicy: 'all',
      skip: !player.clubId || !player.playerId,
    }
  );
  const recentTransactions = useMemo(
    () =>
      data?.recentTransactions?.items?.map((item) =>
        getFragmentData(TransactionFieldsFragmentDoc, item)
      ) ?? [],
    [data?.recentTransactions?.items]
  );
  const recentOrders = useMemo(
    () =>
      data?.recentOrders?.items?.map((item) => getFragmentData(OrderListItemFragmentDoc, item)) ??
      [],
    [data?.recentOrders?.items]
  );
  const recentPlayerTariffs = useMemo(
    () =>
      data?.recentPlayerTariffs?.items?.map((item) =>
        getFragmentData(PlayerTariffListItemFragmentDoc, item)
      ) ?? [],
    [data?.recentPlayerTariffs?.items]
  );
  const recentPlayerProducts = useMemo(
    () =>
      data?.recentPlayerProducts?.items?.map((item) =>
        getFragmentData(PlayerProductListItemFragmentDoc, item)
      ) ?? [],
    [data?.recentPlayerProducts?.items]
  );
  const recentPlayerCombos = useMemo(
    () =>
      data?.recentPlayerCombos?.items?.map((item) =>
        getFragmentData(PlayerComboListItemFragmentDoc, item)
      ) ?? [],
    [data?.recentPlayerCombos?.items]
  );
  const recentPlayerProductOrders = useMemo(
    () =>
      data?.recentPlayerProductOrders?.items?.map((item) =>
        getFragmentData(PlayerProductOrderFieldsFragmentDoc, item)
      ) ?? [],
    [data?.recentPlayerProductOrders?.items]
  );
  const recentSessions = useMemo(
    () =>
      data?.recentSessions?.items?.map((item) => getFragmentData(SessionFieldsFragmentDoc, item)) ??
      [],
    [data?.recentSessions?.items]
  );

  return {
    recentTransactions,
    recentOrders,
    recentPlayerTariffs,
    recentPlayerProducts,
    recentPlayerCombos,
    recentPlayerProductOrders,
    recentSessions,
    loading,
  };
}
