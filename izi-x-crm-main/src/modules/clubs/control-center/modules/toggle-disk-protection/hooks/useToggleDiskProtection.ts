import { useCallback, useMemo, useState } from 'react';
import { DeviceCommand, DiskProtectedStatus } from '@graphql/generated/graphql';
import type { DeviceActionsContext } from '../../../types';

export type DiskProtectionConfirmState = {
  deviceId: string;
  type: 'on' | 'off';
} | null;

export interface UseToggleDiskProtectionDeps {
  sendCommand: (deviceId: string, command: DeviceCommand) => Promise<boolean>;
  isCommandLoading: (deviceId: string, command: DeviceCommand) => boolean;
}

export function useToggleDiskProtection(deps: UseToggleDiskProtectionDeps) {
  const [confirm, setConfirm] = useState<DiskProtectionConfirmState>(null);

  const onDiskProtectedIconClick = useCallback((ctx: DeviceActionsContext) => {
    if (!ctx.deviceState.diskProtected) return;

    const diskProtected = ctx.deviceState.diskProtected;

    if (diskProtected === DiskProtectedStatus.Off) {
      setConfirm({ deviceId: ctx.deviceId, type: 'on' });

      return;
    }

    if (diskProtected === DiskProtectedStatus.On) {
      setConfirm({ deviceId: ctx.deviceId, type: 'off' });
    }
  }, []);

  const close = useCallback(() => setConfirm(null), []);

  const confirmCommand = useMemo(() => {
    if (!confirm) return null;

    return confirm.type === 'on' ? DeviceCommand.DiskProtectionOn : DeviceCommand.DiskProtectionOff;
  }, [confirm]);

  const isConfirmLoading = useMemo(() => {
    if (!confirm || !confirmCommand) return false;

    return deps.isCommandLoading(confirm.deviceId, confirmCommand);
  }, [confirm, confirmCommand, deps]);

  const onConfirm = useCallback(async () => {
    if (!confirm || !confirmCommand) return;

    await deps.sendCommand(confirm.deviceId, confirmCommand);
    setConfirm(null);
  }, [confirm, confirmCommand, deps]);

  return {
    confirm,
    isConfirmLoading,
    handlers: {
      onDiskProtectedIconClick,
      close,
      confirm: onConfirm,
    },
  };
}
