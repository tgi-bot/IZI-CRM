import type { ReactNode } from 'react';
import type { DeviceActionsContext } from '../../../types';
import type { SessionFieldsFragment, DeviceHoldFieldsFragment } from '@graphql/generated/graphql';

export interface TimelineHeaderItemVm {
  key: string;
  display: string;
  dayLabel: string | null;
}

export interface TimelineStatusIconVm {
  icon: ReactNode;
  color: string;
  tooltip: string;
}

export interface TimelineDeviceRowVm {
  device: {
    id: string;
    name: string;
    type: string;
  };
  actions: DeviceActionsContext;
  statusIcon: TimelineStatusIconVm | null;
  diskProtectedIcon: TimelineStatusIconVm | null;
  sessions: SessionFieldsFragment[];
  holds: DeviceHoldFieldsFragment[];
}

export type TimelineCardVm =
  | {
      kind: 'session';
      key: string;
      sessionId: string;
      sessionDeviceId: string;
      statusLabel: string;
      colorClass: string;
      clamped: { left: number; width: number };
    }
  | {
      kind: 'hold';
      key: string;
      holdId: string;
      reason: string;
      clamped: { left: number; width: number };
    };

export interface TimelineRowVm {
  deviceId: string;
  cards: TimelineCardVm[];
}

export interface TimelineZoneSectionVm {
  key: string;
  headerLabel: string;
  count: number;
  devices: TimelineDeviceRowVm[];
  rows: TimelineRowVm[];
}
