import type { useIntl } from 'react-intl';
import type { useFormatters } from '@/src/components/formatters';
import type { DataTableColumnType } from './types';

/**
 * Safely convert value to string
 */
export function safeStringify(value: unknown): string {
  if (value === null || value === undefined) {
    return '';
  }

  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
    return String(value);
  }

  if (value instanceof Date) {
    return value.toISOString();
  }

  try {
    return JSON.stringify(value);
  } catch {
    return '';
  }
}

/**
 * Get cell value from row using dot notation
 */
export function getCellValue<T>(row: T, key: string): unknown {
  if (!key.includes('.')) {
    return (row as Record<string, unknown>)[key];
  }

  const keys = key.split('.');
  let value: unknown = row;

  for (const k of keys) {
    if (value && typeof value === 'object' && k in value) {
      value = (value as Record<string, unknown>)[k];
    } else {
      return undefined;
    }
  }

  return value;
}

/**
 * Format value based on column type
 */
export function formatValue(
  value: unknown,
  type?: DataTableColumnType,
  intl?: ReturnType<typeof useIntl>,
  formatters?: ReturnType<typeof useFormatters>
): string {
  if (value === null || value === undefined) {
    return '';
  }

  if (!type || type === 'text') {
    return safeStringify(value);
  }

  switch (type) {
    case 'number':
      return formatters ? formatters.formatNumber(value) : safeStringify(value);

    case 'currency':
      if (typeof value === 'number') {
        return formatters ? formatters.formatCurrency(value, '₽') : safeStringify(value);
      }

      return safeStringify(value);

    case 'boolean':
      if (intl) {
        return value
          ? intl.formatMessage({ id: 'common.yes' })
          : intl.formatMessage({ id: 'common.no' });
      }

      return value ? 'Да' : 'Нет';

    case 'date':
      if (value instanceof Date) {
        return formatters ? formatters.formatDate(value.getTime(), 'short') : safeStringify(value);
      }

      if (typeof value === 'string') {
        const date = new Date(value);

        return isNaN(date.getTime())
          ? value
          : formatters
            ? formatters.formatDate(date.getTime(), 'short')
            : safeStringify(value);
      }

      if (typeof value === 'number') {
        return formatters ? formatters.formatDate(value, 'short') : safeStringify(value);
      }

      return safeStringify(value);

    case 'time':
      if (value instanceof Date) {
        return formatters ? formatters.formatTime(value.getTime()) : safeStringify(value);
      }

      if (typeof value === 'string') {
        const date = new Date(value);

        return isNaN(date.getTime())
          ? value
          : formatters
            ? formatters.formatTime(date.getTime())
            : safeStringify(value);
      }

      if (typeof value === 'number') {
        return formatters ? formatters.formatTime(value) : safeStringify(value);
      }

      return safeStringify(value);

    case 'datetime':
      if (value instanceof Date) {
        return formatters
          ? formatters.formatDate(value.getTime(), 'datetime')
          : safeStringify(value);
      }

      if (typeof value === 'string') {
        const date = new Date(value);

        return isNaN(date.getTime())
          ? value
          : formatters
            ? formatters.formatDate(date.getTime(), 'datetime')
            : safeStringify(value);
      }

      if (typeof value === 'number') {
        return formatters ? formatters.formatDate(value, 'datetime') : safeStringify(value);
      }

      return safeStringify(value);

    case 'phone':
      if (typeof value === 'string' || typeof value === 'number') {
        return formatters ? formatters.formatPhone(value) : safeStringify(value);
      }

      return safeStringify(value);

    case 'tag':
      return safeStringify(value);

    default:
      return safeStringify(value);
  }
}
