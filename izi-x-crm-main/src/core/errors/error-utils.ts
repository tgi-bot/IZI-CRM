import { CombinedGraphQLErrors } from '@apollo/client/errors';
import { ErrorCodes } from '@graphql/generated/graphql';
import type { GraphQLFormattedError } from 'graphql';
import { ErrorType } from './error-types';

/**
 * Check if error is a network error
 * Checks status code first, then navigator.onLine as fallback
 */
function isNetworkError(error: unknown): boolean {
  // Check for network-related status codes
  if (error && typeof error === 'object' && 'statusCode' in error) {
    const statusCode = error.statusCode as number;

    // Status code 0 usually indicates network error
    if (statusCode === 0) {
      return true;
    }
  }

  // Check if error has network-related properties
  if (error && typeof error === 'object' && 'networkError' in error) {
    return true;
  }

  // Fallback: check navigator.onLine if available (browser only)
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return true;
  }

  return false;
}

/**
 * Check if error is a GraphQL error
 */
function isGraphQLError(error: unknown): boolean {
  if (!error || typeof error !== 'object') {
    return false;
  }

  // Check for CombinedGraphQLErrors
  if (CombinedGraphQLErrors.is(error)) {
    return true;
  }

  // Check for errors array (GraphQL response format)
  if ('errors' in error && Array.isArray(error.errors)) {
    return true;
  }

  // Check for graphQLErrors array (Apollo error format)
  if ('graphQLErrors' in error && Array.isArray(error.graphQLErrors)) {
    return true;
  }

  return false;
}

/**
 * Check if error is a server error (HTTP 4xx, 5xx)
 */
function isServerError(error: unknown): boolean {
  if (!error || typeof error !== 'object') {
    return false;
  }

  // Check for statusCode property
  if ('statusCode' in error) {
    const statusCode = error.statusCode as number;

    // Server errors are 4xx and 5xx
    if (statusCode >= 400 && statusCode < 600) {
      return true;
    }
  }

  // Check for status property (alternative format)
  if ('status' in error) {
    const status = error.status as number;

    if (status >= 400 && status < 600) {
      return true;
    }
  }

  return false;
}

/**
 * Detect error type based on error structure
 * Priority: GraphQL → Server → Network → Unknown
 */
export function detectErrorType(error: unknown): ErrorType {
  // Priority 1: GraphQL errors
  if (isGraphQLError(error)) {
    return ErrorType.GRAPHQL;
  }

  // Priority 2: Server errors (HTTP 4xx, 5xx)
  if (isServerError(error)) {
    return ErrorType.SERVER;
  }

  // Priority 3: Network errors
  if (isNetworkError(error)) {
    return ErrorType.NETWORK;
  }

  // Priority 4: Unknown errors
  return ErrorType.UNKNOWN;
}

/**
 * Extract HTTP status code from error
 * Checks multiple possible locations for status code
 */
export function extractStatusCode(error: unknown): number | undefined {
  if (!error || typeof error !== 'object') {
    return undefined;
  }

  // Check for statusCode property
  if ('statusCode' in error) {
    const statusCode = error.statusCode as number;

    if (typeof statusCode === 'number') {
      return statusCode;
    }
  }

  // Check for status property (alternative format)
  if ('status' in error) {
    const status = error.status as number;

    if (typeof status === 'number') {
      return status;
    }
  }

  // Check in networkError
  if ('networkError' in error && error.networkError && typeof error.networkError === 'object') {
    const networkError = error.networkError as Record<string, unknown>;

    if ('statusCode' in networkError && typeof networkError.statusCode === 'number') {
      return networkError.statusCode;
    }

    if ('status' in networkError && typeof networkError.status === 'number') {
      return networkError.status;
    }
  }

  return undefined;
}

/**
 * Extract error code from a single GraphQL formatted error
 */
function extractCodeFromGraphQLError(graphQLError: GraphQLFormattedError): ErrorCodes | null {
  if (!graphQLError || typeof graphQLError !== 'object') {
    return null;
  }

  // Check extensions.code
  if ('extensions' in graphQLError && graphQLError.extensions) {
    const extensions = graphQLError.extensions as Record<string, unknown>;

    if ('code' in extensions && typeof extensions.code === 'string') {
      const code = extensions.code;

      // Validate that code exists in ErrorCodes enum
      if (Object.values(ErrorCodes).includes(code as ErrorCodes)) {
        return code as ErrorCodes;
      }
    }
  }

  return null;
}

/**
 * Extract error code from GraphQL error
 * Searches for code in error.errors[].extensions.code or error.graphQLErrors[].extensions.code
 */
export function getGraphQLErrorCode(error: unknown): ErrorCodes | null {
  if (!error || typeof error !== 'object') {
    return null;
  }

  // Handle CombinedGraphQLErrors
  if (CombinedGraphQLErrors.is(error)) {
    for (const graphQLError of error.errors) {
      const code = extractCodeFromGraphQLError(graphQLError);

      if (code) {
        return code;
      }
    }
  }

  // Handle errors array (GraphQL response format)
  if ('errors' in error && Array.isArray(error.errors)) {
    for (const err of error.errors) {
      if (err && typeof err === 'object') {
        const code = extractCodeFromGraphQLError(err as GraphQLFormattedError);

        if (code) {
          return code;
        }
      }
    }
  }

  // Handle graphQLErrors array (Apollo error format)
  if ('graphQLErrors' in error && Array.isArray(error.graphQLErrors)) {
    for (const err of error.graphQLErrors) {
      if (err && typeof err === 'object') {
        const code = extractCodeFromGraphQLError(err as GraphQLFormattedError);

        if (code) {
          return code;
        }
      }
    }
  }

  return null;
}
