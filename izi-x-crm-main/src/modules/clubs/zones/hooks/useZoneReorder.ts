import { useMutation } from '@apollo/client/react';
import {
  ZoneFieldsFragment,
  UpdateZoneDocument,
  type UpdateZoneMutation,
  type UpdateZoneMutationVariables,
} from '@/src/generated/graphql';
import { calculateNewSortOrder } from '@/src/hooks';

export function useZoneReorder() {
  const [updateZone, { loading }] = useMutation<UpdateZoneMutation, UpdateZoneMutationVariables>(
    UpdateZoneDocument
  );

  const reorder = async (items: ZoneFieldsFragment[], fromIndex: number, toIndex: number) => {
    const res = calculateNewSortOrder(items, fromIndex, toIndex);

    if (!res) return;

    const updated = { ...res.moved, sortOrder: res.newSortOrder };

    await updateZone({
      variables: {
        clubId: updated.clubId,
        id: updated.id,
        input: { sortOrder: updated.sortOrder },
      },
      optimisticResponse: {
        updateZone: {
          __typename: 'UpdateZonePayload',
          zone: {
            __typename: 'Zone',
            ...updated,
          },
        },
      },
    });
  };

  return { reorder, loading };
}
