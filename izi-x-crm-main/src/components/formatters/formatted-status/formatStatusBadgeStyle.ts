import type { CSSProperties } from 'react';
import { formatStatusBadgeStyle as formatStatusBadgeStyleInternal } from '../internal/status';

export type StatusBadgeVariant = 'success' | 'warning' | 'error' | 'info' | 'neutral';

export function formatStatusBadgeStyle(variant: StatusBadgeVariant): CSSProperties {
  return formatStatusBadgeStyleInternal(variant);
}
