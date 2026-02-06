import { v4 as uuidv4 } from 'uuid';
import type { CashboxFormatters, CashboxHealthResult } from '../../types';
import { PaymentMethodKind } from '../../types';
import type {
  CashboxChargeInput,
  CashboxOperationResult,
  CashboxPayInput,
  CashboxProvider,
  CashboxTopUpReceiptInput,
} from '../types';
import { ReceiptOperationType, type ReceiptTemplate } from './api/types';
import { buildReceiptTemplateData } from './api/receiptRenderer';
import { KkmService } from './api/KkmService';

export abstract class KkmCashbox implements CashboxProvider {
  protected readonly countryCode: string;
  protected abstract readonly isFiscalCheck: boolean;
  protected abstract getReceiptTemplate(operationType: ReceiptOperationType): ReceiptTemplate;

  private readonly kkm = new KkmService();

  constructor(params: {
    currencyMultiplier: number;
    formatters: CashboxFormatters;
    countryCode: string;
  }) {
    this.currencyMultiplier = params.currencyMultiplier;
    this.formatters = params.formatters;
    this.countryCode = params.countryCode.toUpperCase();
  }

  protected readonly currencyMultiplier: number;
  protected readonly formatters: CashboxFormatters;

  public async checkHealth(): Promise<CashboxHealthResult> {
    return this.kkm.checkHealth();
  }

  public async charge(params: CashboxChargeInput): Promise<CashboxOperationResult> {
    const operationId = uuidv4();
    const performedAt = new Date();

    if (params.operationType === ReceiptOperationType.TopUp) {
      const input: CashboxTopUpReceiptInput = params.input;
      const currencyMultiplier = this.formatters.getCurrencyMultiplier(input.club.currency);
      const amountMinor = Math.round(input.amountMajor * currencyMultiplier);

      const templateData = buildReceiptTemplateData(
        ReceiptOperationType.TopUp,
        {
          operationId,
          performedAt,
          player: input.player,
          clubName: input.club.name,
          balanceType: input.balanceType,
          amountMajor: input.amountMajor,
          currency: input.club.currency,
          paymentMethod: input.paymentMethod,
          organizationName: input.club.organizationName,
          addressSettle: input.club.address,
          cashierName: input.cashierName ?? undefined,
        },
        this.formatters
      );

      await this.kkm.registerReceipt({
        operationType: ReceiptOperationType.TopUp,
        template: this.getReceiptTemplate(ReceiptOperationType.TopUp),
        templateData,
        payments: {
          cash: input.paymentMethod === PaymentMethodKind.Cash ? amountMinor : 0,
          electronic: input.paymentMethod === PaymentMethodKind.Cash ? 0 : amountMinor,
          advance: 0,
        },
        cashierName: input.cashierName ?? 'Cashier',
        idCommand: operationId,
        isFiscalCheck: this.isFiscalCheck,
        timeout: 60,
      });

      return { operationId, performedAt };
    }

    const input: CashboxPayInput = params.input;
    const items = input.items.filter((i) => !i.playerComboId);
    const totalMinor = items.reduce((sum, item) => {
      const qty = item.quantity ?? 1;

      return sum + (item.price ?? 0) * qty;
    }, 0);
    const bonusMinor = Object.values(input.bonusAmounts).reduce((sum, v) => sum + (v || 0), 0);
    const totalMajor = this.formatters.minorToMajor(totalMinor, this.currencyMultiplier);

    const lines: string[] = [];
    let n = 1;

    for (const item of items) {
      const qty = item.quantity ?? 1;
      const itemTotalMinor = (item.price ?? 0) * qty;
      const itemTotalMajor = this.formatters.minorToMajor(itemTotalMinor, this.currencyMultiplier);

      lines.push(
        `${n}|${item.name} x${qty}: ${this.formatters.formatCurrency(itemTotalMajor, input.club.currency)}`
      );
      n++;
    }

    if (bonusMinor > 0) {
      const bonusMajor = this.formatters.minorToMajor(bonusMinor, this.currencyMultiplier);

      lines.push(
        `${n}|Bonuses used: -${this.formatters.formatCurrency(bonusMajor, input.club.currency)}`
      );
      n++;
    }

    const templateData = buildReceiptTemplateData(
      ReceiptOperationType.OrderPayment,
      {
        operationId,
        performedAt,
        player: input.player ?? {
          id: 'unknown',
          name: null,
          surname: null,
          phone: null,
          email: null,
        },
        clubName: input.club.name,
        amountMajor: totalMajor,
        currency: input.club.currency,
        paymentMethod: input.paymentMethod,
        organizationName: input.club.organizationName,
        addressSettle: input.club.address,
        cashierName: input.cashierName ?? undefined,
        bodyLines: lines.join('\n'),
      },
      this.formatters
    );

    // NOTE: For OrderPayment we treat non-cash methods as "electronic".
    // WHY: KKM register check expects split payments in minor units.
    const payments = {
      cash: input.paymentMethod === PaymentMethodKind.Cash ? totalMinor : 0,
      electronic: input.paymentMethod === PaymentMethodKind.Cash ? 0 : totalMinor,
      advance: 0,
    };

    await this.kkm.registerReceipt({
      operationType: ReceiptOperationType.OrderPayment,
      template: this.getReceiptTemplate(ReceiptOperationType.OrderPayment),
      templateData,
      payments,
      cashierName: input.cashierName ?? 'Cashier',
      idCommand: operationId,
      isFiscalCheck: this.isFiscalCheck,
      timeout: 60,
    });

    return { operationId, performedAt };
  }
}
