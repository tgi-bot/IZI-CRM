import { useQuery } from '@apollo/client/react';
import { GetProductDiscountRuleOptionsDocument } from '@graphql/generated/graphql';

export function useProductDiscountRuleOptions(params: { clubId: string }) {
  const { data, loading } = useQuery(GetProductDiscountRuleOptionsDocument, {
    variables: {
      productCategoryFilters: { clubId: params.clubId, isDeleted: false },
      productFilters: { clubId: params.clubId, isDeleted: false },
      playerGroupFilters: { clubId: params.clubId },
    },
  });
  const playerGroupNameById = new Map(
    (data?.playerGroups.items ?? []).map((g) => [g.id, g.name] as const)
  );
  const getPlayerGroupName = (id: string) => playerGroupNameById.get(id);

  return {
    getPlayerGroupName,
    loading,
  };
}
