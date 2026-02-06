import { RetryLink } from '@apollo/client/link/retry';
import { getMainDefinition } from '@apollo/client/utilities';

export const retryLink = new RetryLink({
  delay: {
    initial: 100,
    max: Infinity,
    jitter: true,
  },
  attempts: {
    max: 3,
    retryIf: (error, _operation): boolean => {
      const definition = getMainDefinition(_operation.query);
      const isQuery = definition.kind === 'OperationDefinition' && definition.operation === 'query';

      return isQuery;
    },
  },
});
