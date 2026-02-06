import React from 'react';
import { useIntl } from 'react-intl';

export interface FormattedDurationProps {
  /** Duration in seconds */
  value?: number | null;
  fallback?: React.ReactNode;
  children?: (text: string) => React.ReactNode;
}

export function FormattedDuration({ value, fallback = '—', children }: FormattedDurationProps) {
  const intl = useIntl();

  if (typeof value !== 'number' || !isFinite(value) || value < 0) {
    return <>{value === null || value === undefined ? fallback : String(value)}</>;
  }

  try {
    const hours = Math.floor(value / 3600);
    const minutes = Math.floor((value % 3600) / 60);

    const text =
      hours > 0
        ? `${hours}${intl.formatMessage({ id: 'formatters.time.hoursShort' })} ${minutes}${intl.formatMessage({ id: 'formatters.time.minutesFromSeconds' })}`
        : `${minutes}${intl.formatMessage({ id: 'formatters.time.minutesFromSeconds' })}`;

    return <>{children ? children(text) : text}</>;
  } catch {
    return <>{String(value)}</>;
  }
}
