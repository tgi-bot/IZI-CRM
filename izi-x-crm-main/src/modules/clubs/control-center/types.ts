import type { DiskProtectedStatus, PcStatus } from '@graphql/generated/graphql';

export type DeviceStateStatus = 'loading' | 'expired' | 'unknown' | 'off' | 'locked' | 'unlocked';

export interface DeviceState {
  status: DeviceStateStatus;
  pcStatus: PcStatus | null;
  diskProtected: DiskProtectedStatus | null;
  receivedAt: number | null;
}

export interface DeviceActionsContext {
  deviceId: string;
  deviceState: DeviceState;
  hasActive: boolean;
}
