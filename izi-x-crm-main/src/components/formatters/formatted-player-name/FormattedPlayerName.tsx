import React from 'react';
import { formatPlayerName } from '../internal/baseFormat';

export interface FormattedPlayerNameProps {
  name?: string | null;
  surname?: string | null;
  fallback?: React.ReactNode;
  children?: (text: string) => React.ReactNode;
}

export function FormattedPlayerName({
  name,
  surname,
  fallback = '—',
  children,
}: FormattedPlayerNameProps) {
  const text = formatPlayerName(name, surname, '');

  if (!text) return <>{fallback}</>;

  return <>{children ? children(text) : text}</>;
}
