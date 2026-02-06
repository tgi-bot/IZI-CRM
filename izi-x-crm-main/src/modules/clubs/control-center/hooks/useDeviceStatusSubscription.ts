import { useEffect, useMemo, useRef, useState } from 'react';
import { useApolloClient } from '@apollo/client/react';
import { logger } from '@/src/core';
import {
  ClubDevicesUpdatesDocument,
  type ClubDevicesUpdatesSubscription,
  type ClubDevicesUpdatesSubscriptionVariables,
  type DeviceUpdate,
} from '@graphql/generated/graphql';

const LOADING_DURATION_MS = 30 * 1000;

export function useDeviceStatusSubscription(clubId: string) {
  const apolloClient = useApolloClient();

  const statusCacheRef = useRef<Map<string, DeviceUpdate>>(new Map());
  const statusTimestampsRef = useRef<Map<string, number>>(new Map());
  const subscriptionStartTimeRef = useRef<number | null>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [version, setVersion] = useState(0);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    setIsLoading(true);
    subscriptionStartTimeRef.current = null;
    setVersion(0);

    if (!clubId) {
      statusCacheRef.current.clear();
      statusTimestampsRef.current.clear();
      setVersion((v) => v + 1);
      setIsLoading(false);

      return;
    }

    subscriptionStartTimeRef.current = Date.now();

    const subscription = apolloClient
      .subscribe<ClubDevicesUpdatesSubscription, ClubDevicesUpdatesSubscriptionVariables>({
        query: ClubDevicesUpdatesDocument,
        variables: { clubId },
      })
      .subscribe({
        next: (result) => {
          const update = result.data?.clubDevicesUpdates;

          if (!update) return;

          const timestamp = Date.now();

          statusCacheRef.current.set(update.deviceId, update);
          statusTimestampsRef.current.set(update.deviceId, timestamp);

          if (!isMountedRef.current) return;
          setVersion((v) => v + 1);
        },
        error: (error) => {
          logger.error(
            'Device status subscription error',
            'useDeviceStatusSubscription',
            error instanceof Error ? error : new Error(String(error)),
            { clubId }
          );
        },
      });

    const checkLoading = () => {
      if (!isMountedRef.current) return;

      const start = subscriptionStartTimeRef.current;

      if (!start) {
        setIsLoading(false);

        return;
      }

      const elapsed = Date.now() - start;

      if (elapsed < LOADING_DURATION_MS) {
        setIsLoading(true);
      } else {
        setIsLoading(false);
      }
    };

    checkLoading();

    const interval = setInterval(() => {
      checkLoading();
    }, 1000);

    const timeout = setTimeout(() => {
      if (isMountedRef.current) {
        setIsLoading(false);
      }
    }, LOADING_DURATION_MS);

    return () => {
      isMountedRef.current = false;
      subscription.unsubscribe();
      clearInterval(interval);
      clearTimeout(timeout);
    };
  }, [apolloClient, clubId]);

  const deviceStatusById = useMemo(() => {
    void version;
    const obj: Record<string, { update: DeviceUpdate; receivedAt: number }> = {};

    for (const [deviceId, update] of statusCacheRef.current.entries()) {
      const receivedAt = statusTimestampsRef.current.get(deviceId);

      if (!receivedAt) continue;
      obj[deviceId] = { update, receivedAt };
    }

    return obj;
  }, [version]);

  return {
    isLoading,
    deviceStatusById,
  };
}
