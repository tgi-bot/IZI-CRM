import { useMutation } from '@apollo/client/react';
import {
  ComboFieldsFragment,
  UpdateComboDocument,
  type UpdateComboMutation,
  type UpdateComboMutationVariables,
} from '@graphql/generated/graphql';
import { calculateNewSortOrder } from '@/src/hooks';

export function useComboReorder() {
  const [updateCombo, { loading }] = useMutation<UpdateComboMutation, UpdateComboMutationVariables>(
    UpdateComboDocument
  );

  const reorder = async (items: ComboFieldsFragment[], fromIndex: number, toIndex: number) => {
    const res = calculateNewSortOrder(items, fromIndex, toIndex);

    if (!res) return;

    const updated = { ...res.moved, sortOrder: res.newSortOrder };

    await updateCombo({
      variables: { id: updated.id, input: { sortOrder: updated.sortOrder } },
      optimisticResponse: {
        updateCombo: {
          __typename: 'UpdateComboPayload',
          combo: {
            __typename: 'Combo',
            ...updated,
          },
        },
      },
    });
  };

  return { reorder, loading };
}
