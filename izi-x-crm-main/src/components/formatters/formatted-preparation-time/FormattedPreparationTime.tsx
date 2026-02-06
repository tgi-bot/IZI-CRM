import React from 'react';
import { useIntl } from 'react-intl';
import { formatPreparationTimeText } from './formatPreparationTime';

export interface FormattedPreparationTimeProps {
  value?: number | null;
  fallback?: React.ReactNode;
  children?: (text: string) => React.ReactNode;
}

export function FormattedPreparationTime({
  value,
  fallback = '—',
  children,
}: FormattedPreparationTimeProps) {
  const intl = useIntl();

  if (value === null || value === undefined) return <>{fallback}</>;

  const text = formatPreparationTimeText(intl, value);

  return <>{children ? children(text) : text}</>;
}
