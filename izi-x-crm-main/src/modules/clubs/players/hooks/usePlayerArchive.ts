import { useMutation } from '@apollo/client/react';
import {
  DeleteClubPlayerDocument,
  RestoreClubPlayerDocument,
  type ClubPlayerListFieldsFragment,
} from '@graphql/generated/graphql';
import { useArchive } from '@/src/hooks';

export interface UsePlayerArchiveParams {
  isDeleted: boolean;
}
export function usePlayerArchive(params: UsePlayerArchiveParams) {
  const [deleteClubPlayer] = useMutation(DeleteClubPlayerDocument, {
    refetchQueries: ['GetClubPlayers'],
    awaitRefetchQueries: true,
  });

  const [restoreClubPlayer] = useMutation(RestoreClubPlayerDocument, {
    refetchQueries: ['GetClubPlayers'],
    awaitRefetchQueries: true,
  });

  const archive = useArchive<ClubPlayerListFieldsFragment>({
    getId: (player) => player.playerId,
    archive: (player) =>
      deleteClubPlayer({ variables: { clubId: player.clubId, playerId: player.playerId } }),
    restore: (player) =>
      restoreClubPlayer({ variables: { clubId: player.clubId, playerId: player.playerId } }),
  });

  const toggleArchive = (player: ClubPlayerListFieldsFragment) => {
    return params.isDeleted ? archive.restore(player) : archive.archive(player);
  };

  return {
    toggleArchive,
    archivingPlayerId: archive.loadingItemId,
  };
}
