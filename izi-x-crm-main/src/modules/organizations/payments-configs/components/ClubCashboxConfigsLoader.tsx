import { useCallback, useEffect, useRef } from 'react';
import * as React from 'react';
import type { ClubBasicFieldsFragment } from '@graphql/generated/graphql';
import { ClubCashboxConfigItem } from './ClubCashboxConfigItem';

interface ClubCashboxConfigsLoaderProps {
  clubs: ClubBasicFieldsFragment[];
  onConfigLoaded: (clubId: string, config: { id: string; name: string } | null) => void;
  onLoadingChange: (loading: boolean) => void;
}

export function ClubCashboxConfigsLoader({
  clubs,
  onConfigLoaded,
  onLoadingChange,
}: ClubCashboxConfigsLoaderProps) {
  const loadingStates = useRef<Record<string, boolean>>({});
  const onConfigLoadedRef = useRef(onConfigLoaded);
  const onLoadingChangeRef = useRef(onLoadingChange);

  useEffect(() => {
    onConfigLoadedRef.current = onConfigLoaded;
    onLoadingChangeRef.current = onLoadingChange;
  }, [onConfigLoaded, onLoadingChange]);

  const updateLoadingState = useCallback((clubId: string, loading: boolean) => {
    const prevHasAnyLoading = Object.values(loadingStates.current).some((l) => l);

    loadingStates.current[clubId] = loading;
    const hasAnyLoading = Object.values(loadingStates.current).some((l) => l);

    if (hasAnyLoading !== prevHasAnyLoading) {
      onLoadingChangeRef.current(hasAnyLoading);
    }
  }, []);

  const callbacksMapRef = useRef<
    Map<
      string,
      {
        onConfigLoaded: (config: { id: string; name: string } | null) => void;
        onLoadingChange: (loading: boolean) => void;
      }
    >
  >(new Map());

  useEffect(() => {
    clubs.forEach((club) => {
      if (!callbacksMapRef.current.has(club.id)) {
        callbacksMapRef.current.set(club.id, {
          onConfigLoaded: (config) => {
            onConfigLoadedRef.current(club.id, config);
          },
          onLoadingChange: (loading) => {
            updateLoadingState(club.id, loading);
          },
        });
      }
    });

    const currentClubIds = new Set(clubs.map((c) => c.id));

    for (const [clubId] of callbacksMapRef.current) {
      if (!currentClubIds.has(clubId)) {
        callbacksMapRef.current.delete(clubId);
        delete loadingStates.current[clubId];
      }
    }
  }, [clubs, updateLoadingState]);

  return (
    <>
      {clubs.map((club) => {
        const callbacks = callbacksMapRef.current.get(club.id);

        if (!callbacks) return null;

        return (
          <ClubCashboxConfigItem
            key={club.id}
            clubId={club.id}
            onConfigLoaded={callbacks.onConfigLoaded}
            onLoadingChange={callbacks.onLoadingChange}
          />
        );
      })}
    </>
  );
}
