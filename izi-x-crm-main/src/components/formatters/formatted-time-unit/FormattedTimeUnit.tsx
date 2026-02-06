import React from 'react';
import { useIntl } from 'react-intl';
import { TimeUnit } from '@graphql/generated/graphql';
import { getTimeUnitMessageKey } from '../internal/timeUnit';

export interface FormattedTimeUnitProps {
  value: TimeUnit;
  /** Used for correct pluralization */
  count?: number;
  fallback?: React.ReactNode;
  children?: (text: string) => React.ReactNode;
}

export function FormattedTimeUnit({
  value,
  count,
  fallback = '—',
  children,
}: FormattedTimeUnitProps) {
  const intl = useIntl();

  try {
    const id = getTimeUnitMessageKey(value);
    const text = intl.formatMessage({ id }, { count });

    return <>{children ? children(text) : text}</>;
  } catch {
    return <>{fallback}</>;
  }
}
