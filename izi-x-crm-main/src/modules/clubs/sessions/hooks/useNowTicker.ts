import { useEffect, useState } from 'react';

export function useNowTicker(params?: { enabled?: boolean; intervalMs?: number }): number {
  const enabled = params?.enabled ?? true;
  const intervalMs = params?.intervalMs ?? 1000;

  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!enabled) return;

    const interval = setInterval(() => {
      setNow(Date.now());
    }, intervalMs);

    return () => clearInterval(interval);
  }, [enabled, intervalMs]);

  return now;
}
