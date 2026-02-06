import { useCallback, useMemo, useState } from 'react';
import { useMutation } from '@apollo/client/react';
import { useIntl } from 'react-intl';
import {
  UpdateClubPlayerDocument,
  AssignPlayersToGroupsDocument,
  RemovePlayersFromGroupsDocument,
  GetClubPlayerDocument,
  ClubPlayerListFieldsFragmentDoc,
  PlayerGroupFieldsForPlayersFragmentDoc,
  type UpdateClubPlayerMutation,
  type UpdateClubPlayerMutationVariables,
  type AssignPlayersToGroupsMutation,
  type AssignPlayersToGroupsMutationVariables,
  type RemovePlayersFromGroupsMutation,
  type RemovePlayersFromGroupsMutationVariables,
  type ClubPlayerListFieldsFragment,
  type GetClubPlayerQuery,
  type GetClubPlayerQueryVariables,
} from '@graphql/generated/graphql';
import { useFragment as getFragmentData } from '@graphql/generated/fragment-masking';
import { useSnackbar } from '@/src/components';
import { PlayerFieldsFragmentDoc } from '@graphql/generated/graphql';
import { UNKNOWN_GUEST_VALUE } from '@/src/components';
import { formatPlayerNameText } from '@/src/components';

export function usePlayerEdit(player: ClubPlayerListFieldsFragment) {
  const snackbar = useSnackbar();
  const intl = useIntl();
  const playerListData = player;
  const [isEditing, setIsEditing] = useState(false);
  const [notes, setNotes] = useState<string>(playerListData.notes || '');
  const refetchQueries = useMemo(() => {
    return ['GetClubPlayers'];
  }, []);
  const [updateClubPlayer, { loading: updateLoading }] = useMutation<
    UpdateClubPlayerMutation,
    UpdateClubPlayerMutationVariables
  >(UpdateClubPlayerDocument, {
    refetchQueries,
    awaitRefetchQueries: true,
  });
  const [assignGroupsMutation, { loading: assignLoading }] = useMutation<
    AssignPlayersToGroupsMutation,
    AssignPlayersToGroupsMutationVariables
  >(AssignPlayersToGroupsDocument, {
    refetchQueries,
    awaitRefetchQueries: true,
  });
  const [removeGroupsMutation, { loading: removeLoading }] = useMutation<
    RemovePlayersFromGroupsMutation,
    RemovePlayersFromGroupsMutationVariables
  >(RemovePlayersFromGroupsDocument, {
    refetchQueries,
    awaitRefetchQueries: true,
  });
  const loading = updateLoading || assignLoading || removeLoading;
  const startEdit = useCallback(() => {
    setNotes(playerListData.notes || '');
    setIsEditing(true);
  }, [playerListData]);
  const cancelEdit = useCallback(() => {
    setNotes(playerListData.notes || '');
    setIsEditing(false);
  }, [playerListData]);
  const save = useCallback(
    async (selectedGroupIds: string[]): Promise<ClubPlayerListFieldsFragment | null> => {
      try {
        const currentGroupIds = playerListData.groups.map((g) => {
          const groupData = getFragmentData(PlayerGroupFieldsForPlayersFragmentDoc, g);

          return groupData.id;
        });
        const toAdd = selectedGroupIds.filter((id) => !currentGroupIds.includes(id));
        const toRemove = currentGroupIds.filter((id) => !selectedGroupIds.includes(id));
        const mutations: Promise<unknown>[] = [];
        const notesInput: {
          notes?: string | null;
        } = {};

        if (notes.trim()) {
          notesInput.notes = notes.trim();
        } else {
          notesInput.notes = null;
        }

        mutations.push(
          updateClubPlayer({
            variables: {
              clubId: playerListData.clubId,
              playerId: playerListData.playerId,
              input: notesInput,
            },
            update(cache, { data }) {
              if (!data?.updateClubPlayer) return;
              const updatedPlayer = getFragmentData(
                ClubPlayerListFieldsFragmentDoc,
                data.updateClubPlayer
              );
              const cacheId = cache.identify({
                __typename: 'ClubPlayer',
                playerId: playerListData.playerId,
                clubId: playerListData.clubId,
              });

              if (!cacheId) return;
              cache.writeFragment({
                id: cacheId,
                fragment: ClubPlayerListFieldsFragmentDoc,
                fragmentName: 'ClubPlayerListFields',
                data: updatedPlayer as unknown as ClubPlayerListFieldsFragment,
              });
              cache.writeQuery<GetClubPlayerQuery, GetClubPlayerQueryVariables>({
                query: GetClubPlayerDocument,
                variables: {
                  clubId: playerListData.clubId,
                  playerId: playerListData.playerId,
                  playerFilter:
                    playerListData.playerId === UNKNOWN_GUEST_VALUE
                      ? { hasPhone: false }
                      : playerListData.playerId
                        ? { playerIds: [playerListData.playerId] }
                        : undefined,
                },
                data: {
                  clubPlayer: data.updateClubPlayer,
                  recentTransactions: undefined,
                  recentOrders: undefined,
                  recentPlayerTariffs: undefined,
                  recentPlayerProducts: undefined,
                  recentPlayerCombos: undefined,
                  recentPlayerProductOrders: undefined,
                  recentSessions: undefined,
                },
              });
            },
          })
        );
        if (toAdd.length > 0) {
          mutations.push(
            assignGroupsMutation({
              variables: {
                clubId: playerListData.clubId,
                playerIds: [playerListData.playerId],
                groupIds: toAdd,
              },
              update(cache) {
                cache.evict({
                  id: 'ROOT_QUERY',
                  fieldName: 'clubPlayer',
                  args: {
                    clubId: playerListData.clubId,
                    playerId: playerListData.playerId,
                  },
                });
              },
            })
          );
        }

        if (toRemove.length > 0) {
          mutations.push(
            removeGroupsMutation({
              variables: {
                clubId: playerListData.clubId,
                playerIds: [playerListData.playerId],
                groupIds: toRemove,
              },
              update(cache) {
                cache.evict({
                  id: 'ROOT_QUERY',
                  fieldName: 'clubPlayer',
                  args: {
                    clubId: playerListData.clubId,
                    playerId: playerListData.playerId,
                  },
                });
              },
            })
          );
        }

        const results = await Promise.all(mutations);
        let updatedPlayer: ClubPlayerListFieldsFragment | null = null;
        const updateResult = results[0] as {
          data?: { updateClubPlayer?: unknown };
        };

        if (updateResult?.data?.updateClubPlayer) {
          updatedPlayer = getFragmentData(
            ClubPlayerListFieldsFragmentDoc,
            updateResult.data.updateClubPlayer
          ) as ClubPlayerListFieldsFragment;
        }

        let playerName = '';

        if (updatedPlayer) {
          const playerData = getFragmentData(PlayerFieldsFragmentDoc, updatedPlayer.player);

          playerName =
            formatPlayerNameText(playerData.name, playerData.surname) ||
            playerData.phone ||
            playerData.email ||
            updatedPlayer.playerId;
        } else {
          const playerData = getFragmentData(PlayerFieldsFragmentDoc, playerListData.player);

          playerName =
            formatPlayerNameText(playerData.name, playerData.surname) ||
            playerData.phone ||
            playerData.email ||
            playerListData.playerId;
        }

        snackbar.success(
          intl.formatMessage({ id: 'players.view.editSuccess' }, { name: playerName })
        );
        setIsEditing(false);

        return updatedPlayer;
      } catch {
        snackbar.error(intl.formatMessage({ id: 'errors.server.detailGeneric' }));

        return null;
      }
    },
    [notes, playerListData, updateClubPlayer, assignGroupsMutation, removeGroupsMutation, intl]
  );

  return {
    isEditing,
    notes,
    loading,
    setNotes,
    startEdit,
    cancelEdit,
    save,
  };
}
