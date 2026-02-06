import React, { useEffect, useMemo, useRef, useCallback } from 'react';
import type { FC, ReactNode } from 'react';
import { ApolloProvider } from '@apollo/client/react';
import { useIntl } from 'react-intl';
import { createApolloClient } from './client';
import { useAuthOptional } from '@/src/core/auth';
import { ROUTE_PATHS } from '@/src/core/router/routes.config';
import { useSnackbar } from '@/src/components';
import { getErrorMessage } from '@/src/core/errors';

interface AppApolloProviderProps {
  children: ReactNode;
  apiBaseUrl: string;
  wsUrl: string;
}

export const AppApolloProvider: FC<AppApolloProviderProps> = ({ children, apiBaseUrl, wsUrl }) => {
  const auth = useAuthOptional();
  const intl = useIntl();
  const snackbar = useSnackbar();

  const notifyErrorRef = useRef<(error: unknown) => void>(() => {
    // no-op
  });

  useEffect(() => {
    notifyErrorRef.current = (error) => {
      snackbar.error(getErrorMessage(intl, error));
    };
  }, [intl, snackbar]);

  // WHY: keep a stable function identity so ApolloClient is not recreated on each render / locale change.
  const onError = useCallback((error: unknown) => notifyErrorRef.current(error), []);

  // WHY: ApolloClient should only be recreated when endpoint or auth token changes (otherwise cache is lost).
  const client = useMemo(
    () =>
      createApolloClient({
        apiBaseUrl,
        wsUrl,
        token: auth?.token ?? null,
        onUnauthorized: () => {
          auth?.clearToken();
          window.location.replace(ROUTE_PATHS.auth.base);
        },
        onError,
      }),
    [apiBaseUrl, wsUrl, auth?.token, auth?.clearToken, onError]
  );

  return <ApolloProvider client={client}>{children}</ApolloProvider>;
};
