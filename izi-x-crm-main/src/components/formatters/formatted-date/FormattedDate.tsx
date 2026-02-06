import React from 'react';
import { useIntl } from 'react-intl';
import { formatDate, type DateFormat } from '../internal/baseFormat';

export interface FormattedDateProps {
  value: number | string | Date | null | undefined;
  format?: Exclude<DateFormat, 'datetime'>;
  fallback?: React.ReactNode;
  children?: (text: string) => React.ReactNode;
}

function toTimestamp(value: number | string | Date): number | string {
  if (value instanceof Date) return value.getTime();

  return value;
}

export function FormattedDate({
  value,
  format = 'short',
  fallback = '—',
  children,
}: FormattedDateProps) {
  const intl = useIntl();

  if (value === null || value === undefined) return <>{fallback}</>;

  const text = formatDate(toTimestamp(value), format, intl.locale || 'ru-RU');

  return <>{children ? children(text) : text}</>;
}
