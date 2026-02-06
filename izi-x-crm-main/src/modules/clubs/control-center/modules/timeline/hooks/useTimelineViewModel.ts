import { useMemo } from 'react';
import { useFragment as getFragmentData } from '@graphql/generated/fragment-masking';
import { SessionDeviceFieldsFragmentDoc } from '@graphql/generated/graphql';
import type { DeviceHoldFieldsFragment, SessionFieldsFragment } from '@graphql/generated/graphql';
import type { IntlShape } from 'react-intl';
import type { MessageKey } from '@/src/generated/messages';
import { getDeviceStatusIcon, getDiskProtectedIcon } from '../utils/deviceStatusUtils';
import { buildHoursArray, clampToRange } from '../utils/timelineDataUtils';
import { getCardSegments } from '../utils/timelineUtils';
import { hasActiveSessionOrHold } from '../utils/deviceStatusUtils';
import type { DeviceActionsContext, DeviceState } from '../../../types';
import { SessionStatus } from '@graphql/generated/graphql';
import { formatEnumLabel, getSessionColor } from '@/src/components';
import type {
  TimelineHeaderItemVm,
  TimelineZoneSectionVm,
  TimelineCardVm,
  TimelineDeviceRowVm,
} from '../views/timelineViewModelTypes';

interface Device {
  id: string;
  name: string;
  zoneId?: string | null;
  type: string;
}

export interface UseTimelineViewModelParams {
  intl: IntlShape;
  t: (id: MessageKey) => string;

  devices: Device[];
  zones: Array<{ id: string; name: string }>;
  sessions: SessionFieldsFragment[];
  holds: DeviceHoldFieldsFragment[];
  currentTime: Date;
  baseDate: Date;
  totalHours: number;
  hoursPerPixel: number;
  timelineWidth: number;

  deviceStates: Record<string, DeviceState>;
}

export function useTimelineViewModel(params: UseTimelineViewModelParams) {
  const {
    intl,
    t,
    devices,
    zones,
    sessions,
    holds,
    currentTime,
    baseDate,
    totalHours,
    hoursPerPixel,
    timelineWidth,
    deviceStates,
  } = params;

  const headerItems: TimelineHeaderItemVm[] = useMemo(() => {
    const hours = buildHoursArray(totalHours, baseDate);

    return hours.map((item) => ({
      key: `${item.fullDate.toISOString()}`,
      display: item.display,
      dayLabel:
        item.hourOfDay === 0
          ? intl.formatDate(item.fullDate, { day: '2-digit', month: 'short' })
          : null,
    }));
  }, [totalHours, baseDate, intl]);

  const sections: TimelineZoneSectionVm[] = useMemo(() => {
    const sessionsByDeviceId = new Map<string, SessionFieldsFragment[]>();

    sessions.forEach((session) => {
      const seen = new Set<string>();

      session.sessionDevices.forEach((sd) => {
        const sessionDevice = getFragmentData(SessionDeviceFieldsFragmentDoc, sd);
        const deviceId = sessionDevice.deviceId;

        if (!deviceId || seen.has(deviceId)) return;
        seen.add(deviceId);
        const arr = sessionsByDeviceId.get(deviceId);

        if (arr) arr.push(session);
        else sessionsByDeviceId.set(deviceId, [session]);
      });
    });

    const holdsByDeviceId = new Map<string, DeviceHoldFieldsFragment[]>();

    holds.forEach((hold) => {
      const arr = holdsByDeviceId.get(hold.deviceId);

      if (arr) arr.push(hold);
      else holdsByDeviceId.set(hold.deviceId, [hold]);
    });

    const devicesByZone = new Map<string | null, Device[]>();

    devices.forEach((device) => {
      const zoneId = device.zoneId || null;

      if (!devicesByZone.has(zoneId)) devicesByZone.set(zoneId, []);
      devicesByZone.get(zoneId)!.push(device);
    });

    const buildDeviceRowVm = (device: Device): TimelineDeviceRowVm => {
      const deviceSessions = sessionsByDeviceId.get(device.id) ?? [];
      const deviceHolds = holdsByDeviceId.get(device.id) ?? [];
      const deviceState = deviceStates[device.id];
      const hasActive = hasActiveSessionOrHold(device.id, deviceSessions, deviceHolds, currentTime);

      const statusIcon = deviceState ? getDeviceStatusIcon(deviceState, hasActive) : null;
      const diskProtectedIcon = deviceState ? getDiskProtectedIcon(deviceState) : null;

      const actions: DeviceActionsContext = {
        deviceId: device.id,
        deviceState:
          deviceState ??
          ({
            status: 'unknown',
            pcStatus: null,
            diskProtected: null,
            receivedAt: null,
          } satisfies DeviceState),
        hasActive,
      };

      return {
        device: { id: device.id, name: device.name, type: device.type },
        actions,
        statusIcon: statusIcon
          ? {
              icon: statusIcon.icon,
              color: statusIcon.color,
              tooltip: t(statusIcon.tooltip as MessageKey),
            }
          : null,
        diskProtectedIcon: diskProtectedIcon
          ? {
              icon: diskProtectedIcon.icon,
              color: diskProtectedIcon.color,
              tooltip: t(diskProtectedIcon.tooltip as MessageKey),
            }
          : null,
        sessions: deviceSessions,
        holds: deviceHolds,
      };
    };

    const buildCards = (device: Device): TimelineCardVm[] => {
      const cards: TimelineCardVm[] = [];

      const deviceSessions = sessionsByDeviceId.get(device.id) ?? [];

      deviceSessions.forEach((session) => {
        session.sessionDevices.forEach((sd) => {
          const sessionDevice = getFragmentData(SessionDeviceFieldsFragmentDoc, sd);

          if (sessionDevice.deviceId !== device.id) return;

          const segments = getCardSegments(
            new Date(sessionDevice.plannedStartAt),
            new Date(sessionDevice.effectiveEndAt),
            baseDate,
            hoursPerPixel
          );
          const clamped = clampToRange(segments, timelineWidth);

          if (!clamped) return;

          cards.push({
            kind: 'session',
            key: sessionDevice.id,
            sessionId: session.id,
            sessionDeviceId: sessionDevice.id,
            statusLabel: formatEnumLabel(intl, SessionStatus, session.status),
            colorClass: getSessionColor(session.status),
            clamped,
          });
        });
      });

      const deviceHolds = holdsByDeviceId.get(device.id) ?? [];

      deviceHolds.forEach((hold) => {
        const segments = getCardSegments(
          new Date(hold.startAt),
          new Date(hold.endAt),
          baseDate,
          hoursPerPixel
        );
        const clamped = clampToRange(segments, timelineWidth);

        if (!clamped) return;

        cards.push({
          kind: 'hold',
          key: hold.id,
          holdId: hold.id,
          reason: hold.reason,
          clamped,
        });
      });

      return cards;
    };

    const sectionsAcc: TimelineZoneSectionVm[] = [];

    zones.forEach((zone) => {
      const zoneDevices = devicesByZone.get(zone.id) ?? [];

      if (zoneDevices.length === 0) return;

      sectionsAcc.push({
        key: zone.id,
        headerLabel: zone.name,
        count: zoneDevices.length,
        devices: zoneDevices.map(buildDeviceRowVm),
        rows: zoneDevices.map((d) => ({ deviceId: d.id, cards: buildCards(d) })),
      });
    });

    const noZoneDevices = devicesByZone.get(null) ?? [];

    if (noZoneDevices.length > 0) {
      sectionsAcc.push({
        key: 'no-zone',
        headerLabel: t('controlCenter.devices.noZone'),
        count: noZoneDevices.length,
        devices: noZoneDevices.map(buildDeviceRowVm),
        rows: noZoneDevices.map((d) => ({ deviceId: d.id, cards: buildCards(d) })),
      });
    }

    return sectionsAcc;
  }, [
    devices,
    zones,
    sessions,
    holds,
    currentTime,
    deviceStates,
    baseDate,
    hoursPerPixel,
    timelineWidth,
    intl,
    t,
  ]);

  return {
    headerItems,
    sections,
  };
}
