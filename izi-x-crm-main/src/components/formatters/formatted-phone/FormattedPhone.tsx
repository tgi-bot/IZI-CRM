import React from 'react';
import { formatPhone } from '../internal/baseFormat';

export interface FormattedPhoneProps {
  value?: string | null;
  fallback?: React.ReactNode;
  children?: (text: string) => React.ReactNode;
}

export function FormattedPhone({ value, fallback = '—', children }: FormattedPhoneProps) {
  const text = value ? formatPhone(value) : '';

  if (!text) return <>{fallback}</>;

  return <>{children ? children(text) : text}</>;
}
