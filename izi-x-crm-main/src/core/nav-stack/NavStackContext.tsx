import React, {
  createContext,
  useContext,
  useCallback,
  useSyncExternalStore,
  use,
  useEffect,
  useMemo,
} from 'react';
import type { FC, ReactNode } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import { EntityType } from '@/src/entities/types';
import { NavigationEntryUnion } from './types';
import { buildUrlWithEntity, decodeIdFromUrl } from './url-utils';
import { logger } from '../logger';
import { entityRegistry } from '@/src/entities/registry';
import { useApolloClient } from '@apollo/client/react';

interface NavStackContextValue {
  currentEntity: NavigationEntryUnion | null;
  push: <T extends EntityType>(
    type: T,
    entity: Parameters<(typeof entityRegistry)[T]['encodeEntity']>[0]
  ) => void;
  pop: () => void;
  closeAll: () => void;
}

const NavStackContext = createContext<NavStackContextValue | null>(null);

interface NavStackProviderProps {
  children: ReactNode;
}

// Cache for empty stack to avoid creating new arrays
const EMPTY_STACK: NavigationEntryUnion[] = [];

// Cache for rejected promises (entity not found) to prevent infinite retries
const rejectedPromisesCache = new Map<string, Promise<never>>();

// Helper to safely get stack from history.state
// Returns the same array reference if data hasn't changed (required for useSyncExternalStore)
const getStackFromHistory = (): NavigationEntryUnion[] => {
  const state = history.state as { navStack?: NavigationEntryUnion[] } | null;

  // If navStack exists and is an array, return it directly (it's already cached in history.state)
  if (state?.navStack && Array.isArray(state.navStack)) {
    return state.navStack;
  }

  // Return cached empty array to maintain reference stability
  return EMPTY_STACK;
};

// Subscribers for popstate events
const subscribers = new Set<() => void>();

const subscribe = (callback: () => void): (() => void) => {
  subscribers.add(callback);
  window.addEventListener('popstate', callback);

  return () => {
    subscribers.delete(callback);
    window.removeEventListener('popstate', callback);
  };
};

const notify = (): void => {
  subscribers.forEach((callback) => callback());
};

/**
 * NavStack Provider
 * Manages navigation stack state using history.state as single source of truth
 * Uses useSyncExternalStore to reactively read from history.state
 */
export const NavStackProvider: FC<NavStackProviderProps> = ({ children }) => {
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const stack = useSyncExternalStore(subscribe, getStackFromHistory, getStackFromHistory);

  const push = useCallback(
    <T extends EntityType>(
      type: T,
      entity: Parameters<(typeof entityRegistry)[T]['encodeEntity']>[0]
    ) => {
      const currentStack = getStackFromHistory();
      const id = (entityRegistry[type].encodeEntity as (e: unknown) => Record<string, unknown>)(
        entity
      );
      const newStack = [...currentStack, { type, id } as NavigationEntryUnion];
      const lastEntity = newStack[newStack.length - 1];
      const newUrl = buildUrlWithEntity(location.pathname, lastEntity);

      history.pushState({ ...history.state, navStack: newStack }, '', newUrl);

      notify();
      logger.debug(`Pushed entity: ${type}:${JSON.stringify(id)}`, 'NavStackProvider');
    },
    [location.pathname]
  );

  const pop = useCallback(() => {
    const currentStack = getStackFromHistory();

    if (currentStack.length === 0) {
      logger.warn('Cannot pop from empty stack', 'NavStackProvider');

      return;
    }

    // Clear rejected promises cache when popping entity
    const poppedEntity = currentStack[currentStack.length - 1];

    if (poppedEntity) {
      const cacheKey = `${poppedEntity.type}:${JSON.stringify(poppedEntity.id)}`;

      rejectedPromisesCache.delete(cacheKey);
    }

    const newStack = currentStack.slice(0, -1);
    const lastEntity = newStack.length > 0 ? newStack[newStack.length - 1] : null;
    const newUrl = buildUrlWithEntity(location.pathname, lastEntity);

    history.replaceState({ ...history.state, navStack: newStack }, '', newUrl);

    notify();
    logger.debug('Popped entity from stack', 'NavStackProvider');
  }, [location.pathname]);

  const closeAll = useCallback(() => {
    const currentStack = getStackFromHistory();

    if (currentStack.length === 0) {
      logger.warn('Cannot closeAll from empty stack', 'NavStackProvider');

      return;
    }

    // Clear all rejected promises cache when closing all entities
    rejectedPromisesCache.clear();

    const newUrl = buildUrlWithEntity(location.pathname, null);

    history.replaceState({ ...history.state, navStack: EMPTY_STACK }, '', newUrl);

    notify();
    logger.debug('Closed all entities from stack', 'NavStackProvider');
  }, [location.pathname]);

  const currentEntity = stack.length > 0 ? stack[stack.length - 1] : null;

  // Automatically read search params and open first found entity
  useEffect(() => {
    const currentStack = getStackFromHistory();

    // Only auto-open if stack is empty
    if (currentStack.length > 0) {
      return;
    }

    // Iterate through entityRegistry in definition order
    const entityTypes = Object.keys(entityRegistry) as EntityType[];

    for (const entityType of entityTypes) {
      const registryEntry = entityRegistry[entityType];
      const paramName = registryEntry.paramName;
      const encodedId = searchParams.get(paramName);

      if (encodedId) {
        const decodedId = decodeIdFromUrl(encodedId);

        if (decodedId) {
          // Decode entity from ID and push to stack
          // Type assertion needed because decodeIdFromUrl returns Record<string, unknown>
          // but decodeEntity expects specific ID type for each entity type
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          (registryEntry.decodeEntity as (id: any) => Promise<unknown>)(decodedId)
            .then((entity) => {
              if (entity === null) {
                logger.error(
                  `Entity not found: ${entityType}:${JSON.stringify(decodedId)}`,
                  'NavStackProvider'
                );

                return;
              }

              // Check stack is still empty before pushing (avoid race conditions)
              const stackAtPush = getStackFromHistory();

              if (stackAtPush.length === 0) {
                // Type assertion needed because TypeScript can't properly infer union types
                push(
                  entityType,
                  entity as Parameters<
                    (typeof entityRegistry)[typeof entityType]['encodeEntity']
                  >[0]
                );
              }
            })
            .catch((error) => {
              logger.error(
                `Failed to decode entity from URL: ${error.message}`,
                'NavStackProvider'
              );
            });

          // Only open first found entity
          break;
        }
      }
    }
  }, [searchParams, push]);

  return (
    <NavStackContext.Provider
      value={{
        currentEntity,
        push,
        pop,
        closeAll,
      }}
    >
      {children}
    </NavStackContext.Provider>
  );
};

export const useNavStack = (): NavStackContextValue => {
  const context = useContext(NavStackContext);

  if (!context) {
    throw new Error('useNavStack must be used within NavStackProvider');
  }

  return context;
};

/**
 * Helper type to extract return type from decodeEntity function
 */
type DecodeEntityReturn<T extends EntityType> = NonNullable<
  Awaited<ReturnType<(typeof entityRegistry)[T]['decodeEntity']>>
>;

/**
 * Hook that fetches and returns the current entity
 * Uses Suspense approach with use() to handle Promise
 * TypeScript automatically infers the return type based on EntityType
 * Apollo Client handles data caching
 */
export const useCurrentEntity = <T extends EntityType>(type: T): DecodeEntityReturn<T> => {
  const { currentEntity } = useNavStack();
  const apolloClient = useApolloClient();

  if (!currentEntity) {
    throw new Error('No current entity in navigation stack');
  }

  if (currentEntity.type !== type) {
    throw new Error(`Entity type mismatch: expected ${type}, got ${currentEntity.type}`);
  }

  if (!currentEntity.id) {
    throw new Error('Entity id is missing');
  }

  // Cache Promise to avoid creating new promises on every render
  // use() requires promises to be stable across renders
  const promise = useMemo(() => {
    const cacheKey = `${type}:${JSON.stringify(currentEntity.id)}`;

    // Check if we already have a rejected promise for this entity (not found)
    const cachedRejected = rejectedPromisesCache.get(cacheKey);

    if (cachedRejected) {
      return cachedRejected;
    }

    const decodeFn = entityRegistry[type].decodeEntity;
    // Type assertion needed because currentEntity.id is NavigationEntryUnion['id']
    // but decodeFn expects the specific ID type for this entity type
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const promise = decodeFn(apolloClient, currentEntity.id as any)
      .then((data) => {
        if (data === null) {
          const error = new Error(`Entity not found: ${type}:${JSON.stringify(currentEntity.id)}`);

          // Cache rejected promise to prevent infinite retries
          rejectedPromisesCache.set(cacheKey, Promise.reject(error));
          throw error;
        }

        // Remove from cache if entity was found (in case it was previously not found)
        rejectedPromisesCache.delete(cacheKey);

        return data;
      })
      .catch((error) => {
        // Cache rejected promise to prevent infinite retries
        rejectedPromisesCache.set(cacheKey, Promise.reject(error));
        throw error;
      });

    return promise;
  }, [type, currentEntity.id, apolloClient]);

  // use() handles Promise: returns data if resolved, suspends if pending
  return use(promise) as DecodeEntityReturn<T>;
};
