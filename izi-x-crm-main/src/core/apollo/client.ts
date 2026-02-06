import { ApolloClient, InMemoryCache, ApolloLink } from '@apollo/client';
import { getMainDefinition } from '@apollo/client/utilities';
import { RemoveTypenameFromVariablesLink } from '@apollo/client/link/remove-typename';
import {
  createHttpLink,
  createSubscriptionLink,
  createAuthLink,
  createErrorLink,
  retryLink,
} from './links';

export function createApolloClient(params: {
  apiBaseUrl: string;
  wsUrl: string;
  token: string | null;
  onUnauthorized: () => void;
  onError: (error: unknown) => void;
}): ApolloClient {
  const httpLinkChain = ApolloLink.from([
    createErrorLink({ onUnauthorized: params.onUnauthorized, onError: params.onError }),
    retryLink,
    createAuthLink(params.token),
    new RemoveTypenameFromVariablesLink(),
    createHttpLink(params.apiBaseUrl),
  ]);

  const subscriptionLink = createSubscriptionLink(params.wsUrl, params.token);

  const splitLink = new ApolloLink((operation, forward) => {
    const definition = getMainDefinition(operation.query);
    const isSubscription =
      definition.kind === 'OperationDefinition' && definition.operation === 'subscription';

    if (isSubscription) {
      return subscriptionLink.request(operation, forward);
    }

    return forward(operation);
  });

  const client = new ApolloClient({
    link: ApolloLink.from([splitLink, httpLinkChain]),
    cache: new InMemoryCache({
      typePolicies: {
        // Add type policies here if needed for cache normalization
      },
    }),
    defaultOptions: {
      watchQuery: {
        errorPolicy: 'none',
        fetchPolicy: 'cache-and-network',
      },
      query: {
        errorPolicy: 'none',
        fetchPolicy: 'cache-first',
      },
      mutate: {
        errorPolicy: 'none',
      },
    },
  });

  return client;
}
