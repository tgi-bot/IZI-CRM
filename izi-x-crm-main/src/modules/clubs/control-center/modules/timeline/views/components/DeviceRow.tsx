import React from 'react';
import type { ReactNode } from 'react';
import { Tooltip } from 'antd';
import { DeviceCommandDropdown } from '../../../send-command/views/DeviceCommandDropdown';
import { DeviceType, SessionStatus } from '@graphql/generated/graphql';
import type { TimelineStatusIconVm } from '../timelineViewModelTypes';
import type { SessionFieldsFragment, DeviceHoldFieldsFragment } from '@graphql/generated/graphql';
import type { MessageKey } from '@/src/generated/messages';
import { cn } from '@/src/components';
import type { DeviceActionsContext } from '../../../../types';
import { getDeviceTypeIconElement } from '@/src/components';
import { useFragment as getFragmentData } from '@graphql/generated/fragment-masking';
import { SessionDeviceFieldsFragmentDoc } from '@graphql/generated/graphql';

interface DeviceRowProps {
  device: {
    id: string;
    name: string;
    type: string;
  };
  actions: DeviceActionsContext;
  statusIcon: TimelineStatusIconVm | null;
  diskProtectedIcon: TimelineStatusIconVm | null;
  sessions?: SessionFieldsFragment[];
  holds?: DeviceHoldFieldsFragment[];
  currentTime?: Date;
  t: (id: MessageKey) => string;
  onStatusIconClick: (ctx: DeviceActionsContext) => void;
  onDiskProtectedIconClick: (ctx: DeviceActionsContext) => void;
  onCreateHold?: (deviceId: string) => void;
  onDeviceClick?: (deviceId: string) => void;
}

function formatTimeRemaining(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return `${hours}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

function getDeviceStatus(
  deviceId: string,
  sessions: SessionFieldsFragment[] | undefined,
  holds: DeviceHoldFieldsFragment[] | undefined,
  currentTime: Date | undefined
): { type: 'free' | 'occupied' | 'hold'; timeRemaining?: string } {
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

  return { type: 'free' };
}

export function DeviceRow({
  device,
  actions,
  statusIcon,
  diskProtectedIcon,
  sessions,
  holds,
  currentTime,
  t,
  onStatusIconClick,
  onDiskProtectedIconClick,
  onCreateHold,
  onDeviceClick,
}: DeviceRowProps): ReactNode {
  const [now, setNow] = React.useState(() => currentTime || new Date());

  React.useEffect(() => {
    if (!currentTime) return;

    setNow(currentTime);
    const interval = setInterval(() => {
      setNow(new Date());
    }, 1000);

    return () => clearInterval(interval);
  }, [currentTime]);

  const deviceStatus = React.useMemo(
    () => getDeviceStatus(device.id, sessions, holds, now),
    [device.id, sessions, holds, now]
  );

  const statusText = React.useMemo(() => {
    if (deviceStatus.type === 'occupied' && deviceStatus.timeRemaining) {
      return `${t('controlCenter.device.status.occupied')} (${deviceStatus.timeRemaining})`;
    }

    if (deviceStatus.type === 'hold' && deviceStatus.timeRemaining) {
      return `${t('controlCenter.device.status.hold')} (${deviceStatus.timeRemaining})`;
    }

    return t('controlCenter.device.status.free');
  }, [deviceStatus, t]);

  const statusColor = React.useMemo(() => {
    if (deviceStatus.type === 'occupied') return 'text-red-500';
    if (deviceStatus.type === 'hold') return 'text-orange-500';

    return 'text-gray-500';
  }, [deviceStatus.type]);

  const isFree = deviceStatus.type === 'free';
  const canClick = isFree && onDeviceClick;

  return (
    <div className="h-[56px] border-b border-border flex items-center px-4 bg-card group hover:bg-muted/50 transition-colors justify-between">
      <div className="flex items-center gap-2 shrink-0 min-w-0 flex-1">
        {getDeviceTypeIconElement(device.type as DeviceType, 16, 'flex-shrink-0')}
        <div className="flex flex-col min-w-0 flex-1">
          <span
            className={cn(
              'text-sm font-medium truncate',
              canClick && 'underline cursor-pointer hover:text-primary transition-colors'
            )}
            onClick={canClick ? () => onDeviceClick(device.id) : undefined}
          >
            {device.name}
          </span>
          <span className={cn('text-xs', statusColor)}>{statusText}</span>
        </div>
      </div>
      <div className="flex items-center gap-3 shrink-0">
        <div className="flex items-center gap-2">
          {statusIcon && (
            <Tooltip title={statusIcon.tooltip} mouseEnterDelay={0}>
              <div
                className={cn(
                  actions.hasActive && actions.deviceState.status !== 'loading'
                    ? 'cursor-pointer'
                    : 'cursor-help',
                  statusIcon.color
                )}
                onClick={() => onStatusIconClick(actions)}
              >
                {statusIcon.icon}
              </div>
            </Tooltip>
          )}
          {diskProtectedIcon && (
            <Tooltip title={diskProtectedIcon.tooltip} mouseEnterDelay={0}>
              <div
                className={cn('cursor-pointer', diskProtectedIcon.color)}
                onClick={() => onDiskProtectedIconClick(actions)}
              >
                {diskProtectedIcon.icon}
              </div>
            </Tooltip>
          )}
        </div>
        <DeviceCommandDropdown
          deviceId={device.id}
          hasActiveSessionOrHold={actions.hasActive}
          onCreateHold={onCreateHold}
        />
      </div>
    </div>
  );
}
