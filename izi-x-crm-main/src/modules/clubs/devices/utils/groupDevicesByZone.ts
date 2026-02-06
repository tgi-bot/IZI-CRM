import type { DeviceWithAvailability } from '../hooks/useDeviceList';

type ZoneItem = { id: string; name: string };

export type TableRowItem =
  | {
      kind: 'zone';
      zone: ZoneItem;
      devicesCount: number;
    }
  | {
      kind: 'device';
      device: DeviceWithAvailability;
      zone: ZoneItem;
    };
export function groupDevicesByZone(
  devices: DeviceWithAvailability[],
  zones: ZoneItem[],
  getNoZoneLabel: () => string
): TableRowItem[] {
  const byZone = new Map<string, DeviceWithAvailability[]>();

  devices.forEach((device) => {
    const zoneKey = device.zoneId || 'no-zone';
    const bucket = byZone.get(zoneKey) ?? [];

    bucket.push(device);
    byZone.set(zoneKey, bucket);
  });

  const result: TableRowItem[] = [];
  const zoneById = new Map(zones.map((z) => [z.id, z] as const));

  zones.forEach((zone) => {
    const zoneDevices = byZone.get(zone.id);

    if (!zoneDevices || zoneDevices.length === 0) return;

    result.push({ kind: 'zone', zone, devicesCount: zoneDevices.length });
    zoneDevices.forEach((device) => result.push({ kind: 'device', device, zone }));
  });

  for (const [zoneId, zoneDevices] of byZone.entries()) {
    if (zoneId === 'no-zone') continue;
    if (zoneById.has(zoneId)) continue;
    if (zoneDevices.length === 0) continue;

    const zone: ZoneItem = { id: zoneId, name: getNoZoneLabel() };

    result.push({ kind: 'zone', zone, devicesCount: zoneDevices.length });
    zoneDevices.forEach((device) => result.push({ kind: 'device', device, zone }));
  }

  const noZoneDevices = byZone.get('no-zone');

  if (noZoneDevices && noZoneDevices.length > 0) {
    const zone: ZoneItem = { id: 'no-zone', name: getNoZoneLabel() };

    result.push({ kind: 'zone', zone, devicesCount: noZoneDevices.length });
    noZoneDevices.forEach((device) => result.push({ kind: 'device', device, zone }));
  }

  return result;
}
