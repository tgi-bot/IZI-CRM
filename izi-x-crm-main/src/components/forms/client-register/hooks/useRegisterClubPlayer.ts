import { useMemo } from 'react';
import { useMutation } from '@apollo/client/react';
import {
  RegisterClubPlayerDocument,
  ClubPlayerRegistrationFieldsFragmentDoc,
  GetClubPlayersForFilterDocument,
  type RegisterClubPlayerMutation,
  type RegisterClubPlayerMutationVariables,
  type ClubPlayerRegistrationFieldsFragment,
  type GetClubPlayersForFilterQueryVariables,
} from '@graphql/generated/graphql';
import { useFragment as getFragmentData } from '@graphql/generated/fragment-masking';

export interface UseRegisterClubPlayerParams {
  clubId: string;
}

export function useRegisterClubPlayer({ clubId }: UseRegisterClubPlayerParams) {
  const refetchQueries = useMemo(() => {
    const queries: Array<
      | string
      | {
          query: typeof GetClubPlayersForFilterDocument;
          variables: GetClubPlayersForFilterQueryVariables;
        }
    > = ['GetClubPlayers'];

    if (clubId) {
      queries.push({
        query: GetClubPlayersForFilterDocument,
        variables: {
          filters: {
            clubId,
          },
        },
      });
    }

    return queries;
  }, [clubId]);

  const [registerPlayer, { loading }] = useMutation<
    RegisterClubPlayerMutation,
    RegisterClubPlayerMutationVariables
  >(RegisterClubPlayerDocument, {
    refetchQueries,
    awaitRefetchQueries: true,
  });

  const register = async (input: {
    phone: string;
    email?: string;
    name?: string;
    surname?: string;
    groupIds?: string[];
    notes?: string;
  }): Promise<ClubPlayerRegistrationFieldsFragment | null> => {
    const result = await registerPlayer({
      variables: {
        input: {
          clubId,
          phone: input.phone,
          email: input.email || undefined,
          name: input.name || undefined,
          surname: input.surname || undefined,
          groupIds: input.groupIds && input.groupIds.length > 0 ? input.groupIds : undefined,
          notes: input.notes || undefined,
        },
      },
    });

    if (!result.data?.registerClubPlayer) {
      return null;
    }

    return getFragmentData(ClubPlayerRegistrationFieldsFragmentDoc, result.data.registerClubPlayer);
  };

  return {
    registerPlayer: register,
    loading,
  };
}
