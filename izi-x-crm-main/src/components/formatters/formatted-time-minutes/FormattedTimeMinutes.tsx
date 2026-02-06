import React from 'react';
import { useIntl } from 'react-intl';

export interface FormattedTimeMinutesProps {
  value?: number | null;
  fallback?: React.ReactNode;
  children?: (text: string) => React.ReactNode;
}

export function FormattedTimeMinutes({
  value,
  fallback = '—',
  children,
}: FormattedTimeMinutesProps) {
  const intl = useIntl();

  if (value === null || value === undefined) return <>{fallback}</>;
  if (typeof value !== 'number' || !isFinite(value) || value < 0) return <>{String(value)}</>;

  try {
    if (value < 60) {
      const text = `${value} ${intl.formatMessage({ id: 'formatters.time.minutesShort' })}`;

      return <>{children ? children(text) : text}</>;
    }

    const hours = Math.floor(value / 60);
    const mins = value % 60;

    if (mins === 0) {
      const text = `${hours} ${intl.formatMessage({ id: 'formatters.time.hoursShort' })}`;

      return <>{children ? children(text) : text}</>;
    }

    const text = `${hours} ${intl.formatMessage({ id: 'formatters.time.hoursShort' })} ${mins} ${intl.formatMessage({ id: 'formatters.time.minutesShort' })}`;

    return <>{children ? children(text) : text}</>;
  } catch {
    return <>{String(value)}</>;
  }
}
