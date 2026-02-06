import { useState, useMemo } from 'react';
import { useCurrentClub } from '@/src/pages/crm/hooks';
import { DiskProtectedStatus, PcStatus } from '@graphql/generated/graphql';
import { useDeviceList } from './useDeviceList';
import { useZoneList } from './useZoneList';
import { useDeviceHoldListForTimeline } from './useDeviceHoldListForTimeline';
import { useSessionListForTimeline } from './useSessionListForTimeline';
import { useDeviceStatusSubscription } from './useDeviceStatusSubscription';
import { useNowTicker } from './useNowTicker';
import type { DeviceState } from '../types';

const STATUS_VALIDITY_MS = 2 * 60 * 1000;

export function useControlCenter() {
  const { clubId } = useCurrentClub();
  const currentTime = useNowTicker();

  const [selectedDate, setSelectedDate] = useState(() => {
    const today = new Date();

    today.setHours(0, 0, 0, 0);

    return today;
  });

  const from = new Date(selectedDate);

  from.setHours(0, 0, 0, 0);
  const to = new Date(selectedDate);

  // WHY: Control Center timeline shows 48 hours (selected day + next day)
  to.setDate(to.getDate() + 1);
  to.setHours(23, 59, 59, 999);
  const dateTimeRange = { from, to };

  const deviceList = useDeviceList({
    clubId,
  });

  const zoneList = useZoneList({
    clubId,
  });

  const holdList = useDeviceHoldListForTimeline({
    clubId,
    dateTimeRange,
  });

  const sessionList = useSessionListForTimeline({
    clubId,
    dateTimeRange,
  });

  const deviceStatusSubscription = useDeviceStatusSubscription(clubId);

  const deviceStates: Record<string, DeviceState> = useMemo(() => {
    const states: Record<string, DeviceState> = {};

    for (const device of deviceList.devices) {
      const meta = deviceStatusSubscription.deviceStatusById[device.id];

      if (!meta) {
        states[device.id] = {
          status: deviceStatusSubscription.isLoading ? 'loading' : 'unknown',
          pcStatus: null,
          diskProtected: null,
          receivedAt: null,
        };
        continue;
      }

      const age = currentTime.getTime() - meta.receivedAt;
      const actual = meta.update.actualState;
      const pcStatus = actual?.status ?? null;
      const diskProtected = actual?.diskProtected ?? null;

      let status: DeviceState['status'] = 'unknown';

      if (age > STATUS_VALIDITY_MS) {
        status = 'expired';
      } else if (pcStatus === PcStatus.Off) {
        status = 'off';
      } else if (pcStatus === PcStatus.Locked) {
        status = 'locked';
      } else if (pcStatus === PcStatus.Unlocked) {
        status = 'unlocked';
      }

      states[device.id] = {
        status,
        pcStatus,
        diskProtected:
          diskProtected === DiskProtectedStatus.On || diskProtected === DiskProtectedStatus.Off
            ? diskProtected
            : null,
        receivedAt: meta.receivedAt,
      };
    }

    return states;
  }, [
    deviceList.devices,
    deviceStatusSubscription.deviceStatusById,
    deviceStatusSubscription.isLoading,
    currentTime,
  ]);

  const shiftDate = (days: number) => {
    setSelectedDate((prev) => {
      const newDate = new Date(prev);

      newDate.setDate(newDate.getDate() + days);

      return newDate;
    });
  };

  const setDateToToday = () => {
    const today = new Date();

    today.setHours(0, 0, 0, 0);
    setSelectedDate(today);
  };

  return {
    clubId,
    currentTime,
    selectedDate,
    dateTimeRange,
    devices: deviceList.devices,
    devicesLoading: deviceList.loading,
    zones: zoneList.zones,
    zonesLoading: zoneList.loading,
    holds: holdList.holds,
    holdsLoading: holdList.loading,
    sessions: sessionList.sessions,
    sessionsLoading: sessionList.loading,
    deviceStates,
    dateNavigation: {
      shiftDate,
      setDateToToday,
      setSelectedDate,
    },
  };
}
