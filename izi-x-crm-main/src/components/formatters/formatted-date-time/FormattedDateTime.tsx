import React from 'react';
import { useIntl } from 'react-intl';
import { formatDate } from '../internal/baseFormat';

export interface FormattedDateTimeProps {
  value: number | string | Date | null | undefined;
  fallback?: React.ReactNode;
  children?: (text: string) => React.ReactNode;
}

function toTimestamp(value: number | string | Date): number | string {
  if (value instanceof Date) return value.getTime();

  return value;
}

export function FormattedDateTime({ value, fallback = '—', children }: FormattedDateTimeProps) {
  const intl = useIntl();

  if (value === null || value === undefined) return <>{fallback}</>;

  const text = formatDate(toTimestamp(value), 'datetime', intl.locale || 'ru-RU');

  return <>{children ? children(text) : text}</>;
}
