import React from 'react';
import type { FC } from 'react';
import { useIntl } from 'react-intl';
import type { MessageKey } from '@/src/generated/messages';
import { FormattedPreparationTime } from '@/src/components';

interface OrderTimerProps {
  elapsedTime: number;
  maxDeliveryTimeMinutes?: number;
}

export const OrderTimer: FC<OrderTimerProps> = ({ elapsedTime, maxDeliveryTimeMinutes }) => {
  const intl = useIntl();
  const t = (id: MessageKey) => intl.formatMessage({ id });

  const elapsedMinutes = Math.floor(elapsedTime / (60 * 1000));
  const elapsedSeconds = Math.floor((elapsedTime % (60 * 1000)) / 1000);
  const exceedsLimit =
    maxDeliveryTimeMinutes !== undefined &&
    maxDeliveryTimeMinutes > 0 &&
    elapsedMinutes > maxDeliveryTimeMinutes;

  return (
    <span
      className={`text-sm font-medium font-mono ${exceedsLimit ? 'text-red-600 font-bold' : ''}`}
    >
      {elapsedMinutes > 0
        ? `${elapsedMinutes}${t('formatters.time.minutesShort')} ${elapsedSeconds}${t('formatters.time.secondsShort')}`
        : `${elapsedSeconds}${t('formatters.time.secondsShort')}`}
    </span>
  );
};

interface PreparationTimeDisplayProps {
  preparationTime: number | null;
  _elapsedTime: number;
  orderStatus: 'pending' | 'delivered';
}

export const PreparationTimeDisplay: FC<PreparationTimeDisplayProps> = ({
  preparationTime,
  orderStatus,
}) => {
  if (orderStatus === 'pending') {
    return <span className="text-sm text-muted-foreground">—</span>;
  }

  if (preparationTime !== null) {
    return (
      <span className="text-sm font-medium">
        <FormattedPreparationTime value={preparationTime} />
      </span>
    );
  }

  return <span className="text-sm text-muted-foreground">—</span>;
};
