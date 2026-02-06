import type { useIntl } from 'react-intl';
import type { FinancialOperationType } from '../types';
import { PaymentMethodKind } from '@/src/core';

export type FinancialOperationFormState = {
  operationType: FinancialOperationType | '';
  playerId: string;
  amount: string;
  paymentMethod: PaymentMethodKind;
  cashAmount: string;
  change: string;
  reason: string;
  tagIds: string[];
  realBalanceAction: 'credit' | 'debit';
  originalTransactionId: string;
  errors: FinancialOperationFormValidationErrors;
};
export type FinancialOperationFormValidationResult =
  | { ok: true }
  | { ok: false; errors: FinancialOperationFormValidationErrors };
export interface FinancialOperationFormValidationErrors {
  operationType?: string;
  playerId?: string;
  amount?: string;
  cashAmount?: string;
  originalTransactionId?: string;
  reason?: string;
}

function validateAmount(amount: string, intl: ReturnType<typeof useIntl>): string | undefined {
  if (!amount.trim()) {
    return intl.formatMessage({ id: 'financialOperations.modal.errors.amountRequired' });
  }

  const amountValue = parseFloat(amount);

  if (isNaN(amountValue) || amountValue <= 0) {
    return intl.formatMessage({ id: 'financialOperations.modal.errors.amountInvalid' });
  }

  return undefined;
}

export function validateFinancialOperationForm(
  state: FinancialOperationFormState,
  intl: ReturnType<typeof useIntl>
): FinancialOperationFormValidationResult {
  const errors: FinancialOperationFormValidationErrors = {};

  if (!state.operationType) {
    errors.operationType = intl.formatMessage({
      id: 'financialOperations.modal.errors.operationTypeRequired',
    });
  }

  if (!state.playerId) {
    errors.playerId = intl.formatMessage({
      id: 'financialOperations.modal.errors.playerRequired',
    });
  }

  if (state.operationType === 'refundTransaction') {
    if (!state.originalTransactionId) {
      errors.originalTransactionId = intl.formatMessage({
        id: 'financialOperations.modal.errors.transactionRequired',
      });
    }
  }

  const amountError = validateAmount(state.amount, intl);

  if (amountError) {
    errors.amount = amountError;
  }

  if (
    state.operationType === 'topUp' &&
    state.paymentMethod === PaymentMethodKind.Cash &&
    state.cashAmount
  ) {
    const cashAmountValue = parseFloat(state.cashAmount);
    const amountValue = parseFloat(state.amount);

    if (!isNaN(cashAmountValue) && !isNaN(amountValue) && cashAmountValue < amountValue) {
      errors.cashAmount = intl.formatMessage({
        id: 'financialOperations.modal.errors.cashAmountLessThanAmount',
      });
    }
  }

  if (
    state.operationType === 'adjustRealBalance' ||
    state.operationType === 'debitBonus' ||
    state.operationType === 'refundTransaction'
  ) {
    if (state.reason.trim().length === 0) {
      errors.reason = intl.formatMessage({ id: 'financialOperations.modal.errors.reasonRequired' });
    }
  }

  return Object.keys(errors).length > 0 ? { ok: false, errors } : { ok: true };
}
