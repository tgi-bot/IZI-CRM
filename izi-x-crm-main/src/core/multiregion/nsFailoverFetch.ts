export function createNsFailoverFetch(
  endpoints: string[],
  params?: {
    attempts?: number;
  }
): typeof fetch {
  let rr = 0;

  return async (_uri: string | Request, options?: RequestInit) => {
    if (endpoints.length === 0) {
      throw new Error('No NS endpoints configured');
    }

    const attempts = Math.max(endpoints.length, params?.attempts ?? endpoints.length);
    const startIndex = rr++ % endpoints.length;

    let lastError: unknown = null;

    for (let attempt = 0; attempt < attempts; attempt++) {
      const idx = (startIndex + attempt) % endpoints.length;
      const endpointUrl = endpoints[idx];

      try {
        const nsGraphqlUrl = new URL('/graphql', endpointUrl).toString();
        const res = await fetch(nsGraphqlUrl, {
          ...options,
          credentials: 'include',
        });

        if (res.ok) {
          return res;
        }

        lastError = new Error(`NS endpoint returned ${res.status}: ${endpointUrl}`);
      } catch (err) {
        lastError = err;
      }
    }

    throw lastError instanceof Error ? lastError : new Error('All NS endpoints are unavailable');
  };
}
