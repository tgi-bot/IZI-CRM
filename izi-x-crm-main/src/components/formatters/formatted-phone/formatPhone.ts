import { formatPhone as formatPhoneInternal } from '../internal/baseFormat';

export function formatPhoneText(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return '';

  return formatPhoneInternal(String(value));
}
