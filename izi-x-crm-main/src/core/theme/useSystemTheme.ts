import { useSyncExternalStore } from 'react';
import type { Theme } from './types';

const DARK_QUERY = '(prefers-color-scheme: dark)';

let cachedMql: MediaQueryList | null | undefined;

function getMql(): MediaQueryList | null {
  if (cachedMql !== undefined) return cachedMql;

  if (typeof window === 'undefined' || !window.matchMedia) {
    cachedMql = null;

    return cachedMql;
  }

  cachedMql = window.matchMedia(DARK_QUERY);

  return cachedMql;
}

function subscribe(onStoreChange: () => void): () => void {
  const mql = getMql();

  if (!mql) return () => {};

  const handler = () => onStoreChange();

  // Modern browsers (and modern TS DOM types)
  if (typeof mql.addEventListener === 'function') {
    mql.addEventListener('change', handler);

    return () => mql.removeEventListener('change', handler);
  }

  // Legacy Safari
  mql.addListener(handler);

  return () => {
    mql.removeListener(handler);
  };
}

function getSnapshot(): boolean {
  const mql = getMql();

  return mql ? mql.matches : false;
}

export function useSystemTheme(): Theme {
  const isDark = useSyncExternalStore(
    subscribe,
    getSnapshot,
    () => false // SSR fallback
  );

  return isDark ? 'dark' : 'light';
}
