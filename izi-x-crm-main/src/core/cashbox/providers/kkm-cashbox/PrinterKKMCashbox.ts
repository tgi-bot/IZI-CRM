import type { ReceiptTemplate } from './api/types';
import { ReceiptOperationType } from './api/types';
import { KkmCashbox } from './KkmCashbox';
import { getTemplate } from './templates/getTemplate';

export class PrinterKKMCashbox extends KkmCashbox {
  public static readonly supportedCountries: readonly string[] = ['AE'];
  protected readonly isFiscalCheck = false;

  protected getReceiptTemplate(operationType: ReceiptOperationType): ReceiptTemplate {
    return getTemplate(operationType, this.countryCode);
  }
}
