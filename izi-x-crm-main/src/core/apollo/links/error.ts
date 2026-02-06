import { ErrorLink } from '@apollo/client/link/error';
import { ErrorCodes } from '@graphql/generated/graphql';
import { getGraphQLErrorCode } from '@/src/core/errors';

export function createErrorLink(params: {
  onUnauthorized: () => void;
  onError: (error: unknown) => void;
}): ErrorLink {
  return new ErrorLink(({ error }) => {
    // Unauthorized is handled centrally (clear token + redirect)
    const errorCode = getGraphQLErrorCode(error);

    if (errorCode === ErrorCodes.Unauthorized) {
      params.onUnauthorized();

      return;
    }

    // User-facing notification (and our global ErrorBoundary handles thrown errors elsewhere)
    params.onError(error);
  });
}
