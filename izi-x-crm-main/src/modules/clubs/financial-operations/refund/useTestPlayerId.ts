import { useLazyQuery } from '@apollo/client/react';
import { GetClubPlayersDocument } from '@graphql/generated/graphql';
import { useCallback, useEffect, useState } from 'react';
import { TEST_CLIENT_PHONE } from './mockRefundTransactions';

/**
 * В dev-режиме находит игрока с телефоном +1 (111) 111-11-11 и возвращает его playerId.
 * Используется для показа тестовых транзакций.
 */
export function useTestPlayerId(clubId: string | undefined): string | null {
  const [fetchPlayers, { data }] = useLazyQuery(GetClubPlayersDocument);
  const [playerId, setPlayerId] = useState<string | null>(null);

  useEffect(() => {
    if (!import.meta.env.DEV || !clubId) {
      setPlayerId(null);
      return;
    }
    void fetchPlayers({
      variables: {
        filters: { clubId, search: TEST_CLIENT_PHONE },
        limit: 5,
        offset: 0,
      },
    });
  }, [clubId, fetchPlayers]);

  useEffect(() => {
    if (!data?.clubPlayers?.items?.length) {
      setPlayerId(null);
      return;
    }
    for (const cp of data.clubPlayers.items) {
      const phone = cp?.player?.phone;
      const digits = phone ? String(phone).replace(/\D/g, '') : '';
      if (digits && digits.includes(TEST_CLIENT_PHONE)) {
        setPlayerId(cp.playerId);
        return;
      }
    }
    setPlayerId(null);
  }, [data]);

  return import.meta.env.DEV ? playerId : null;
}
