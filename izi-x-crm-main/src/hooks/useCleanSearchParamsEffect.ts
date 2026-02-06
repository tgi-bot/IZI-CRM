import { useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';

export function useCleanSearchParamsEffect(keys: readonly string[]): void {
  const [searchParams, setSearchParams] = useSearchParams();
  const keysKey = keys.join('\u0000');

  useEffect(() => {
    const hasAny = keys.some((key) => searchParams.has(key));

    if (!hasAny) return;

    const next = new URLSearchParams(searchParams);

    for (const key of keys) {
      next.delete(key);
    }

    setSearchParams(next, { replace: true });
  }, [keysKey, searchParams, setSearchParams]);
}
