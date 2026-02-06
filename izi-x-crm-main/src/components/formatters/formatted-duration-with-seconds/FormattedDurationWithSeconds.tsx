import React from 'react';
import { formatDurationWithSeconds } from '../internal/baseFormat';

export interface FormattedDurationWithSecondsProps {
  /** Duration in seconds */
  value?: number | null;
  fallback?: React.ReactNode;
  children?: (text: string) => React.ReactNode;
}

export function FormattedDurationWithSeconds({
  value,
  fallback = '—',
  children,
}: FormattedDurationWithSecondsProps) {
  if (value === null || value === undefined) return <>{fallback}</>;

  const text = formatDurationWithSeconds(value);

  return <>{children ? children(text) : text}</>;
}
