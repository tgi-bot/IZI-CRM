import { useCallback, useMemo } from 'react';

export type StorageKey = string;

/**
 * Hook for localStorage operations
 * Provides typed get/set/remove methods with JSON serialization
 * Use this hook in React components
 */
export const useStorage = () => {
  const get = useCallback(<T>(key: StorageKey, defaultValue: T): T => {
    try {
      const item = localStorage.getItem(key);

      if (item === null) return defaultValue;

      return JSON.parse(item) as T;
    } catch {
      return defaultValue;
    }
  }, []);

  const set = useCallback(<T>(key: StorageKey, value: T): void => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // ignore
    }
  }, []);

  const remove = useCallback((key: StorageKey): void => {
    try {
      localStorage.removeItem(key);
    } catch {
      // ignore
    }
  }, []);

  // WHY: keep stable reference for consumers that depend on storage object identity.
  return useMemo(() => ({ get, set, remove }), [get, set, remove]);
};
