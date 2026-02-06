/**
 * KKM-specific types (transport + receipt rendering contract).
 * These are intentionally scoped under `cashbox/providers/kkm-cashbox/api/*`.
 */

/**
 * Receipt operation types
 */
export enum ReceiptOperationType {
  TopUp = 'topup',
  OrderPayment = 'orderPayment',
}

/**
 * Status codes returned by KKM server
 */
export enum KkmServerStatus {
  Ok = 0,
  Run = 1,
  Error = 2,
  NotFound = 3,
  NotRun = 4,
}

/**
 * Receipt template structure
 */
export interface ReceiptTemplate {
  header: string;
  register: string;
  footer: string;
}

/**
 * Receipt template data
 */
export type ReceiptTemplateData = {
  operationType: ReceiptOperationType;
  id: string;
  date: string;
  time: string;
  receiptTitle: string;
  idLabel: string;
  totalLabel: string;
  clubName: string;
  organizationName: string;
  addressSettle: string;
  clientName: string;
  clientPhone: string;
  paymentMethod: string;
  cashierName?: string;
  cashierVATIN?: string;
  balanceType?: string;
  amount?: string;
  /** Pre-formatted lines in `N|Text` format for template `{Body}` placeholder. */
  bodyLines?: string;
  currency?: string | null;
};

/**
 * Base response type for all KKM commands
 */
export interface KkmCommandResponse {
  Command: string;
  Status: KkmServerStatus;
  Error?: string;
  Warning?: string;
  Message?: string;
  IdCommand?: string;
  [key: string]: unknown;
}

/**
 * Device type from List command response
 */
export interface KkmDevice {
  NumDevice: number;
  IdDevice: string;
  OnOff: boolean;
  Active: boolean;
  TypeDevice: string;
  IdTypeDevice: string;
  Firmware_Version?: string;
  IP?: string;
  Port?: string;
  NameDevice: string;
  UnitName?: string;
  KktNumber?: string;
  INN?: string;
  RegNumber?: string;
  FnNumber?: string;
  InnOfd?: string;
  NameOrganization?: string;
  AddressSettle?: string;
  TaxVariant?: string;
  AddDate: string;
  BSOMode?: boolean;
  ServiceMode?: boolean;
  OFD_Error?: string;
  OFD_NumErrorDoc?: number;
  OFD_DateErrorDoc?: string;
  FN_DateEnd?: string;
  FN_MemOverflowl?: boolean;
  FN_IsFiscal?: boolean;
  PaperOver?: boolean;
  FFDVersion?: string;
  FFDVersionFN?: string;
  FFDVersionKKT?: string;
  IsRegisterCheck?: boolean;
}

/**
 * Check string types for RegisterCheck
 * Union type for all possible check string formats
 */
export type CheckString =
  | {
      PrintText: {
        Text: string;
        Font?: number;
        Intensity?: number;
      };
    }
  | {
      PrintImage: {
        Image: string;
      };
    }
  | {
      Register: {
        Name: string;
        Quantity: number;
        Price: number;
        Amount: number;
        [key: string]: unknown;
      };
    }
  | {
      BarCode: {
        BarcodeType: string;
        Barcode: string;
      };
    }
  | ({
      PrintText: {
        Text: string;
        Font?: number;
        Intensity?: number;
      };
    } & {
      Register: {
        Name: string;
        Quantity: number;
        Price: number;
        Amount: number;
        [key: string]: unknown;
      };
    } & {
      BarCode: {
        BarcodeType: string;
        Barcode: string;
      };
    })
  | ({
      Register: {
        Name: string;
        Quantity: number;
        Price: number;
        Amount: number;
        [key: string]: unknown;
      };
    } & {
      BarCode: {
        BarcodeType: string;
        Barcode: string;
      };
    });

/**
 * Payment amounts for RegisterCheck
 */
export interface RegisterCheckPayments {
  cash?: number;
  electronic?: number;
  advance?: number;
  credit?: number;
  provision?: number;
}

/**
 * KKM Service types (low-level transport helpers).
 */
export interface DeviceFilters {
  NumDevice?: number;
  InnKkm?: string;
  Active?: boolean;
  OnOff?: boolean;
  OFD_Error?: boolean | null;
  OFD_DateErrorDoc?: string;
  FN_DateEnd?: string;
  FN_MemOverflowl?: boolean | null;
  FN_IsFiscal?: boolean | null;
}

export interface ListDevicesResponse extends KkmCommandResponse {
  ListUnit: KkmDevice[];
}

export interface RegisterCheckRequest {
  typeCheck: number;
  checkStrings: CheckString[];
  payments: RegisterCheckPayments;
  options?: { NotPrint?: boolean };
  numDevice?: number;
  cashierName: string;
  cashierVATIN?: string;
  timeout?: number;
  idCommand?: string;
  isFiscalCheck?: boolean;
}

export interface RegisterCheckResponse extends KkmCommandResponse {
  CheckNumber?: number;
  SessionNumber?: number;
  SessionCheckNumber?: number;
  URL?: string;
  QRCode?: string;
  Cash?: number;
  ElectronicPayment?: number;
  AdvancePayment?: number;
  Credit?: number;
  CashProvision?: number;
  NumDevice?: number;
}

export type GetServerStatusResponse = KkmCommandResponse;

export type DeviceHealth = { isValid: boolean; errors: string[] };
