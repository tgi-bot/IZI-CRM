import { useState, useCallback, useEffect } from 'react';
import { useQuery } from '@apollo/client/react';
import {
  GetClubTransactionsDocument,
  TransactionFieldsFragmentDoc,
  type TransactionFieldsFragment,
  TransactionType,
  ChargeSubject,
  TransactionDirection,
  AccountType,
  type PlayerFilter,
} from '@graphql/generated/graphql';
import type { PaymentTypeKind } from '../utils/getPaymentTypeKind';
import { getPaymentTypeKind } from '../utils/getPaymentTypeKind';
import { useFragment as getFragmentData } from '@graphql/generated/fragment-masking';
import { useDebounce, useListController } from '@/src/hooks';
import { UNKNOWN_GUEST_VALUE } from '@/src/components';
import { useTransactionTagsLazyLoad } from './useTransactionTagsLazyLoad';
import { getTransactionFieldsForType } from '@/src/components';
import { buildMockTransactions } from '@/src/modules/clubs/financial-operations/refund/mockRefundTransactions';
import { useTestPlayerId } from '@/src/modules/clubs/financial-operations/refund/useTestPlayerId';

const DEFAULT_LIMIT = 50;

export interface UseTransactionListParams {
  clubId: string;
  organizationId?: string;
}
export type TransactionTypeFilterValue = TransactionType | 'refundCash' | null;

export function toApiTransactionType(v: TransactionTypeFilterValue): TransactionType | undefined {
  if (!v) return undefined;
  return v === 'refundCash' ? TransactionType.Refund : v;
}

export function useTransactionList({ clubId, organizationId }: UseTransactionListParams) {
  const testPlayerId = useTestPlayerId(clubId);
  const [type, setType] = useState<TransactionTypeFilterValue>(null);
  const [accountType, setAccountType] = useState<AccountType.Gaming | AccountType.Bonus | null>(
    null
  );
  const [subject, setSubject] = useState<ChargeSubject | null>(null);
  const [direction, setDirection] = useState<TransactionDirection | null>(null);
  const [playerId, setPlayerId] = useState<string | null>(null);
  const [dateFrom, setDateFrom] = useState<string | null>(null);
  const [dateTo, setDateTo] = useState<string | null>(null);
  const [amountFrom, setAmountFrom] = useState<number | null>(null);
  const [amountTo, setAmountTo] = useState<number | null>(null);
  const [tagIds, setTagIds] = useState<string[]>([]);
  const [paymentType, setPaymentType] = useState<PaymentTypeKind | null>(null);

  const debouncedAmountFrom = useDebounce(amountFrom, 300);
  const debouncedAmountTo = useDebounce(amountTo, 300);

  const ctrl = useListController({
    defaultPageSize: DEFAULT_LIMIT,
    makeKey: () =>
      JSON.stringify({
        clubId,
        type,
        accountType,
        subject,
        direction,
        playerId,
        dateFrom,
        dateTo,
        debouncedAmountFrom,
        debouncedAmountTo,
        tagIds: tagIds.sort().join(','),
        paymentType,
      }),
  });

  const playerFilter =
    playerId === UNKNOWN_GUEST_VALUE
      ? { hasPhone: false }
      : playerId
        ? { playerIds: [playerId] }
        : undefined;

  const filters: {
    clubId: string;
    type?: TransactionType;
    subject?: ChargeSubject;
    direction?: TransactionDirection;
    accountType?: AccountType.Gaming | AccountType.Bonus;
    players: PlayerFilter;
    dateRange?: { from: string; to: string };
    amountRange?: { from?: number; to?: number };
    tagIds?: string[];
  } = {
    clubId,
    ...(toApiTransactionType(type) && { type: toApiTransactionType(type) }),
    ...(subject && { subject }),
    ...(direction && { direction }),
    ...(accountType && { accountType }),
    players: playerFilter,
    ...(dateFrom && dateTo && { dateRange: { from: dateFrom, to: dateTo } }),
    ...((debouncedAmountFrom !== null || debouncedAmountTo !== null) && {
      amountRange: {
        ...(debouncedAmountFrom !== null && { from: debouncedAmountFrom }),
        ...(debouncedAmountTo !== null && { to: debouncedAmountTo }),
      },
    }),
    ...(tagIds.length > 0 && { tagIds }),
  };

  const { data, loading } = useQuery(GetClubTransactionsDocument, {
    variables: {
      filters,
      limit: ctrl.pageSize,
      offset: ctrl.offset,
    },
  });

  const rawTransactions: TransactionFieldsFragment[] =
    data?.transactions?.items?.map((x) => getFragmentData(TransactionFieldsFragmentDoc, x)) ?? [];

  const mockTransactions: TransactionFieldsFragment[] =
    import.meta.env.DEV &&
    testPlayerId &&
    playerId === testPlayerId &&
    organizationId
      ? buildMockTransactions({
          clubId,
          organizationId,
          playerId: testPlayerId,
        })
      : [];

  const allTransactions = [...mockTransactions, ...rawTransactions];

  const transactions = (() => {
    if (!paymentType) return allTransactions;
    return allTransactions.filter((row) => getPaymentTypeKind(row) === paymentType);
  })();

  const totalCount = (data?.transactions?.totalCount ?? 0) + mockTransactions.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / ctrl.pageSize));

  useEffect(() => {
    ctrl.clampPageToTotal({ totalCount, loading });
  }, [totalCount, loading, ctrl.page, ctrl.offset]);

  const { loadTagsPage, loadTagOne } = useTransactionTagsLazyLoad();

  const createFilterHandler = useCallback(<T>(setter: (value: T) => void) => {
    return (value: T) => {
      setter(value);
    };
  }, []);

  const handleTypeChange = useCallback(
    (value: TransactionTypeFilterValue) => {
      const oldType = type;
      const oldFilters = getTransactionFieldsForType(toApiTransactionType(oldType) ?? null);
      const newFilters = getTransactionFieldsForType(toApiTransactionType(value) ?? null);

      setType(value);

      const filtersToRemove = oldFilters.filter((filter) => !newFilters.includes(filter));

      filtersToRemove.forEach((filter) => {
        switch (filter) {
          case 'accountType':
            setAccountType(null);
            break;
          case 'subject':
            setSubject(null);
            break;
          case 'direction':
            setDirection(null);
            break;
        }
      });
    },
    [type]
  );

  const handleSubjectChange = useCallback(createFilterHandler(setSubject), [createFilterHandler]);

  const handleAccountTypeChange = useCallback(createFilterHandler(setAccountType), [
    createFilterHandler,
  ]);

  const handleDirectionChange = useCallback(createFilterHandler(setDirection), [
    createFilterHandler,
  ]);

  const handlePlayerIdChange = useCallback(createFilterHandler(setPlayerId), [createFilterHandler]);

  const handleDateFromChange = useCallback(createFilterHandler(setDateFrom), [createFilterHandler]);

  const handleDateToChange = useCallback(createFilterHandler(setDateTo), [createFilterHandler]);

  const handleAmountFromChange = useCallback((value: number | undefined) => {
    setAmountFrom(value ?? null);
  }, []);

  const handleAmountToChange = useCallback((value: number | undefined) => {
    setAmountTo(value ?? null);
  }, []);

  const handleTagIdsChange = useCallback(createFilterHandler(setTagIds), [createFilterHandler]);

  const handlePaymentTypeChange = useCallback(
    createFilterHandler(setPaymentType),
    [createFilterHandler]
  );

  const handleResetFilters = useCallback(() => {
    setType(null);
    setAccountType(null);
    setSubject(null);
    setDirection(null);
    setPlayerId(null);
    setDateFrom(null);
    setDateTo(null);
    setAmountFrom(null);
    setAmountTo(null);
    setTagIds([]);
    setPaymentType(null);
  }, []);

  return {
    transactions,
    totalCount,
    loading,
    page: ctrl.page,
    pageSize: ctrl.pageSize,
    onPageChange: ctrl.setPage,
    onPageSizeChange: ctrl.setPageSize,
    pagination: {
      page: ctrl.page,
      limit: ctrl.pageSize,
      totalPages,
      total: totalCount,
      hasMore: ctrl.page < totalPages,
    },
    loadTagsPage,
    loadTagOne,
    filters: {
      type: {
        value: type,
        onChange: handleTypeChange,
      },
      accountType: {
        value: accountType,
        onChange: handleAccountTypeChange,
      },
      subject: {
        value: subject,
        onChange: handleSubjectChange,
      },
      direction: {
        value: direction,
        onChange: handleDirectionChange,
      },
      playerId: {
        value: playerId,
        onChange: handlePlayerIdChange,
      },
      dateFrom: {
        value: dateFrom,
        onChange: handleDateFromChange,
      },
      dateTo: {
        value: dateTo,
        onChange: handleDateToChange,
      },
      amountFrom: {
        value: amountFrom,
        onChange: handleAmountFromChange,
      },
      amountTo: {
        value: amountTo,
        onChange: handleAmountToChange,
      },
      tagIds: {
        value: tagIds,
        onChange: handleTagIdsChange,
      },
      paymentType: {
        value: paymentType,
        onChange: handlePaymentTypeChange,
      },
      onReset: handleResetFilters,
    },
  };
}
