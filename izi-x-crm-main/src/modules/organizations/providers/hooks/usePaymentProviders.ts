import { useMemo } from 'react';
import { useQuery } from '@apollo/client/react';
import { useFragment as getFragmentData } from '@graphql/generated/fragment-masking';
import {
  GetOrganizationPaymentProvidersDocument,
  OrganizationPaymentProviderFieldsFragmentDoc,
} from '@graphql/generated/graphql';
import type { Provider } from '../types';

export function usePaymentProviders(params: { organizationId: string }): {
  providers: Provider[];
  loading: boolean;
} {
  const { data, loading } = useQuery(GetOrganizationPaymentProvidersDocument, {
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
      data?.organizationPaymentProviders?.items?.map((x) =>
        getFragmentData(OrganizationPaymentProviderFieldsFragmentDoc, x)
      ) ?? [];

    return items.map((p) => ({ type: 'payment' as const, data: p }));
  }, [data]);

  return { providers, loading };
}
