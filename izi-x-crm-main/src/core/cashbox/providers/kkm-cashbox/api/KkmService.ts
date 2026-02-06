import type { CashboxHealthResult } from '../../../types';
import { logger } from '@/src/core/logger';
import { v4 as uuidv4 } from 'uuid';
import type {
  CheckString,
  DeviceFilters,
  DeviceHealth,
  GetServerStatusResponse,
  KkmCommandResponse,
  KkmDevice,
  ListDevicesResponse,
  ReceiptTemplate,
  ReceiptTemplateData,
  RegisterCheckRequest,
  RegisterCheckPayments,
  RegisterCheckResponse,
} from './types';
import { renderReceiptTemplate } from './receiptRenderer';
import { ReceiptOperationType } from './types';

function getKkmServerUrl(): string {
  return import.meta.env.VITE_KKM_SERVER_URL || 'http://localhost:5893';
}

function checkPrinterDevice(devices: KkmDevice[]): KkmDevice | null {
  // NOTE: Current KKM server exposes printer-like devices via `TypeDevice`/`NameDevice`.
  // We pick the first "active & on" device with a printable nature.
  const candidates = devices.filter((d) => d.Active && d.OnOff);
  const printer =
    candidates.find((d) => (d.TypeDevice || '').toLowerCase().includes('printer')) ??
    candidates.find((d) => (d.NameDevice || '').toLowerCase().includes('printer')) ??
    candidates[0] ??
    null;

  return printer;
}

function validateDeviceHealth(device: KkmDevice): DeviceHealth {
  const errors: string[] = [];

  if (!device.Active) errors.push('Device is not active');
  if (!device.OnOff) errors.push('Device is turned off');
  if (device.PaperOver) errors.push('Paper is over');
  if (device.OFD_Error) errors.push(`OFD error: ${String(device.OFD_Error)}`);
  if (device.FN_MemOverflowl) errors.push('FN memory overflow');

  return { isValid: errors.length === 0, errors };
}

export class KkmService {
  private readonly baseUrl: string;

  constructor(baseUrl: string = getKkmServerUrl()) {
    this.baseUrl = baseUrl;
  }

  private async executePost<T extends KkmCommandResponse>(
    payload: Record<string, unknown>
  ): Promise<T> {
    const url = `${this.baseUrl}/Execute`;

    try {
      const response = await fetch(url, {
        method: 'POST',
        mode: 'cors',
        cache: 'no-cache',
        headers: {
          'Content-Type': 'application/json; charset=UTF-8',
        },
        redirect: 'follow',
        referrerPolicy: 'no-referrer',
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = (await response.json()) as T;

      if (result.Status !== 0 && result.Error) {
        logger.error(`KKM command error: ${result.Error}`, 'KkmService', undefined, {
          command: payload.Command,
          status: result.Status,
        });
      }

      return result;
    } catch (error) {
      logger.error('KKM server request failed', 'KkmService', error as Error, {
        command: payload.Command,
        url,
      });
      throw error;
    }
  }

  private async getServerStatus(): Promise<GetServerStatusResponse> {
    return this.executePost<GetServerStatusResponse>({ Command: 'GetServerData' });
  }

  private async listDevices(filters: DeviceFilters = {}): Promise<ListDevicesResponse> {
    const payload = {
      Command: 'List',
      NumDevice: filters.NumDevice ?? 0,
      InnKkm: filters.InnKkm ?? '',
      Active: filters.Active ?? true,
      OnOff: filters.OnOff ?? true,
      OFD_Error: filters.OFD_Error ?? null,
      OFD_DateErrorDoc: filters.OFD_DateErrorDoc ?? '2100-01-01T00:00:00',
      FN_DateEnd: filters.FN_DateEnd ?? '2100-01-01T00:00:00',
      FN_MemOverflowl: filters.FN_MemOverflowl ?? false,
      FN_IsFiscal: filters.FN_IsFiscal ?? null,
    };

    return this.executePost<ListDevicesResponse>(payload);
  }

  private async registerCheck(params: RegisterCheckRequest): Promise<RegisterCheckResponse> {
    const resolvedIdCommand = params.idCommand ?? uuidv4();

    const payload = {
      Command: 'RegisterCheck',
      NumDevice: params.numDevice ?? 0,
      InnKkm: '',
      KktNumber: '',
      Timeout: params.timeout ?? 30,
      IdCommand: resolvedIdCommand,
      IsFiscalCheck: params.isFiscalCheck ?? true,
      TypeCheck: params.typeCheck,
      NotPrint: params.options?.NotPrint ?? false,
      CashierName: params.cashierName,
      CashierVATIN: params.cashierVATIN ?? '',
      CheckStrings: params.checkStrings,
      Cash: params.payments.cash ?? 0,
      ElectronicPayment: params.payments.electronic ?? 0,
      AdvancePayment: params.payments.advance ?? 0,
      Credit: params.payments.credit ?? 0,
      CashProvision: params.payments.provision ?? 0,
      PayByProcessing: false,
      NumDeviceByProcessing: null,
    };

    return this.executePost<RegisterCheckResponse>(payload);
  }

  private async listPrinterDevices(): Promise<KkmDevice[]> {
    const res = await this.listDevices({ Active: true, OnOff: true });

    return (res.ListUnit || []) as KkmDevice[];
  }

  private async checkPrinterHealth(): Promise<CashboxHealthResult> {
    const errors: string[] = [];
    const warnings: string[] = [];

    try {
      const res = await this.getServerStatus();

      if (res.Status !== 0) {
        throw new Error(res.Error || res.Message || 'KKM server returned non-zero status');
      }
    } catch (e) {
      errors.push(e instanceof Error ? e.message : String(e));
    }

    try {
      const devices = await this.listPrinterDevices();
      const printer = checkPrinterDevice(devices);

      if (!printer) {
        errors.push('Printer device not found');
      } else {
        const health = validateDeviceHealth(printer);

        if (!health.isValid) {
          errors.push('Printer device is not ready');
          warnings.push(...health.errors);
        }
      }
    } catch (e) {
      errors.push(e instanceof Error ? e.message : String(e));
    }

    return { ok: errors.length === 0, errors, warnings };
  }

  private async resolvePrinterDeviceNum(): Promise<number> {
    const devices = await this.listPrinterDevices();
    const printer = checkPrinterDevice(devices);

    if (!printer) throw new Error('Printer device not found');

    const health = validateDeviceHealth(printer);

    if (!health.isValid) {
      throw new Error(`Printer device is not ready: ${health.errors.join(', ')}`);
    }

    return printer.NumDevice;
  }

  public async checkHealth(): Promise<CashboxHealthResult> {
    return this.checkPrinterHealth();
  }

  public async registerReceipt(params: {
    operationType: ReceiptOperationType;
    template: ReceiptTemplate;
    templateData: ReceiptTemplateData;
    payments: RegisterCheckPayments;
    cashierName: string;
    idCommand: string;
    isFiscalCheck: boolean;
    numDevice?: number;
    timeout?: number;
    ensureReady?: boolean;
  }): Promise<void> {
    let numDevice: number;

    if (params.ensureReady === false) {
      if (params.numDevice === undefined) {
        throw new Error('KkmService.registerReceipt: numDevice is required when ensureReady=false');
      }

      numDevice = params.numDevice;
    } else {
      const health = await this.checkPrinterHealth();

      if (!health.ok) {
        throw new Error(`Cashbox not ready: ${health.errors.join('; ')}`);
      }

      numDevice = params.numDevice ?? (await this.resolvePrinterDeviceNum());
    }

    const checkStrings: CheckString[] = renderReceiptTemplate(params.template, params.templateData);

    await this.registerCheck({
      typeCheck: 0,
      checkStrings,
      payments: params.payments,
      options: { NotPrint: false },
      cashierName: params.cashierName,
      numDevice,
      isFiscalCheck: params.isFiscalCheck,
      idCommand: params.idCommand,
      timeout: params.timeout ?? 60,
    });
  }
}
