import { useMemo } from 'react';
import { useQuery } from '@apollo/client/react';
import { useFragment as getFragmentData } from '@graphql/generated/fragment-masking';
import {
  GetOrganizationCashboxProvidersDocument,
  OrganizationCashboxProviderFieldsFragmentDoc,
} from '@graphql/generated/graphql';
import type { Provider } from '../types';

export function useCashboxProviders(params: { organizationId: string }): {
  providers: Provider[];
  loading: boolean;
} {
  const { data, loading } = useQuery(GetOrganizationCashboxProvidersDocument, {
    variables: {
      limit: 100,
      offset: 0,
      filters: {
        organizationId: params.organizationId,
      },
    },
  });

  const providers: Provider[] = useMemo(() => {
    const items =
      data?.organizationCashboxProviders?.items?.map((x) =>
        getFragmentData(OrganizationCashboxProviderFieldsFragmentDoc, x)
      ) ?? [];

    return items.map((c) => ({ type: 'cashbox' as const, data: c }));
  }, [data]);

  return { providers, loading };
}
