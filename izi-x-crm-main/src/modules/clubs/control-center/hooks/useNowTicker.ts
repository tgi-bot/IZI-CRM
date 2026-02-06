import { useState, useEffect } from 'react';

/**
 * Hook that returns current time and updates it every minute
 * Used for timeline current time indicator
 */
export function useNowTicker(): Date {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const interval = setInterval(() => {
      setNow(new Date());
    }, 60000); // Update every minute (60000 ms)

    return () => clearInterval(interval);
  }, []);

  return now;
}
