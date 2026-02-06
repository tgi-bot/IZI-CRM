import { useQuery } from '@apollo/client/react';
import { GetTariffDiscountRuleOptionsDocument } from '@graphql/generated/graphql';

export function useTariffDiscountRuleOptions(params: { clubId: string }) {
  const { data, loading } = useQuery(GetTariffDiscountRuleOptionsDocument, {
    variables: {
      tariffGroupFilters: { clubId: params.clubId, isDeleted: false },
      tariffFilters: { clubId: params.clubId, isDeleted: false },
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
