import { HttpLink } from '@apollo/client/link/http';

export function createHttpLink(apiBaseUrl: string): HttpLink {
  const finalUri = apiBaseUrl.endsWith('/graphql') ? apiBaseUrl : `${apiBaseUrl}/graphql`;

  return new HttpLink({
    uri: finalUri,
    credentials: 'include',
  });
}
