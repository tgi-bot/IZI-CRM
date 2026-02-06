import React, { useState } from 'react';
import type { FC } from 'react';
import { Tag, Checkbox } from 'antd';
import { Button, FieldError, getDeviceTypeIconElement } from '@/src/components';
import type { DeviceFieldsFragment, ZoneFieldsFragment } from '@graphql/generated/graphql';
import { cn } from '@/src/components';

export interface TargetSelectorLabels {
  selectAll: string;
  clearAll: string;
  selectedCount: (params: { selected: number; total: number }) => string;
  devicesCount: (params: { count: number }) => string;
  noDevicesInZone: string;
}

export interface TargetSelectorProps {
  zones: ZoneFieldsFragment[];
  devices: DeviceFieldsFragment[];
  selectedDeviceIds: string[];
  selectedZoneIds: string[];
  onToggleDevice: (id: string) => void;
  onToggleZone: (zoneId: string) => void;
  onSelectAll: () => void;
  onClearAll: () => void;
  error?: string;
  labels: TargetSelectorLabels;
}

export const TargetSelector: FC<TargetSelectorProps> = ({
  zones,
  devices,
  selectedDeviceIds,
  selectedZoneIds,
  onToggleDevice,
  onToggleZone,
  onSelectAll,
  onClearAll,
  error,
  labels,
}) => {
  const [expandedZoneId, setExpandedZoneId] = useState<string | null>(zones[0]?.id || null);

  const isZoneFullySelected = (zoneId: string) => {
    const zoneDevices = devices.filter((device) => device.zoneId === zoneId);
    const zoneInSelectedZones = selectedZoneIds.includes(zoneId);
    const allDevicesSelected =
      zoneDevices.length > 0 &&
      zoneDevices.every((device) => selectedDeviceIds.includes(device.id));

    return zoneInSelectedZones || allDevicesSelected;
  };

  const isZonePartiallySelected = (zoneId: string) => {
    const zoneInSelectedZones = selectedZoneIds.includes(zoneId);

    if (zoneInSelectedZones) return false;

    const zoneDevices = devices.filter((device) => device.zoneId === zoneId);

    if (zoneDevices.length === 0) return false;

    const selectedCount = zoneDevices.filter((device) =>
      selectedDeviceIds.includes(device.id)
    ).length;

    return selectedCount > 0 && selectedCount < zoneDevices.length;
  };

  const getTotalSelectedCount = () => {
    const selectedSet = new Set<string>();

    selectedDeviceIds.forEach((id) => selectedSet.add(id));
    selectedZoneIds.forEach((zoneId) => {
      devices.filter((d) => d.zoneId === zoneId).forEach((d) => selectedSet.add(d.id));
    });

    return selectedSet.size;
  };

  const getTotalDevicesCount = () => {
    // Count only devices that have a zone (devices without zone are not displayed)
    return devices.filter((d) => d.zoneId).length;
  };

  return (
    <div className="flex flex-col h-full bg-card/50 rounded-xl border border-border overflow-hidden">
      <div className="p-4 border-b border-border bg-muted/30 space-y-3">
        <div className="flex gap-2">
          <Button onClick={onSelectAll} variant="outline" size="sm" className="text-xs">
            {labels.selectAll}
          </Button>
          <Button onClick={onClearAll} variant="ghost" size="sm" className="text-xs">
            {labels.clearAll}
          </Button>
        </div>
        <div className="text-xs text-muted-foreground">
          {labels.selectedCount({
            selected: getTotalSelectedCount(),
            total: getTotalDevicesCount(),
          })}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar p-2">
        {error && (
          <div className="mb-2 px-2">
            <FieldError>{error}</FieldError>
          </div>
        )}

        {zones.map((zone) => {
          const zoneDevices = devices.filter((device) => device.zoneId === zone.id);
          const isFull = isZoneFullySelected(zone.id);
          const isPartial = isZonePartiallySelected(zone.id);
          const isExpanded = expandedZoneId === zone.id;

          return (
            <div key={zone.id} className="mb-2">
              <div
                className={cn(
                  'flex items-center group cursor-pointer rounded-lg px-3 py-2 transition-colors',
                  isExpanded ? 'bg-muted/50' : 'hover:bg-muted/30'
                )}
                onClick={() => setExpandedZoneId(isExpanded ? null : zone.id)}
              >
                <div className="flex-1 flex items-center gap-3 min-w-0">
                  <Checkbox
                    checked={isFull}
                    indeterminate={isPartial}
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleZone(zone.id);
                    }}
                    onChange={(e) => {
                      e.stopPropagation();
                      onToggleZone(zone.id);
                    }}
                  />
                  <span className="font-medium text-sm text-foreground truncate flex-1 min-w-0">
                    {zone.name}
                  </span>
                  <Tag className="text-[10px] whitespace-nowrap flex-shrink-0 mr-2">
                    {zoneDevices.length === 0
                      ? labels.noDevicesInZone
                      : labels.devicesCount({ count: zoneDevices.length })}
                  </Tag>
                </div>
                <div
                  className={`transition-transform duration-200 flex-shrink-0 ${
                    isExpanded ? 'rotate-180' : ''
                  }`}
                >
                  <svg
                    className="w-4 h-4 text-zinc-500"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M19 9l-7 7-7-7"
                    />
                  </svg>
                </div>
              </div>

              {isExpanded && (
                <div className="mt-1 py-1.5">
                  {zoneDevices.length === 0 ? (
                    <div className="w-full flex justify-center text-xs text-muted-foreground px-2 py-1">
                      {labels.noDevicesInZone}
                    </div>
                  ) : (
                    <div className="grid grid-cols-3 sm:grid-cols-4 gap-1">
                      {zoneDevices.map((device) => {
                        const isDeviceSelected = selectedDeviceIds.includes(device.id);
                        const isZoneSelected = selectedZoneIds.includes(zone.id);
                        const isSelected = isDeviceSelected || isZoneSelected;

                        return (
                          <Button
                            key={device.id}
                            onClick={() => onToggleDevice(device.id)}
                            variant={isSelected ? 'secondary' : 'outline'}
                            size="sm"
                            className={cn(
                              'text-left text-[10px] px-2 py-1.5 h-auto justify-start border',
                              isSelected && 'border-primary/40'
                            )}
                          >
                            <div className="flex items-center gap-1.5 min-w-0 flex-1">
                              {getDeviceTypeIconElement(device.type, 14, 'flex-shrink-0')}
                              <span className="truncate">{device.name}</span>
                            </div>
                          </Button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
