import { useMemo } from 'react';
import type { ReactNode } from 'react';
import { Tag, Tooltip } from 'antd';
import { useIntl } from 'react-intl';
import { AlertCircle } from 'lucide-react';
import { DeviceType } from '@graphql/generated/graphql';
import { FormattedEnum } from '@/src/components';
import { getDeviceTypeIconElement } from '@/src/components';
import type { MessageKey } from '@/src/generated/messages';

export interface DeviceOptionContentProps {
  device: {
    name: string;
    type: DeviceType;
  };
  status?: {
    type: 'free' | 'occupied' | 'hold';
    timeRemaining?: string;
    nextOccupiedAt?: Date;
  };
}

export function DeviceOptionContent({ device, status }: DeviceOptionContentProps): ReactNode {
  const intl = useIntl();
  const t = (id: MessageKey) => intl.formatMessage({ id });

  const isUuidName = useMemo(
    () => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(device.name),
    [device.name]
  );

  const statusTag = useMemo(() => {
    if (!status) return null;

    if (status.type === 'occupied' && status.timeRemaining) {
      return (
        <Tag className="text-xs text-red-500">
          {t('deviceSelect.status.occupiedUntil')} {status.timeRemaining}
        </Tag>
      );
    }

    if (status.type === 'hold' && status.timeRemaining) {
      return (
        <Tag className="text-xs text-orange-500">
          {t('deviceSelect.status.onHold')} {status.timeRemaining}
        </Tag>
      );
    }

    if (status.type === 'free') {
      if (status.nextOccupiedAt) {
        return (
          <Tag className="text-xs text-gray-500">
            {t('deviceSelect.status.freeUntil')}{' '}
            {intl.formatTime(status.nextOccupiedAt, { hour: '2-digit', minute: '2-digit' })}
          </Tag>
        );
      }

      return <Tag className="text-xs text-gray-500">{t('deviceSelect.status.free')}</Tag>;
    }

    return null;
  }, [status, t, intl]);

  const tooltipText = useMemo(() => {
    if (!status) return null;

    if (status.type === 'occupied' && status.timeRemaining) {
      return intl.formatMessage(
        { id: 'deviceSelect.tooltip.occupied' },
        { time: status.timeRemaining }
      );
    }

    if (status.type === 'hold' && status.timeRemaining) {
      return intl.formatMessage(
        { id: 'deviceSelect.tooltip.onHold' },
        { time: status.timeRemaining }
      );
    }

    return null;
  }, [status, intl]);

  const content = (
    <div className="flex items-center gap-2 min-w-0">
      {getDeviceTypeIconElement(device.type, 14, 'flex-shrink-0')}
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2 min-w-0">
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-medium truncate">
              {isUuidName ? `${device.name.slice(0, 8)}…` : device.name}
            </span>
            {isUuidName && <AlertCircle size={12} className="text-amber-500" />}
            <Tag className="text-xs">
              <FormattedEnum enum={DeviceType} value={device.type} />
            </Tag>
          </div>
          {statusTag && <div>{statusTag}</div>}
        </div>
      </div>
    </div>
  );

  if (tooltipText) {
    return (
      <Tooltip title={tooltipText} mouseEnterDelay={0}>
        {content}
      </Tooltip>
    );
  }

  return content;
}
