import type { OrderFieldsFragment } from '@graphql/generated/graphql';
import type { OrderItem } from '@/src/modules/clubs/order-payment/types';

export type BalanceType = 'gaming' | 'bonus';

export enum PaymentMethodKind {
  Card = 'card',
  Cash = 'cash',
  Balance = 'balance',
}

export interface PaymentAdapterPayInput {
  orderId: string;
  items: OrderItem[];
  bonusAmounts: Record<string, number>;
  paymentMethod: PaymentMethodKind;
}

export interface PaymentResult {
  order: OrderFieldsFragment;
  transactionIds: string[];
}

export type CashboxHealthResult = {
  ok: boolean;
  errors: string[];
  warnings: string[];
};

export interface CashboxFormatters {
  formatDate: (timestamp: number | string, format?: 'short' | 'long' | 'datetime') => string;
  formatTime: (timestamp: number | string) => string;
  formatPhone: (value: string | number | null | undefined, patterns?: readonly string[]) => string;
  formatPlayerName: (name?: string | null, surname?: string | null, fallback?: string) => string;
  formatCurrency: (amount: number, currency?: string | null | undefined) => string;
  getCurrencyMultiplier: (currency: string | null) => number;
  minorToMajor: (minor: number, currencyMultiplier: number) => number;
}
