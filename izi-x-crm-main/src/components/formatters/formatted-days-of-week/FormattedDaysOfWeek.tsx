import React from 'react';
import { useIntl } from 'react-intl';
import { DayOfWeek } from '@graphql/generated/graphql';
import { formatDaysOfWeekText } from './formatDaysOfWeek';

export interface FormattedDaysOfWeekProps {
  value?: DayOfWeek[] | null;
  short?: boolean;
  fallback?: React.ReactNode;
  children?: (text: string) => React.ReactNode;
}

export function FormattedDaysOfWeek({
  value,
  short = false,
  fallback = '—',
  children,
}: FormattedDaysOfWeekProps) {
  const intl = useIntl();

  if (!value || value.length === 0) return <>{fallback}</>;

  const text = formatDaysOfWeekText(value, intl, short);

  return <>{children ? children(text) : text}</>;
}
