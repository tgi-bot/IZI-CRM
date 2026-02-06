import { useState, useCallback, useEffect } from 'react';
import { useQuery } from '@apollo/client/react';
import {
  GetClubPlayersDocument,
  ClubPlayerListFieldsFragmentDoc,
  type PlayerFilter,
} from '@graphql/generated/graphql';
import { useFragment as getFragmentData } from '@graphql/generated/fragment-masking';
import { usePlayerGroupSelectLazyLoad } from '@/src/components';
import { useListController, useDebounce } from '@/src/hooks';

const DEFAULT_LIMIT = 50;

export interface UsePlayerListParams {
  clubId: string;
  isDeleted: boolean;
}
export function usePlayerList({ clubId, isDeleted }: UsePlayerListParams) {
  const [search, setSearch] = useState('');
  const [groupIds, setGroupIds] = useState<string[]>([]);
  const [registeredAtFrom, setRegisteredAtFrom] = useState<string | null>(null);
  const [registeredAtTo, setRegisteredAtTo] = useState<string | null>(null);
  const [lastVisitAtFrom, setLastVisitAtFrom] = useState<string | null>(null);
  const [lastVisitAtTo, setLastVisitAtTo] = useState<string | null>(null);
  const [gamingBalanceFrom, setGamingBalanceFrom] = useState<number | null>(null);
  const [gamingBalanceTo, setGamingBalanceTo] = useState<number | null>(null);
  const [bonusBalanceFrom, setBonusBalanceFrom] = useState<number | null>(null);
  const [bonusBalanceTo, setBonusBalanceTo] = useState<number | null>(null);
  const [totalPlayTimeMinutesFrom, setTotalPlayTimeMinutesFrom] = useState<number | null>(null);
  const [totalPlayTimeMinutesTo, setTotalPlayTimeMinutesTo] = useState<number | null>(null);
  const [totalSpentFrom, setTotalSpentFrom] = useState<number | null>(null);
  const [totalSpentTo, setTotalSpentTo] = useState<number | null>(null);
  const [playerIds, setPlayerIds] = useState<string[]>([]);
  const debouncedSearch = useDebounce(search, 300);
  const debouncedGamingBalanceFrom = useDebounce(gamingBalanceFrom, 300);
  const debouncedGamingBalanceTo = useDebounce(gamingBalanceTo, 300);
  const debouncedBonusBalanceFrom = useDebounce(bonusBalanceFrom, 300);
  const debouncedBonusBalanceTo = useDebounce(bonusBalanceTo, 300);
  const debouncedTotalPlayTimeMinutesFrom = useDebounce(totalPlayTimeMinutesFrom, 300);
  const debouncedTotalPlayTimeMinutesTo = useDebounce(totalPlayTimeMinutesTo, 300);
  const debouncedTotalSpentFrom = useDebounce(totalSpentFrom, 300);
  const debouncedTotalSpentTo = useDebounce(totalSpentTo, 300);
  const ctrl = useListController({
    defaultPageSize: DEFAULT_LIMIT,
    makeKey: () =>
      JSON.stringify({
        clubId,
        search: debouncedSearch.trim(),
        groupIds: groupIds.sort().join(','),
        registeredAtFrom,
        registeredAtTo,
        lastVisitAtFrom,
        lastVisitAtTo,
        debouncedGamingBalanceFrom,
        debouncedGamingBalanceTo,
        debouncedBonusBalanceFrom,
        debouncedBonusBalanceTo,
        debouncedTotalPlayTimeMinutesFrom,
        debouncedTotalPlayTimeMinutesTo,
        debouncedTotalSpentFrom,
        debouncedTotalSpentTo,
        isDeleted,
        playerIds: playerIds.sort().join(','),
      }),
  });

  const playerFilter: PlayerFilter = {};

  if (playerIds.length > 0) {
    playerFilter.playerIds = playerIds;
  }

  const filters = {
    clubId,
    ...(debouncedSearch.trim().length >= 2 && { search: debouncedSearch.trim() }),
    ...(groupIds.length > 0 && { groupIds }),
    ...(registeredAtFrom &&
      registeredAtTo && {
        registeredAt: {
          from: registeredAtFrom,
          to: registeredAtTo,
        },
      }),
    ...(lastVisitAtFrom &&
      lastVisitAtTo && {
        lastVisitAt: {
          from: lastVisitAtFrom,
          to: lastVisitAtTo,
        },
      }),
    ...((debouncedGamingBalanceFrom !== null || debouncedGamingBalanceTo !== null) && {
      gamingBalance: {
        ...(debouncedGamingBalanceFrom !== null && { from: debouncedGamingBalanceFrom }),
        ...(debouncedGamingBalanceTo !== null && { to: debouncedGamingBalanceTo }),
      },
    }),
    ...((debouncedBonusBalanceFrom !== null || debouncedBonusBalanceTo !== null) && {
      bonusBalance: {
        ...(debouncedBonusBalanceFrom !== null && { from: debouncedBonusBalanceFrom }),
        ...(debouncedBonusBalanceTo !== null && { to: debouncedBonusBalanceTo }),
      },
    }),
    ...((debouncedTotalPlayTimeMinutesFrom !== null ||
      debouncedTotalPlayTimeMinutesTo !== null) && {
      totalPlayTimeMinutes: {
        ...(debouncedTotalPlayTimeMinutesFrom !== null && {
          from: debouncedTotalPlayTimeMinutesFrom,
        }),
        ...(debouncedTotalPlayTimeMinutesTo !== null && {
          to: debouncedTotalPlayTimeMinutesTo,
        }),
      },
    }),
    ...((debouncedTotalSpentFrom !== null || debouncedTotalSpentTo !== null) && {
      totalSpent: {
        ...(debouncedTotalSpentFrom !== null && { from: debouncedTotalSpentFrom }),
        ...(debouncedTotalSpentTo !== null && { to: debouncedTotalSpentTo }),
      },
    }),
    isDeleted: isDeleted || false,
    ...(Object.keys(playerFilter).length > 0 && { players: playerFilter }),
  };

  const { data, loading } = useQuery(GetClubPlayersDocument, {
    variables: {
      filters,
      limit: ctrl.pageSize,
      offset: ctrl.offset,
    },
  });

  const players =
    data?.clubPlayers?.items?.map((x) => getFragmentData(ClubPlayerListFieldsFragmentDoc, x)) ?? [];

  const totalCount = data?.clubPlayers?.totalCount ?? 0;

  useEffect(() => {
    ctrl.clampPageToTotal({ totalCount, loading });
  }, [totalCount, loading, ctrl.page, ctrl.offset]);
  const groupsLazyLoad = usePlayerGroupSelectLazyLoad({ isDeleted: false });
  const handleResetFilters = useCallback(() => {
    setSearch('');
    setGroupIds([]);
    setRegisteredAtFrom(null);
    setRegisteredAtTo(null);
    setLastVisitAtFrom(null);
    setLastVisitAtTo(null);
    setGamingBalanceFrom(null);
    setGamingBalanceTo(null);
    setBonusBalanceFrom(null);
    setBonusBalanceTo(null);
    setTotalPlayTimeMinutesFrom(null);
    setTotalPlayTimeMinutesTo(null);
    setTotalSpentFrom(null);
    setTotalSpentTo(null);
    setPlayerIds([]);
  }, []);

  return {
    players,
    totalCount,
    loading,
    page: ctrl.page,
    pageSize: ctrl.pageSize,
    onPageChange: ctrl.setPage,
    onPageSizeChange: ctrl.setPageSize,
    loadGroupsPage: groupsLazyLoad.loadPage,
    loadGroupOne: groupsLazyLoad.loadOne,
    filters: {
      search: { value: search, onChange: setSearch },
      groupIds: { value: groupIds, onChange: setGroupIds },
      registeredAtFrom: { value: registeredAtFrom, onChange: setRegisteredAtFrom },
      registeredAtTo: { value: registeredAtTo, onChange: setRegisteredAtTo },
      lastVisitAtFrom: { value: lastVisitAtFrom, onChange: setLastVisitAtFrom },
      lastVisitAtTo: { value: lastVisitAtTo, onChange: setLastVisitAtTo },
      gamingBalanceFrom: {
        value: gamingBalanceFrom,
        onChange: (value: number | undefined) => setGamingBalanceFrom(value ?? null),
      },
      gamingBalanceTo: {
        value: gamingBalanceTo,
        onChange: (value: number | undefined) => setGamingBalanceTo(value ?? null),
      },
      bonusBalanceFrom: {
        value: bonusBalanceFrom,
        onChange: (value: number | undefined) => setBonusBalanceFrom(value ?? null),
      },
      bonusBalanceTo: {
        value: bonusBalanceTo,
        onChange: (value: number | undefined) => setBonusBalanceTo(value ?? null),
      },
      totalPlayTimeMinutesFrom: {
        value: totalPlayTimeMinutesFrom,
        onChange: (value: number | undefined) => setTotalPlayTimeMinutesFrom(value ?? null),
      },
      totalPlayTimeMinutesTo: {
        value: totalPlayTimeMinutesTo,
        onChange: (value: number | undefined) => setTotalPlayTimeMinutesTo(value ?? null),
      },
      totalSpentFrom: {
        value: totalSpentFrom,
        onChange: (value: number | undefined) => setTotalSpentFrom(value ?? null),
      },
      totalSpentTo: {
        value: totalSpentTo,
        onChange: (value: number | undefined) => setTotalSpentTo(value ?? null),
      },
      playerIds: { value: playerIds, onChange: setPlayerIds },
      onReset: handleResetFilters,
    },
  };
}
