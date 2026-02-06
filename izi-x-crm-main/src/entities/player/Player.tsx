import React from 'react';
import type { FC } from 'react';
import { useCurrentEntity } from '@/src/core';
import { EntityType } from '../types';
import { PlayerView } from './views/PlayerView';
import type { ClubPlayerListFieldsFragment } from '@graphql/generated/graphql';
import { useCurrentClub } from '@/src/pages/crm/hooks';
import { useQuery, skipToken } from '@apollo/client/react';
import {
  GetClubPlayerDocument,
  ClubPlayerListFieldsFragmentDoc,
  type GetClubPlayerQuery,
  type GetClubPlayerQueryVariables,
} from '@graphql/generated/graphql';
import { useFragment as getFragmentData } from '@graphql/generated/fragment-masking';

export const Player: FC = () => {
  const initialPlayer = useCurrentEntity(EntityType.PLAYER) as ClubPlayerListFieldsFragment | null;
  let clubCtx: ReturnType<typeof useCurrentClub> | null = null;

  try {
    clubCtx = useCurrentClub();
  } catch {
    clubCtx = null;
  }

  const { data: playerData } = useQuery<GetClubPlayerQuery, GetClubPlayerQueryVariables>(
    GetClubPlayerDocument,
    initialPlayer && clubCtx
      ? {
          variables: {
            clubId: initialPlayer.clubId,
            playerId: initialPlayer.playerId,
            playerFilter: { playerIds: [initialPlayer.playerId] },
          },
          fetchPolicy: 'cache-and-network',
        }
      : skipToken
  );
  const player = playerData?.clubPlayer
    ? getFragmentData(ClubPlayerListFieldsFragmentDoc, playerData.clubPlayer)
    : initialPlayer;

  if (!player) {
    return null;
  }

  return <PlayerView player={player} />;
};
