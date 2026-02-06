import { useMutation } from '@apollo/client/react';
import {
  PromotionFieldsFragment,
  UpdatePromotionDocument,
  type UpdatePromotionMutation,
  type UpdatePromotionMutationVariables,
} from '@graphql/generated/graphql';
import { calculateNewSortOrder } from '@/src/hooks';

export function usePromotionReorder() {
  const [updatePromotion, { loading }] = useMutation<
    UpdatePromotionMutation,
    UpdatePromotionMutationVariables
  >(UpdatePromotionDocument);

  const reorder = async (items: PromotionFieldsFragment[], fromIndex: number, toIndex: number) => {
    const res = calculateNewSortOrder(items, fromIndex, toIndex);

    if (!res) return;

    const updated = { ...res.moved, sortOrder: res.newSortOrder };

    await updatePromotion({
      variables: { id: updated.id, input: { sortOrder: updated.sortOrder } },
      optimisticResponse: {
        updatePromotion: {
          __typename: 'UpdatePromotionPayload',
          promotion: {
            __typename: 'Promotion',
            ...updated,
          },
        },
      },
    });
  };

  return { reorder, loading };
}
