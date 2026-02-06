import type { ReceiptTemplate } from '../../api/types';
import { getPayTemplate } from './pay';

export function getTopUpTemplate(): ReceiptTemplate {
  // Same layout, different dynamic labels are applied by renderer based on operation type.
  return getPayTemplate();
}
