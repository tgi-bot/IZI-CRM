import type { DateFormat } from '../internal/baseFormat';
import { formatDate as formatDateInternal } from '../internal/baseFormat';

export function formatDateText(
  timestamp: number | string,
  format: DateFormat = 'short',
  locale: string = 'ru-RU'
): string {
  return formatDateInternal(timestamp, format, locale);
}
