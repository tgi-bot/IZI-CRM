import type { TransactionFieldsFragment } from '@graphql/generated/graphql';
import { TransactionFieldsFragmentDoc } from '@graphql/generated/graphql';
import { useFragment as getFragmentData } from '@graphql/generated/fragment-masking';
import type { FinancialOperationFormState } from './validateFinancialOperationForm';
import type { FinancialOperationType } from '../types';
import { buildTopUpInput, buildAdjustBalanceInput, buildRefundInput } from './buildMutationInputs';

type MutationResult = {
  data?: {
    createTopUp?: unknown;
    creditGamingBalance?: unknown;
    debitGamingBalance?: unknown;
    creditBonusBalance?: unknown;
    debitBonusBalance?: unknown;
    refundTransaction?: unknown;
  } | null;
};

type ExecuteMutationFn = (options: { variables: { input: unknown } }) => Promise<MutationResult>;

export async function executeFinancialOperation(
  operationType: FinancialOperationType,
  form: FinancialOperationFormState,
  clubId: string,
  amountMajor: number,
  mutations: {
    createTopUp: ExecuteMutationFn;
    creditGamingBalance: ExecuteMutationFn;
    debitGamingBalance: ExecuteMutationFn;
    creditBonusBalance: ExecuteMutationFn;
    debitBonusBalance: ExecuteMutationFn;
    refundTransaction: ExecuteMutationFn;
  },
  defaultReasons: {
    topUp: string;
    creditBonus: string;
  }
): Promise<TransactionFieldsFragment | null> {
  let result: MutationResult | null = null;
  let dataKey: keyof NonNullable<MutationResult['data']>;

  switch (operationType) {
    case 'topUp': {
      result = await mutations.createTopUp({
        variables: { input: buildTopUpInput(form, clubId, amountMajor) },
      });
      dataKey = 'createTopUp';
      break;
    }

    case 'adjustRealBalance': {
      const mutation =
        form.realBalanceAction === 'credit'
          ? mutations.creditGamingBalance
          : mutations.debitGamingBalance;

      result = await mutation({
        variables: {
          input: buildAdjustBalanceInput(form, clubId, amountMajor, defaultReasons.topUp),
        },
      });
      dataKey = form.realBalanceAction === 'credit' ? 'creditGamingBalance' : 'debitGamingBalance';
      break;
    }

    case 'creditBonus': {
      result = await mutations.creditBonusBalance({
        variables: {
          input: buildAdjustBalanceInput(form, clubId, amountMajor, defaultReasons.creditBonus),
        },
      });
      dataKey = 'creditBonusBalance';
      break;
    }

    case 'debitBonus': {
      result = await mutations.debitBonusBalance({
        variables: { input: buildAdjustBalanceInput(form, clubId, amountMajor, '') },
      });
      dataKey = 'debitBonusBalance';
      break;
    }

    case 'refundTransaction': {
      result = await mutations.refundTransaction({
        variables: { input: buildRefundInput(form, clubId, amountMajor) },
      });
      dataKey = 'refundTransaction';
      break;
    }

    default:
      return null;
  }

  const transactionData = result?.data?.[dataKey];

  if (!transactionData) {
    return null;
  }

  return getFragmentData(TransactionFieldsFragmentDoc, transactionData);
}
