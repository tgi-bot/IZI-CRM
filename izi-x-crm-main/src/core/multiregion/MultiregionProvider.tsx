import type { ReactNode } from 'react';
import { AppApolloProvider } from '@/src/core/apollo/AppApolloProvider';
import { useRegionalConfig } from './useRegionalConfig';

export function MultiregionProvider({ children }: { children: ReactNode }): ReactNode {
  const { clusterConfig } = useRegionalConfig();

  return (
    <AppApolloProvider apiBaseUrl={clusterConfig.baseUrls.api} wsUrl={clusterConfig.baseUrls.ws}>
      {children}
    </AppApolloProvider>
  );
}
