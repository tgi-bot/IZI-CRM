import { PaymentMethodKind, type BalanceType, type CashboxFormatters } from '../../../types';
import { ReceiptOperationType } from './types';
import type { CheckString, ReceiptTemplate, ReceiptTemplateData } from './types';

function buildReceiptMeta(params: {
  date: Date;
  client: { name?: string | null; surname?: string | null; phone?: string | null };
  clubName: string;
  organizationName?: string;
  addressSettle?: string;
  paymentMethod: PaymentMethodKind;
  cashierName?: string;
  cashierVATIN?: string;
  formatters: CashboxFormatters;
}): {
  date: string;
  time: string;
  clubName: string;
  organizationName: string;
  addressSettle: string;
  clientName: string;
  clientPhone: string;
  paymentMethod: string;
  cashierName?: string;
  cashierVATIN?: string;
} {
  const { formatDate, formatTime, formatPhone, formatPlayerName } = params.formatters;
  const dateStr = formatDate(params.date.getTime(), 'short');
  const timeStr = formatTime(params.date.getTime());
  const clientName = formatPlayerName(params.client.name, params.client.surname) || 'Unknown Guest';
  const clientPhone = params.client.phone ? formatPhone(params.client.phone) : '—';

  const getPaymentMethodLabel = () => {
    if (params.paymentMethod === PaymentMethodKind.Cash) return 'Cash';
    if (params.paymentMethod === PaymentMethodKind.Balance) return 'Balance';

    return 'Card';
  };

  return {
    date: dateStr,
    time: timeStr,
    clubName: params.clubName,
    organizationName: params.organizationName || '',
    addressSettle: params.addressSettle || '',
    clientName,
    clientPhone,
    paymentMethod: getPaymentMethodLabel(),
    cashierName: params.cashierName,
    cashierVATIN: params.cashierVATIN,
  };
}

export function buildReceiptTemplateData(
  operationType: ReceiptOperationType,
  params: {
    operationId?: string;
    performedAt?: Date;
    player?: {
      id: string;
      name?: string | null;
      surname?: string | null;
      phone?: string | null;
      email?: string | null;
    };
    clubName: string;
    balanceType?: BalanceType;
    amountMajor?: number;
    currency?: string | null;
    paymentMethod?: PaymentMethodKind;
    organizationName?: string;
    addressSettle?: string;
    cashierName?: string;
    cashierVATIN?: string;
    bodyLines?: string;
  },
  formatters: CashboxFormatters
): ReceiptTemplateData {
  if (
    operationType === ReceiptOperationType.TopUp &&
    params.operationId &&
    params.performedAt &&
    params.player &&
    params.balanceType &&
    params.amountMajor !== undefined
  ) {
    const meta = buildReceiptMeta({
      date: params.performedAt,
      client: {
        name: params.player.name,
        surname: params.player.surname,
        phone: params.player.phone,
      },
      clubName: params.clubName,
      organizationName: params.organizationName,
      addressSettle: params.addressSettle,
      paymentMethod: params.paymentMethod ?? PaymentMethodKind.Cash,
      cashierName: params.cashierName,
      cashierVATIN: params.cashierVATIN,
      formatters,
    });

    const balanceTypeLabel = params.balanceType === 'gaming' ? 'Gaming Balance' : 'Bonus Balance';

    return {
      operationType: ReceiptOperationType.TopUp,
      id: params.operationId,
      ...meta,
      receiptTitle: 'TOP-UP RECEIPT',
      idLabel: 'Transaction #',
      totalLabel: 'TOTAL',
      balanceType: balanceTypeLabel,
      amount: formatters.formatCurrency(params.amountMajor, params.currency ?? null),
      currency: params.currency ?? null,
    };
  }

  if (
    operationType === ReceiptOperationType.OrderPayment &&
    params.operationId &&
    params.performedAt &&
    params.player &&
    params.amountMajor !== undefined
  ) {
    const meta = buildReceiptMeta({
      date: params.performedAt,
      client: {
        name: params.player.name,
        surname: params.player.surname,
        phone: params.player.phone,
      },
      clubName: params.clubName,
      organizationName: params.organizationName,
      addressSettle: params.addressSettle,
      paymentMethod: params.paymentMethod ?? PaymentMethodKind.Balance,
      cashierName: params.cashierName,
      cashierVATIN: params.cashierVATIN,
      formatters,
    });

    return {
      operationType: ReceiptOperationType.OrderPayment,
      id: params.operationId,
      ...meta,
      receiptTitle: 'PAYMENT RECEIPT',
      idLabel: 'Order #',
      totalLabel: 'TOTAL',
      amount: formatters.formatCurrency(params.amountMajor, params.currency ?? null),
      bodyLines: params.bodyLines ?? '',
      currency: params.currency ?? null,
    };
  }

  throw new Error(`Invalid parameters for operation type: ${operationType}`);
}

interface ParsedLine {
  lineNumber: number;
  text: string;
}

function parseLine(line: string): ParsedLine | null {
  const sepIndex = line.indexOf('|');

  if (sepIndex === -1) return null;

  const lineNumberRaw = line.slice(0, sepIndex);
  const lineNumber = parseInt(lineNumberRaw, 10);

  if (isNaN(lineNumber)) return null;

  return {
    lineNumber,
    text: line.slice(sepIndex + 1),
  };
}

function replaceVariables(text: string, data: ReceiptTemplateData): string {
  let result = text;

  result = result.replace(/{OrganizationName}/g, data.organizationName || '');
  result = result.replace(/{AddressSettle}/g, data.addressSettle || '');
  result = result.replace(/{ClubName}/g, data.clubName || '');
  result = result.replace(/{ClientName}/g, data.clientName || '');
  result = result.replace(/{ClientPhone}/g, data.clientPhone || '');
  result = result.replace(/{PaymentMethod}/g, data.paymentMethod || '');
  result = result.replace(/{DateCheck}/g, data.date || '');
  result = result.replace(/{Date}/g, data.date || '');
  result = result.replace(/{Time}/g, data.time || '');
  result = result.replace(/{CashierName}/g, data.cashierName || '');
  result = result.replace(/{CashierVATIN}/g, data.cashierVATIN || '');

  result = result.replace(/{ReceiptTitle}/g, data.receiptTitle || '');
  result = result.replace(/{IdLabel}/g, data.idLabel || '');
  result = result.replace(/{IdValue}/g, data.id || '');
  result = result.replace(/{TotalLabel}/g, data.totalLabel || '');
  result = result.replace(/{Total}/g, data.amount || '');

  return result;
}

function renderSection(sectionContent: string, data: ReceiptTemplateData): CheckString[] {
  const lines = sectionContent.split('\n').filter((line) => line.trim());
  const result: CheckString[] = [];

  lines.forEach((line) => {
    const parsed = parseLine(line.trim());

    if (!parsed) return;

    const text = replaceVariables(parsed.text, data);

    if (!text.trim()) return;

    result.push({
      PrintText: {
        Text: text,
        Font: 1,
      },
    });
  });

  return result;
}

function extractSectionContent(template: string, sectionName: string): string | null {
  const startTag = `#${sectionName}{`;
  const startIndex = template.indexOf(startTag);

  if (startIndex === -1) return null;

  let braceCount = 0;
  let i = startIndex + startTag.length;
  const start = i;

  while (i < template.length) {
    if (template[i] === '{') {
      braceCount++;
    } else if (template[i] === '}') {
      if (braceCount === 0) {
        return template.substring(start, i).trim();
      }

      braceCount--;
    }

    i++;
  }

  return null;
}

export function renderReceiptTemplate(
  template: ReceiptTemplate,
  data: ReceiptTemplateData
): CheckString[] {
  const result: CheckString[] = [];

  const headerContent = extractSectionContent(template.header, 'Header');

  if (headerContent) {
    result.push(...renderSection(headerContent, data));
  }

  const registerContent = extractSectionContent(template.register, 'Register');

  if (registerContent) {
    if (data.operationType === ReceiptOperationType.TopUp) {
      const bodyText = registerContent
        .replace(/{Body}/g, `1|${data.balanceType || ''}: ${data.amount || ''}`)
        .replace(/{BalanceType}/g, data.balanceType || '')
        .replace(/{Amount}/g, data.amount || '');

      result.push(...renderSection(bodyText, data));
    } else if (data.operationType === ReceiptOperationType.OrderPayment) {
      const bodyText = registerContent.replace(/{Body}/g, data.bodyLines || '');

      result.push(...renderSection(bodyText, data));
    }
  }

  const footerContent = extractSectionContent(template.footer, 'Footer');

  if (footerContent) {
    result.push(...renderSection(footerContent, data));
  }

  return result;
}
