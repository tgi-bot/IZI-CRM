import type { SessionFieldsFragment, DeviceHoldFieldsFragment } from '@graphql/generated/graphql';
import { SessionStatus } from '@graphql/generated/graphql';
import { useFragment as getFragmentData } from '@graphql/generated/fragment-masking';
import { SessionDeviceFieldsFragmentDoc } from '@graphql/generated/graphql';

export function formatTimeRemaining(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return `${hours}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function getDeviceStatus(
  deviceId: string,
  sessions: SessionFieldsFragment[] | undefined,
  holds: DeviceHoldFieldsFragment[] | undefined,
  currentTime: Date | undefined
): { type: 'free' | 'occupied' | 'hold'; timeRemaining?: string; nextOccupiedAt?: Date } {
  // Same logic as in DeviceRow - return free if data is missing
  if (!sessions || !holds || !currentTime) {
    return { type: 'free' };
  }

  const currentTimeMs = currentTime.getTime();

  // Check for active session
  for (const session of sessions) {
    if (session.status !== SessionStatus.Active && session.status !== SessionStatus.Started) {
      continue;
    }

    for (const sd of session.sessionDevices) {
      const sessionDevice = getFragmentData(SessionDeviceFieldsFragmentDoc, sd);

      if (sessionDevice.deviceId !== deviceId || sessionDevice.actualEndAt) {
        continue;
      }

      const startTime = new Date(sessionDevice.plannedStartAt).getTime();
      const endTime = new Date(
        sessionDevice.effectiveEndAt || sessionDevice.plannedEndAt
      ).getTime();

      if (currentTimeMs >= startTime && currentTimeMs <= endTime) {
        const remaining = endTime - currentTimeMs;

        return { type: 'occupied', timeRemaining: formatTimeRemaining(remaining) };
      }
    }
  }

  // Check for active hold
  for (const hold of holds) {
    if (hold.deviceId !== deviceId) continue;

    const startTime = new Date(hold.startAt).getTime();
    const endTime = new Date(hold.endAt).getTime();

    if (currentTimeMs >= startTime && currentTimeMs <= endTime) {
      const remaining = endTime - currentTimeMs;

      return { type: 'hold' as const, timeRemaining: formatTimeRemaining(remaining) };
    }
  }

  // Check for future sessions/holds to determine "free until"
  let nextOccupiedAt: Date | undefined;
  const allFutureTimes: number[] = [];

  // Future sessions
  for (const session of sessions) {
    for (const sd of session.sessionDevices) {
      const sessionDevice = getFragmentData(SessionDeviceFieldsFragmentDoc, sd);

      if (sessionDevice.deviceId !== deviceId || sessionDevice.actualEndAt) {
        continue;
      }

      const startTime = new Date(sessionDevice.plannedStartAt).getTime();

      if (startTime > currentTimeMs) {
        allFutureTimes.push(startTime);
      }
    }
  }

  // Future holds
  for (const hold of holds) {
    if (hold.deviceId !== deviceId) continue;

    const startTime = new Date(hold.startAt).getTime();

    if (startTime > currentTimeMs) {
      allFutureTimes.push(startTime);
    }
  }

  if (allFutureTimes.length > 0) {
    const nextTime = Math.min(...allFutureTimes);

    nextOccupiedAt = new Date(nextTime);
  }

  return { type: 'free', nextOccupiedAt };
}
