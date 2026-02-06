import { ApolloClient, InMemoryCache, HttpLink } from '@apollo/client';
import { skipToken, useSuspenseQuery } from '@apollo/client/react';
import {
  ClusterConfigDocument,
  CountriesDocument,
  type ClusterConfigQuery,
  type ClusterConfigQueryVariables,
  type CountriesQuery,
} from '@graphql/generated/graphql';
import { useStorage, useStorageState } from '@/src/core/storage';
import { useCleanSearchParamsEffect } from '@/src/hooks';
import { createNsFailoverFetch } from './nsFailoverFetch';
import { useSearchParams } from 'react-router-dom';

const ENDPOINTS = [
  import.meta.env.VITE_NS1_URL,
  import.meta.env.VITE_NS2_URL,
  import.meta.env.VITE_NS3_URL,
] as const;

const nsClient = new ApolloClient({
  link: new HttpLink({
    uri: new URL('/graphql', ENDPOINTS[0]).toString(),
    credentials: 'include',
    fetch: createNsFailoverFetch([...ENDPOINTS], { attempts: 5 }),
  }),
  cache: new InMemoryCache(),
});

export function useRegionalConfig(): {
  countries: CountriesQuery['countries'];
  countryCode: string;
  setCountryCode: (countryCode: string) => void;
  clusterConfig: ClusterConfigQuery['clusterConfig'];
} {
  const { data } = useSuspenseQuery<CountriesQuery>(CountriesDocument, {
    client: nsClient,
    fetchPolicy: 'cache-first',
  });
  const [searchParams] = useSearchParams();
  const storage = useStorage();
  const countries = data.countries;
  const items = countries.items ?? [];
  const allowed = new Set(items.map((c) => c.code));

  const [countryCode, setCountryCodeState] = useStorageState<string>(
    'countryCode',
    [
      searchParams.get('countryCode'),
      searchParams.get('otpCountry'),
      storage.get('countryCode', ''),
      items[0]?.code,
    ].filter((code) => allowed.has(code))
  );

  useCleanSearchParamsEffect(['countryCode', 'otpCountry']);

  const setCountryCode = (next: string) => {
    if (!allowed.has(next)) return;
    setCountryCodeState(next);
  };

  const { data: clusterData } = useSuspenseQuery<ClusterConfigQuery, ClusterConfigQueryVariables>(
    ClusterConfigDocument,
    countryCode
      ? {
          client: nsClient,
          variables: {
            country: countryCode,
          },
        }
      : skipToken
  );

  if (!countryCode) {
    throw new Error('No countries available');
  }

  const clusterConfig = clusterData?.clusterConfig;

  if (!clusterConfig) {
    throw new Error('Cluster configuration unavailable');
  }

  return {
    countries,
    countryCode,
    setCountryCode,
    clusterConfig,
  };
}
