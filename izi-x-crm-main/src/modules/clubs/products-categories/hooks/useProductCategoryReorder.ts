import { useMutation } from '@apollo/client/react';
import {
  ProductCategoryFieldsFragment,
  UpdateProductCategoryDocument,
  type UpdateProductCategoryMutation,
  type UpdateProductCategoryMutationVariables,
} from '@/src/generated/graphql';
import { calculateNewSortOrder } from '@/src/hooks';

export function useProductCategoryReorder() {
  const [updateProductCategory, { loading }] = useMutation<
    UpdateProductCategoryMutation,
    UpdateProductCategoryMutationVariables
  >(UpdateProductCategoryDocument);

  const reorder = async (
    items: ProductCategoryFieldsFragment[],
    fromIndex: number,
    toIndex: number
  ) => {
    const res = calculateNewSortOrder(items, fromIndex, toIndex);

    if (!res) return;

    const updated = { ...res.moved, sortOrder: res.newSortOrder };

    await updateProductCategory({
      variables: { id: updated.id, input: { sortOrder: updated.sortOrder } },
      optimisticResponse: {
        updateProductCategory: {
          __typename: 'UpdateProductCategoryPayload',
          category: {
            __typename: 'ProductCategory',
            ...updated,
          },
        },
      },
    });
  };

  return { reorder, loading };
}
