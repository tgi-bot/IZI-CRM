import { createElement } from 'react';
import { Lock, Unlock, WifiOff, ShieldOff, Shield, HelpCircle, Loader2 } from 'lucide-react';
import type { ReactNode } from 'react';
import { PcStatus, DiskProtectedStatus, SessionStatus } from '@graphql/generated/graphql';
import type { SessionFieldsFragment, DeviceHoldFieldsFragment } from '@graphql/generated/graphql';
import { useFragment as getFragmentData } from '@graphql/generated/fragment-masking';
import { SessionDeviceFieldsFragmentDoc } from '@graphql/generated/graphql';
import type { DeviceState } from '../../../types';

export interface DeviceStatusIconProps {
  icon: ReactNode;
  color: string;
  tooltip: string;
}

export function hasActiveSessionOrHold(
  deviceId: string,
  sessions: SessionFieldsFragment[],
  holds: DeviceHoldFieldsFragment[],
  currentTime: Date
): boolean {
  const currentTimeMs = currentTime.getTime();

  const hasActiveSession = sessions.some((session) => {
    if (session.status !== SessionStatus.Active && session.status !== SessionStatus.Started) {
      return false;
    }

    return session.sessionDevices.some((sd) => {
      const sessionDevice = getFragmentData(SessionDeviceFieldsFragmentDoc, sd);

      if (sessionDevice.deviceId !== deviceId || sessionDevice.actualEndAt) {
        return false;
      }

      const startTime = new Date(sessionDevice.plannedStartAt).getTime();
      const endTime = new Date(sessionDevice.plannedEndAt).getTime();

      return currentTimeMs >= startTime && currentTimeMs <= endTime;
    });
  });

  if (hasActiveSession) return true;

  const hasActiveHold = holds.some((hold) => {
    if (hold.deviceId !== deviceId) return false;

    const startTime = new Date(hold.startAt).getTime();
    const endTime = new Date(hold.endAt).getTime();

    return currentTimeMs >= startTime && currentTimeMs <= endTime;
  });

  return hasActiveHold;
}

export function getDeviceStatusIcon(
  deviceState: DeviceState,
  hasActiveSessionOrHold: boolean
): DeviceStatusIconProps | null {
  if (deviceState.status === 'loading') {
    return {
      icon: createElement(Loader2, { size: 16, className: 'animate-spin' }),
      color: 'text-muted-foreground',
      tooltip: 'controlCenter.devices.status.loading',
    };
  }

  if (deviceState.status === 'unknown' || deviceState.status === 'expired') {
    return {
      icon: createElement(HelpCircle, { size: 16 }),
      color: 'text-slate-400',
      tooltip: 'controlCenter.devices.status.unknown',
    };
  }

  const pcStatus = deviceState.pcStatus;

  switch (pcStatus) {
    case PcStatus.Off:
      return {
        icon: createElement(WifiOff, { size: 16 }),
        color: 'text-slate-500',
        tooltip: 'controlCenter.devices.status.off',
      };

    case PcStatus.Locked:
      return {
        icon: createElement(Lock, { size: 16 }),
        color: 'text-slate-500',
        tooltip: 'controlCenter.devices.status.locked',
      };

    case PcStatus.Unlocked:
      return {
        icon: createElement(Unlock, { size: 16 }),
        color: hasActiveSessionOrHold ? 'text-emerald-500' : 'text-red-500',
        tooltip: hasActiveSessionOrHold
          ? 'controlCenter.devices.status.unlocked'
          : 'controlCenter.devices.status.unlockedWithoutSession',
      };

    default:
      return null;
  }
}

export function getDiskProtectedIcon(deviceState: DeviceState): DeviceStatusIconProps | null {
  const diskProtected = deviceState.diskProtected;

  if (diskProtected === DiskProtectedStatus.Off) {
    return {
      icon: createElement(ShieldOff, { size: 16 }),
      color: 'text-red-500',
      tooltip: 'controlCenter.devices.status.diskProtectedOff',
    };
  }

  if (diskProtected === DiskProtectedStatus.On) {
    return {
      icon: createElement(Shield, { size: 16 }),
      color: 'text-emerald-500',
      tooltip: 'controlCenter.devices.status.diskProtectedOn',
    };
  }

  return null;
}
