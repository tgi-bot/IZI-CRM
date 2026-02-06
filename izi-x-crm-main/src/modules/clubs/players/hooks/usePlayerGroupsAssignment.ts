import { useState, useCallback } from 'react';
import { useMutation } from '@apollo/client/react';
import { useIntl } from 'react-intl';
import {
  AssignPlayersToGroupsDocument,
  RemovePlayersFromGroupsDocument,
  type AssignPlayersToGroupsMutation,
  type AssignPlayersToGroupsMutationVariables,
  type RemovePlayersFromGroupsMutation,
  type RemovePlayersFromGroupsMutationVariables,
} from '@graphql/generated/graphql';
import { useSnackbar } from '@/src/components';

export interface UsePlayerGroupsAssignmentParams {
  clubId: string;
}
export function usePlayerGroupsAssignment(params: UsePlayerGroupsAssignmentParams) {
  const snackbar = useSnackbar();
  const intl = useIntl();
  const [loading, setLoading] = useState(false);
  const refetchQueries = ['GetClubPlayers'];
  const [assignMutation] = useMutation<
    AssignPlayersToGroupsMutation,
    AssignPlayersToGroupsMutationVariables
  >(AssignPlayersToGroupsDocument, {
    refetchQueries,
    awaitRefetchQueries: true,
  });
  const [removeMutation] = useMutation<
    RemovePlayersFromGroupsMutation,
    RemovePlayersFromGroupsMutationVariables
  >(RemovePlayersFromGroupsDocument, {
    refetchQueries,
    awaitRefetchQueries: true,
  });
  const toggleGroups = useCallback(
    async (playerIds: string[], groupIds: string[], action: 'add' | 'remove') => {
      if (playerIds.length === 0 || groupIds.length === 0) {
        return;
      }

      setLoading(true);
      try {
        if (action === 'add') {
          await assignMutation({
            variables: {
              clubId: params.clubId,
              playerIds,
              groupIds,
            },
          });
        } else {
          await removeMutation({
            variables: {
              clubId: params.clubId,
              playerIds,
              groupIds,
            },
          });
        }

        snackbar.success(
          intl.formatMessage(
            {
              id:
                action === 'add'
                  ? 'players.groups.assign.success'
                  : 'players.groups.remove.success',
            },
            {
              playersCount: playerIds.length,
              groupsCount: groupIds.length,
            }
          )
        );
      } finally {
        setLoading(false);
      }
    },
    [assignMutation, removeMutation, params.clubId, intl]
  );

  return {
    loading,
    assignGroups: (playerIds: string[], groupIds: string[]) =>
      toggleGroups(playerIds, groupIds, 'add'),
    removeGroups: (playerIds: string[], groupIds: string[]) =>
      toggleGroups(playerIds, groupIds, 'remove'),
  };
}
