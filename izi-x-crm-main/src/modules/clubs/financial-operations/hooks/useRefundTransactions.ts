import { useCallback } from 'react';
import { useIntl } from 'react-intl';
import { useApolloClient } from '@apollo/client/react';
import {
  GetClubTransactionsDocument,
  GetTransactionDocument,
  TransactionFieldsFragmentDoc,
  TransactionType,
} from '@graphql/generated/graphql';
import { useFragment as getFragmentData } from '@graphql/generated/fragment-masking';
import { UNKNOWN_GUEST_VALUE } from '@/src/components';
import { useCurrencyConverters } from '@/src/pages/crm/hooks';
import type { FinancialOperationFormState } from '../utils/validateFinancialOperationForm';
import { getEnumLabelKey } from '@/src/components';

export function useRefundTransactions(
  clubId: string,
  form: FinancialOperationFormState,
  currency: string
) {
  const intl = useIntl();
  const apolloClient = useApolloClient();
  const { convertMinorToMajor: toMajorNumber } = useCurrencyConverters();

  const LIMIT = 100;

  const loadRefundTransactionsPage = useCallback(
    async ({ offset, search: _search }: { offset: number; search?: string }) => {
      const active =
        Boolean(form.playerId) && Boolean(clubId) && form.operationType === 'refundTransaction';

      if (!active) {
        return { items: [], hasMore: false };
      }

      const { data } = await apolloClient.query({
        query: GetClubTransactionsDocument,
        variables: {
          filters: {
            clubId,
            players:
              form.playerId === UNKNOWN_GUEST_VALUE
                ? { hasPhone: false }
                : { playerIds: [form.playerId] },
            type: TransactionType.Charge,
            withoutRefunded: true,
          },
          limit: LIMIT,
          offset,
        },
        fetchPolicy: 'network-only',
      });

      const items = data?.transactions?.items ?? [];
      const totalCount = data?.transactions?.totalCount ?? 0;

      const mapped = items.map((item) => {
        const transaction = getFragmentData(TransactionFieldsFragmentDoc, item);
        const amountMajor = toMajorNumber(transaction.amount);
        const dateTime = new Date(transaction.createdAt).toLocaleString(intl.locale, {
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
          hour: '2-digit',
          minute: '2-digit',
        });
        const typeLabel = intl.formatMessage({
          id: getEnumLabelKey(TransactionType, transaction.type),
        });
        const label = `${typeLabel} • ${amountMajor.toFixed(2)} ${currency} • ${dateTime}`;

        return {
          value: transaction.id,
          label,
          // used by modal logic to clamp amount
          maxRefundAmount: amountMajor,
        };
      });

      return {
        items: mapped,
        hasMore: offset + mapped.length < totalCount,
      };
    },
    [apolloClient, clubId, currency, form.operationType, form.playerId, intl, toMajorNumber]
  );

  return {
    loadRefundTransactionsPage,
    loadRefundTransactionOne: async (id: string) => {
      const { data } = await apolloClient.query({
        query: GetTransactionDocument,
        variables: { id },
      });

      const transaction = data?.transaction
        ? getFragmentData(TransactionFieldsFragmentDoc, data.transaction)
        : null;

      if (!transaction) {
        return { value: id, label: id, maxRefundAmount: undefined };
      }

      const amountMajor = toMajorNumber(transaction.amount);
      const dateTime = new Date(transaction.createdAt).toLocaleString(intl.locale, {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      });
      const typeLabel = intl.formatMessage({
        id: getEnumLabelKey(TransactionType, transaction.type),
      });
      const label = `${typeLabel} • ${amountMajor.toFixed(2)} ${currency} • ${dateTime}`;

      return {
        value: transaction.id,
        label,
        maxRefundAmount: amountMajor,
      };
    },
  };
}
