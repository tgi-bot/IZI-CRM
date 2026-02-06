import type { OrderFieldsFragment } from '@graphql/generated/graphql';
import type { OrderItem } from '@/src/modules/clubs/order-payment/types';
import type { PaymentMethodKind } from '../types';
import type { ReceiptOperationType } from './kkm-cashbox/api/types';

export interface CashboxPayInput {
  orderId: string;
  clubId: string;
  club: {
    name: string;
    currency: string | null;
    organizationName?: string;
    address?: string;
  };
  player: {
    id: string;
    name?: string | null;
    surname?: string | null;
    phone?: string | null;
    email?: string | null;
  } | null;
  cashierName?: string | null;
  countryCode?: string | null;
  items: OrderItem[];
  bonusAmounts: Record<string, number>;
  paymentMethod: PaymentMethodKind;
}

export interface CashboxPayResult {
  order: OrderFieldsFragment;
  transactionIds: string[];
}

/**
 * Receipt printing payload for TOP_UP (used by providers in `charge()`).
 */
export type CashboxTopUpReceiptInput = {
  player: {
    id: string;
    name?: string | null;
    surname?: string | null;
    phone?: string | null;
    email?: string | null;
  };
  club: {
    name: string;
    currency: string | null;
    organizationName?: string;
    address?: string;
  };
  balanceType: 'gaming' | 'bonus';
  amountMajor: number;
  paymentMethod: PaymentMethodKind;
  cashierName?: string | null;
  countryCode?: string | null;
};

/**
 * High-level TOP_UP request: `Cashbox` orchestrates
 * (load player -> print via provider `charge()` -> call GraphQL).
 */
export type CashboxTopUpRequest = {
  clubId: string;
  playerId: string;
  balanceType: 'gaming' | 'bonus';
  amountMajor: number;
  paymentMethod: PaymentMethodKind;
  tagIds?: string[];
  /**
   * Required for bonus top-ups. For gaming top-ups it's ignored.
   * Should be pre-localized by the caller (UI layer).
   */
  reason?: string;
  cashierName?: string | null;
  countryCode?: string | null;
  club: {
    name: string;
    currency: string | null;
    organizationName?: string;
    address?: string;
  };
};

export type CashboxOperationResult = {
  operationId: string;
  performedAt: Date;
};

export type CashboxChargeInput =
  | { operationType: ReceiptOperationType.TopUp; input: CashboxTopUpReceiptInput }
  | { operationType: ReceiptOperationType.OrderPayment; input: CashboxPayInput };

export type CashboxUi = {
  warn: (message: string) => void;
};

export interface CashboxProvider {
  checkHealth(): Promise<import('../types').CashboxHealthResult>;
  charge(input: CashboxChargeInput): Promise<CashboxOperationResult>;
}
