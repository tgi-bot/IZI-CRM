import { useCallback } from 'react';
import { DeviceCommand, PcStatus } from '@graphql/generated/graphql';
import { useDeviceCommand } from '../../send-command/hooks/useDeviceCommand';
import { useToggleDiskProtection } from '../../toggle-disk-protection';
import type { DeviceActionsContext } from '../../../types';

export function useTimelineDeviceActions() {
  const { sendCommand, isCommandLoading } = useDeviceCommand();
  const toggleDiskProtection = useToggleDiskProtection({ sendCommand, isCommandLoading });

  const handleStatusIconClick = useCallback(
    async (ctx: DeviceActionsContext) => {
      if (!ctx.hasActive || !ctx.deviceState.pcStatus) return;

      const pcStatus = ctx.deviceState.pcStatus;

      if (pcStatus === PcStatus.Locked) {
        await sendCommand(ctx.deviceId, DeviceCommand.Unlock);
      } else if (pcStatus === PcStatus.Unlocked) {
        await sendCommand(ctx.deviceId, DeviceCommand.Lock);
      }
    },
    [sendCommand]
  );

  return {
    handleStatusIconClick,
    toggleDiskProtection,
  };
}
