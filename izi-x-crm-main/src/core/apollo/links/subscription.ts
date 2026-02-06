import { ApolloLink } from '@apollo/client';
import { GraphQLWsLink } from '@apollo/client/link/subscriptions';
import { createClient, type Client } from 'graphql-ws';

export function createSubscriptionLink(wsUrl: string, token: string | null): ApolloLink {
  const client: Client = createClient({
    url: wsUrl,
    connectionParams: () => {
      return token ? { authorization: `Bearer ${token}` } : {};
    },
  });

  return new GraphQLWsLink(client);
}
