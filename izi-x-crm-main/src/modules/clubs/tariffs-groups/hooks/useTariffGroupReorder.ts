import { useMutation } from '@apollo/client/react';
import {
  TariffGroupFieldsFragment,
  UpdateTariffGroupDocument,
  type UpdateTariffGroupMutation,
  type UpdateTariffGroupMutationVariables,
} from '@/src/generated/graphql';
import { calculateNewSortOrder } from '@/src/hooks';

export function useTariffGroupReorder() {
  const [updateTariffGroup, { loading }] = useMutation<
    UpdateTariffGroupMutation,
    UpdateTariffGroupMutationVariables
  >(UpdateTariffGroupDocument);

  const reorder = async (
    items: TariffGroupFieldsFragment[],
    fromIndex: number,
    toIndex: number
  ) => {
    const res = calculateNewSortOrder(items, fromIndex, toIndex);

    if (!res) return;

    const updated = { ...res.moved, sortOrder: res.newSortOrder };

    await updateTariffGroup({
      variables: { id: updated.id, input: { sortOrder: updated.sortOrder } },
      optimisticResponse: {
        updateTariffGroup: {
          __typename: 'UpdateTariffGroupPayload',
          tariffGroup: {
            __typename: 'TariffGroup',
            ...updated,
          },
        },
      },
    });
  };

  return { reorder, loading };
}
