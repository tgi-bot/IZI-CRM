import { useEffect } from 'react';

const MONITOR_INTERVAL_MS = 60 * 1000;

// Global throttle across hook remounts (and across multiple monitors, if any).
// WHY: When this effect remounts it does `tick()` immediately; without a global guard
// we can end up calling `assertHealthy()` twice back-to-back ("now then now").
let lastHealthCheckStartedAtMs = 0;
let healthCheckInFlight: Promise<void> | null = null;

async function runHealthCheckThrottled(cashbox: { assertHealthy: () => Promise<void> }) {
  const now = Date.now();

  if (healthCheckInFlight) {
    return healthCheckInFlight;
  }

  // Throttle globally to at most once per monitor interval.
  if (now - lastHealthCheckStartedAtMs < MONITOR_INTERVAL_MS) {
    return;
  }

  lastHealthCheckStartedAtMs = now;
  healthCheckInFlight = cashbox.assertHealthy().finally(() => {
    healthCheckInFlight = null;
  });

  return healthCheckInFlight;
}

export function useMonitorHealthEffect(cashbox: { assertHealthy: () => Promise<void> }) {
  useEffect(() => {
    const tick = async () => {
      try {
        await runHealthCheckThrottled(cashbox);
      } catch {
        // Notifications are handled by `assertHealthy()`.
        // In monitor mode we intentionally ignore the error to keep the interval running.
      }
    };

    void tick();
    const id = window.setInterval(() => void tick(), MONITOR_INTERVAL_MS);

    return () => {
      window.clearInterval(id);
    };
  }, [cashbox]);
}
