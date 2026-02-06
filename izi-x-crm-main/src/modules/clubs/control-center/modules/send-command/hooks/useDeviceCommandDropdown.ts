import { useCallback } from 'react';
import { logger } from '@/src/core';
import { DeviceCommand } from '@graphql/generated/graphql';
import { useDeviceCommand } from './useDeviceCommand';

export interface UseDeviceCommandDropdownParams {
  deviceId: string;
  onCommandComplete?: () => void;
}

export function useDeviceCommandDropdown(params: UseDeviceCommandDropdownParams) {
  const { sendCommand, isCommandLoading } = useDeviceCommand();

  const runCommand = useCallback(
    async (command: DeviceCommand) => {
      try {
        await sendCommand(params.deviceId, command);
        params.onCommandComplete?.();
      } catch (err) {
        logger.error(
          'Failed to send command',
          'useDeviceCommandDropdown',
          err instanceof Error ? err : new Error(String(err)),
          {
            deviceId: params.deviceId,
            command,
          }
        );
        throw err;
      }
    },
    [params.deviceId, params.onCommandComplete, sendCommand]
  );

  return {
    runCommand,
    isCommandLoading: (command: DeviceCommand) => isCommandLoading(params.deviceId, command),
  };
}
