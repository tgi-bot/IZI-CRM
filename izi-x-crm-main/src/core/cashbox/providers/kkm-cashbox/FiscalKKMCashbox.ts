import type { ReceiptTemplate } from './api/types';
import { ReceiptOperationType } from './api/types';
import { KkmCashbox } from './KkmCashbox';
import { getTemplate } from './templates/getTemplate';

export class FiscalKKMCashbox extends KkmCashbox {
  public static readonly supportedCountries: readonly string[] = ['RU'];
  protected readonly isFiscalCheck = true;

  protected getReceiptTemplate(operationType: ReceiptOperationType): ReceiptTemplate {
    return getTemplate(operationType, this.countryCode);
  }
}
