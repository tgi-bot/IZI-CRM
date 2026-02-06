import React from 'react';
import type { FC } from 'react';
import { CalendarCheck, Plus } from 'lucide-react';
import { Button } from '@/src/components';
import { Timeline, type TimelineRef } from '../modules/timeline';
import type { SessionFieldsFragment, DeviceHoldFieldsFragment } from '@graphql/generated/graphql';
import type { Dayjs } from 'dayjs';
import type { MessageKey } from '@/src/generated/messages';
import type { DeviceState } from '../types';

interface ControlCenterViewProps {
  currentTime: Date;
  selectedDate: Date;
  dateTimeRange: { from: Date; to: Date };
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
  holds: DeviceHoldFieldsFragment[];
  holdsLoading: boolean;
  sessions: SessionFieldsFragment[];
  sessionsLoading: boolean;
  deviceStates: Record<string, DeviceState>;
  timelineRef: React.RefObject<TimelineRef>;
  t: (id: MessageKey) => string;
  handlers: {
    onPrevDay: () => void;
    onNextDay: () => void;
    onDateChange: (date: Dayjs | null) => void;
    onNowClick: () => void;
    onOpenBooking: () => void;
    onOpenPlaceOrder: () => void;
    onSessionClick: (sessionId: string) => void;
    onHoldClick: (holdId: string) => void;
    onCreateHold: (deviceId: string) => void;
    onDeviceClick: (deviceId: string) => void;
  };
}

export const ControlCenterView: FC<ControlCenterViewProps> = ({
  currentTime,
  selectedDate,
  dateTimeRange,
  devices,
  zones,
  holds,
  holdsLoading,
  sessions,
  sessionsLoading,
  deviceStates,
  timelineRef,
  t,
  handlers,
}) => {
  // Timeline loading: only holds and sessions (they change when date changes)
  // Devices and zones are loaded once on initial mount
  const timelineLoading = holdsLoading || sessionsLoading;

  return (
    <div className="h-full flex flex-col min-h-0 rounded-2xl border border-border overflow-hidden">
      <div className="flex items-center justify-end p-4 border-b border-border bg-card">
        <div className="flex items-center gap-2">
          <Button
            variant="brand"
            size="sm"
            onClick={() => {
              handlers.onOpenBooking();
            }}
          >
            <CalendarCheck className="h-4 w-4 mr-2" />
            {t('controlCenter.holds.modal.booking.button')}
          </Button>
          <Button
            variant="brand"
            size="sm"
            onClick={() => {
              handlers.onOpenPlaceOrder();
            }}
          >
            <Plus className="h-4 w-4 mr-2" />
            {t('orders.actions.addOrder')}
          </Button>
        </div>
      </div>

      <div className="flex-1 min-h-0 overflow-auto">
        <Timeline
          ref={timelineRef}
          devices={devices}
          zones={zones}
          sessions={sessions}
          holds={holds}
          deviceStates={deviceStates}
          currentTime={currentTime}
          baseDate={dateTimeRange.from}
          hoursPerPixel={120}
          totalHours={48}
          isLoading={timelineLoading}
          onSessionClick={handlers.onSessionClick}
          onHoldClick={handlers.onHoldClick}
          onCreateHold={handlers.onCreateHold}
          onDeviceClick={handlers.onDeviceClick}
          selectedDate={selectedDate}
          onPrevDay={handlers.onPrevDay}
          onNextDay={handlers.onNextDay}
          onDateChange={handlers.onDateChange}
          onNowClick={handlers.onNowClick}
        />
      </div>
    </div>
  );
};
