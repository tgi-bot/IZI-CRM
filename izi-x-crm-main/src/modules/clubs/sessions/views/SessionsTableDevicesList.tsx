import React, { useState } from 'react';
import type { FC } from 'react';
import { Tag } from 'antd';
import { AlertCircle, Monitor } from 'lucide-react';
import { DeviceType } from '@graphql/generated/graphql';
import { FormattedEnum } from '@/src/components';
import { getDeviceTypeIconElement } from '@/src/components';

interface DeviceDisplayItem {
  id: string;
  deviceId: string;
  device: {
    id: string;
    name: string;
    type: DeviceType | null;
  } | null;
}

interface DevicesListProps {
  devices: DeviceDisplayItem[];
  showMoreText: (count: number) => string;
  hideText: string;
}

export const DevicesList: FC<DevicesListProps> = ({ devices, showMoreText, hideText }) => {
  const [showAll, setShowAll] = useState(false);

  if (devices.length === 0) {
    return <span className="text-muted-foreground text-sm">-</span>;
  }

  const visibleDevices = showAll ? devices : devices.slice(0, 1);
  const remainingCount = devices.length - 1;

  return (
    <div className="flex flex-col gap-1">
      {visibleDevices.map((d, idx) => {
        const device = d.device;

        if (!device) {
          return (
            <div key={d.id || idx} className="flex items-center gap-2 min-w-0">
              <Monitor size={16} className="text-blue-500 flex-shrink-0" />
              <span className="font-medium truncate">{d.deviceId}</span>
            </div>
          );
        }

        const isUuidName = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
          device.name
        );

        return (
          <div key={device.id} className="flex items-center gap-2 min-w-0">
            {getDeviceTypeIconElement(device.type, 16, 'flex-shrink-0')}
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 min-w-0">
                <span className="font-medium truncate">
                  {isUuidName ? `${device.name.slice(0, 8)}…` : device.name}
                </span>
                {isUuidName && <AlertCircle size={14} className="text-amber-500" />}
                {device.type && (
                  <Tag className="text-xs">
                    <FormattedEnum enum={DeviceType} value={device.type} />
                  </Tag>
                )}
              </div>
            </div>
          </div>
        );
      })}
      {!showAll && remainingCount > 0 && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            setShowAll(true);
          }}
          className="text-xs text-primary hover:underline text-left"
        >
          {showMoreText(remainingCount)}
        </button>
      )}
      {showAll && remainingCount > 0 && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            setShowAll(false);
          }}
          className="text-xs text-muted-foreground hover:underline text-left"
        >
          {hideText}
        </button>
      )}
    </div>
  );
};
