import { TopUpSource } from '@graphql/generated/graphql';
import { PaymentMethodKind } from '@/src/core';
import type { FinancialOperationFormState } from './validateFinancialOperationForm';

export function buildTopUpInput(
  form: FinancialOperationFormState,
  clubId: string,
  amountMajor: number
) {
  return {
    clubId,
    playerId: form.playerId,
    amount: { major: amountMajor },
    source:
      form.paymentMethod === PaymentMethodKind.Cash ? TopUpSource.Cash : TopUpSource.PosTerminal,
    tagIds: form.tagIds,
  };
}

export function buildAdjustBalanceInput(
  form: FinancialOperationFormState,
  clubId: string,
  amountMajor: number,
  defaultReason: string
) {
  return {
    clubId,
    playerId: form.playerId,
    amount: { major: amountMajor },
    reason: form.reason || defaultReason,
    tagIds: form.tagIds,
  };
}

export function buildRefundInput(
  form: FinancialOperationFormState,
  clubId: string,
  amountMajor: number
) {
  return {
    clubId,
    originalTransactionId: form.originalTransactionId,
    amount: { major: amountMajor },
    reason: form.reason || '',
    tagIds: form.tagIds,
  };
}
