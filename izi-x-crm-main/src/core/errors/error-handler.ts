import type { IntlShape } from 'react-intl';
import { ErrorCodes } from '@graphql/generated/graphql';
import type { MessageKey } from '@/src/generated/messages';
import { detectErrorType, extractStatusCode, getGraphQLErrorCode } from './error-utils';
import { ErrorType, ERROR_CODES_CONFIG } from './error-types';

const MSG = {
  serverGeneric: 'errors.server.detailGeneric',
  serverWithStatus: 'errors.server.detail',
  network: 'errors.network.detail',
  unknown: 'errors.unknown.detail',
} as const satisfies Record<string, MessageKey>;

function getServerErrorMessage(intl: IntlShape, errorCode: ErrorCodes): string {
  return intl.formatMessage({ id: ERROR_CODES_CONFIG[errorCode] });
}

export function getErrorMessage(intl: IntlShape, error: unknown): string {
  const errorType = detectErrorType(error);

  switch (errorType) {
    case ErrorType.GRAPHQL: {
      const errorCode = getGraphQLErrorCode(error);

      return errorCode
        ? getServerErrorMessage(intl, errorCode)
        : intl.formatMessage({ id: MSG.serverGeneric });
    }

    case ErrorType.SERVER: {
      const statusCode = extractStatusCode(error);

      return statusCode !== undefined
        ? intl.formatMessage({ id: MSG.serverWithStatus }, { status: statusCode })
        : intl.formatMessage({ id: MSG.serverGeneric });
    }

    case ErrorType.NETWORK:
      return intl.formatMessage({ id: MSG.network });

    case ErrorType.UNKNOWN:
    default:
      return intl.formatMessage({ id: MSG.unknown });
  }
}
