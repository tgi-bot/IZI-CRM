import { useMutation } from '@apollo/client/react';
import {
  TariffFieldsFragment,
  UpdateTariffDocument,
  type UpdateTariffMutation,
  type UpdateTariffMutationVariables,
} from '@graphql/generated/graphql';
import { calculateNewSortOrder } from '@/src/hooks';

export function useTariffReorder() {
  const [updateTariff, { loading }] = useMutation<
    UpdateTariffMutation,
    UpdateTariffMutationVariables
  >(UpdateTariffDocument);

  const reorder = async (items: TariffFieldsFragment[], fromIndex: number, toIndex: number) => {
    const res = calculateNewSortOrder(items, fromIndex, toIndex);

    if (!res) return;

    const updated = { ...res.moved, sortOrder: res.newSortOrder };

    await updateTariff({
      variables: { id: updated.id, input: { sortOrder: updated.sortOrder } },
      optimisticResponse: {
        updateTariff: {
          __typename: 'UpdateTariffPayload',
          tariff: {
            __typename: 'Tariff',
            ...updated,
          },
        },
      },
    });
  };

  return { reorder, loading };
}
