import { useEffect } from 'react';
import { useApolloClient, useQuery } from '@apollo/client/react';
import { logger } from '@/src/core';
import {
  GetSessionsForTimelineDocument,
  SessionFieldsFragmentDoc,
  SessionUpdatesDocument,
  type SessionFieldsFragment,
  type SessionUpdatesSubscription,
  type SessionUpdatesSubscriptionVariables,
} from '@graphql/generated/graphql';
import { useFragment as getFragmentData } from '@graphql/generated/fragment-masking';

export interface UseSessionListForTimelineParams {
  clubId: string;
  dateTimeRange: {
    from: Date;
    to: Date;
  };
  deviceIds?: string[];
  zoneIds?: string[];
}
export function useSessionListForTimeline(params: UseSessionListForTimelineParams) {
  const apolloClient = useApolloClient();
  const clubId = params.clubId;
  const { data, loading } = useQuery(GetSessionsForTimelineDocument, {
    variables: {
      filters: {
        clubId,
        dateTimeRange: {
          from: params.dateTimeRange.from.toISOString(),
          to: params.dateTimeRange.to.toISOString(),
        },
        deviceIds: params.deviceIds && params.deviceIds.length > 0 ? params.deviceIds : undefined,
      },
      limit: 100,
      offset: 0,
    },
  });

  useEffect(() => {
    if (!clubId) return;

    const subscription = apolloClient
      .subscribe<SessionUpdatesSubscription, SessionUpdatesSubscriptionVariables>({
        query: SessionUpdatesDocument,
        variables: { clubId },
      })
      .subscribe({
        next: (result) => {
          const payload = result.data?.sessionUpdates;

          if (!payload) return;

          const session = getFragmentData(SessionFieldsFragmentDoc, payload);
          const cacheId = apolloClient.cache.identify({
            __typename: 'Session',
            id: session.id,
          });

          if (!cacheId) return;

          const sessionForCache = { __typename: 'Session' as const, ...session };

          apolloClient.cache.writeFragment({
            id: cacheId,
            fragment: SessionFieldsFragmentDoc,
            data: sessionForCache,
          });
        },
        error: (error) => {
          logger.error(
            'Session updates subscription error',
            'useSessionListForTimeline',
            error instanceof Error ? error : new Error(String(error)),
            { clubId }
          );
        },
      });

    return () => subscription.unsubscribe();
  }, [apolloClient, clubId]);
  const sessions: SessionFieldsFragment[] =
    data?.sessions?.items?.map((item) => getFragmentData(SessionFieldsFragmentDoc, item)) ?? [];

  return {
    sessions,
    totalCount: data?.sessions?.totalCount ?? 0,
    loading,
  };
}
