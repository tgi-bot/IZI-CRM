import type { ReceiptTemplate } from '../api/types';
import { ReceiptOperationType } from '../api/types';
import { getPayTemplate as getAePayTemplate } from './ae/pay';
import { getTopUpTemplate as getAeTopUpTemplate } from './ae/topUp';
import { getPayTemplate as getRuPayTemplate } from './ru/pay';
import { getTopUpTemplate as getRuTopUpTemplate } from './ru/topUp';

export function getTemplate(type: ReceiptOperationType, countryCode: string): ReceiptTemplate {
  const cc = (countryCode || '').toUpperCase();

  switch (cc) {
    case 'RU':
      return type === ReceiptOperationType.TopUp ? getRuTopUpTemplate() : getRuPayTemplate();
    case 'AE':
      return type === ReceiptOperationType.TopUp ? getAeTopUpTemplate() : getAePayTemplate();
    default:
      // Fallback to AE template for unknown countries (should be prevented by resolver validation).
      return type === ReceiptOperationType.TopUp ? getAeTopUpTemplate() : getAePayTemplate();
  }
}
