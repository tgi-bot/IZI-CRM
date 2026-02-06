import { useEffect, useState } from 'react';
import { useQuery } from '@apollo/client/react';
import { useFragment as getFragmentData } from '@graphql/generated/fragment-masking';
import { useListController } from '@/src/hooks';
import { useCurrentClub } from '@/src/pages/crm/hooks';
import {
  GetSessionsDocument,
  SessionFieldsFragmentDoc,
  type SessionFieldsFragment,
  type SessionStatus,
  type PlayerFilter,
} from '@graphql/generated/graphql';
import { UNKNOWN_GUEST_VALUE } from '@/src/components';

const DEFAULT_LIMIT = 50;

export function useSessionList() {
  const { clubId } = useCurrentClub();
  const [status, setStatus] = useState<SessionStatus | null>(null);
  const [dateFrom, setDateFrom] = useState<string | null>(null);
  const [dateTo, setDateTo] = useState<string | null>(null);
  const [playerId, setPlayerId] = useState<string | null>(null);
  const [deviceIds, setDeviceIds] = useState<string[]>([]);
  const handleStatusChange = (value: SessionStatus | null) => setStatus(value);
  const handleDateFromChange = (value: string | null) => setDateFrom(value);
  const handleDateToChange = (value: string | null) => setDateTo(value);
  const handlePlayerIdChange = (value: string | null) => setPlayerId(value);
  const handleDeviceIdsChange = (value: string[] | null) => setDeviceIds(value ?? []);
  const handleResetFilters = () => {
    setStatus(null);
    setDateFrom(null);
    setDateTo(null);
    setPlayerId(null);
    setDeviceIds([]);
  };

  const ctrl = useListController({
    defaultPageSize: DEFAULT_LIMIT,
    makeKey: () =>
      JSON.stringify({
        clubId,
        status,
        dateFrom,
        dateTo,
        playerId,
        deviceIds: deviceIds.sort().join(','),
      }),
  });

  const playerFilter: PlayerFilter | undefined =
    playerId === UNKNOWN_GUEST_VALUE
      ? { hasPhone: false }
      : playerId
        ? { playerIds: [playerId] }
        : undefined;

  const { data, loading } = useQuery(GetSessionsDocument, {
    variables: {
      filters: {
        clubId,
        ...(status && { status }),
        ...(playerId && { players: playerFilter }),
        ...(deviceIds.length > 0 && { deviceIds }),
        ...(dateFrom && dateTo && { dateRange: { from: dateFrom, to: dateTo } }),
      },
      limit: ctrl.pageSize,
      offset: ctrl.offset,
    },
  });

  const sessions: SessionFieldsFragment[] =
    data?.sessions?.items?.map((x) => getFragmentData(SessionFieldsFragmentDoc, x)) ?? [];

  const totalCount = data?.sessions?.totalCount ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / ctrl.pageSize));

  useEffect(() => {
    ctrl.clampPageToTotal({ totalCount, loading });
  }, [totalCount, loading, ctrl.page, ctrl.offset]);

  return {
    sessions,
    totalCount,
    loading,
    pagination: {
      page: ctrl.page,
      limit: ctrl.pageSize,
      totalPages,
      total: totalCount,
      hasMore: ctrl.page < totalPages,
    },
    onPageChange: ctrl.setPage,
    onPageSizeChange: ctrl.setPageSize,
    filters: {
      status: {
        value: status,
        onChange: handleStatusChange,
      },
      dateFrom: {
        value: dateFrom,
        onChange: handleDateFromChange,
      },
      dateTo: {
        value: dateTo,
        onChange: handleDateToChange,
      },
      playerId: {
        value: playerId,
        onChange: handlePlayerIdChange,
      },
      deviceIds: {
        value: deviceIds,
        onChange: handleDeviceIdsChange,
      },
      onReset: handleResetFilters,
    },
  };
}
