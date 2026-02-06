import { useMutation } from '@apollo/client/react';
import {
  ProductFieldsFragment,
  UpdateProductDocument,
  type UpdateProductMutation,
  type UpdateProductMutationVariables,
} from '@graphql/generated/graphql';
import { calculateNewSortOrder } from '@/src/hooks';

export function useProductReorder() {
  const [updateProduct, { loading }] = useMutation<
    UpdateProductMutation,
    UpdateProductMutationVariables
  >(UpdateProductDocument);

  const reorder = async (items: ProductFieldsFragment[], fromIndex: number, toIndex: number) => {
    const res = calculateNewSortOrder(items, fromIndex, toIndex);

    if (!res) return;

    const updated = { ...res.moved, sortOrder: res.newSortOrder };

    await updateProduct({
      variables: { id: updated.id, input: { sortOrder: updated.sortOrder } },
      optimisticResponse: {
        updateProduct: {
          __typename: 'UpdateProductPayload',
          product: {
            __typename: 'Product',
            ...updated,
          },
        },
      },
    });
  };

  return { reorder, loading };
}
