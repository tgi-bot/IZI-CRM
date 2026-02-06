import React from 'react';
import { useIntl } from 'react-intl';
import { formatTime } from '../internal/baseFormat';

export interface FormattedTimeProps {
  value: number | string | Date | null | undefined;
  fallback?: React.ReactNode;
  children?: (text: string) => React.ReactNode;
}

function toTimestamp(value: number | string | Date): number | string {
  if (value instanceof Date) return value.getTime();

  return value;
}

export function FormattedTime({ value, fallback = '—', children }: FormattedTimeProps) {
  const intl = useIntl();

  if (value === null || value === undefined) return <>{fallback}</>;

  const text = formatTime(toTimestamp(value), intl.locale || 'ru-RU');

  return <>{children ? children(text) : text}</>;
}
