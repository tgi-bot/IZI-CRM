import React from 'react';
import type { ReactNode } from 'react';
import { Tag } from 'antd';
import { useIntl } from 'react-intl';

export interface ZonesSelectOptionProps {
  label: string;
  deviceCount?: number | null;
}

export function ZonesSelectOption(props: ZonesSelectOptionProps): ReactNode {
  const intl = useIntl();
  const deviceCount = props.deviceCount;

  return (
    <div className="flex items-center justify-between min-w-0">
      <span className="truncate">{props.label}</span>
      {deviceCount !== null && deviceCount !== undefined && (
        <Tag className="ml-2 shrink-0">
          {intl.formatMessage({ id: 'zones.list.devicesCount' }, { count: deviceCount })}
        </Tag>
      )}
    </div>
  );
}
