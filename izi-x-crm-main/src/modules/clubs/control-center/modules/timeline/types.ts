import type { DeviceHoldFieldsFragment, SessionFieldsFragment } from '@graphql/generated/graphql';
import type { DeviceState } from '../../types';

export interface TimelineRef {
  scrollToNow: () => void;
  scrollToDate: (date: Date) => void;
}

export interface TimelineProps {
  devices: Array<{
    id: string;
    name: string;
    zoneId?: string | null;
    type: string;
  }>;
  zones: Array<{
    id: string;
    name: string;
  }>;
  sessions: SessionFieldsFragment[];
  holds: DeviceHoldFieldsFragment[];
  deviceStates: Record<string, DeviceState>;
  currentTime: Date;
  baseDate: Date;
  hoursPerPixel?: number;
  totalHours?: number;
  isLoading?: boolean;
  onSessionClick?: (sessionId: string) => void;
  onHoldClick?: (holdId: string) => void;
  onCreateHold?: (deviceId: string) => void;
  onDeviceClick?: (deviceId: string) => void;
  selectedDate: Date;
  onPrevDay: () => void;
  onNextDay: () => void;
  onDateChange: (date: import('dayjs').Dayjs | null) => void;
  onNowClick: () => void;
}
