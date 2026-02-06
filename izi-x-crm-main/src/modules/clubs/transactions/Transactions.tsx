import React, { useCallback, useMemo, useState } from 'react';
import type { FC } from 'react';
import { PageContent } from '@/src/pages/crm/components/PageContent';
import { useCurrentClub } from '@/src/pages/crm/hooks';
import { useUrlEntity } from '@/src/core';
import { EntityType } from '@/src/core';
import { useTransactionList, toApiTransactionType } from './hooks/useTransactionList';
import { TransactionsFiltersBarView } from './views/TransactionsFiltersBarView';
import { TransactionsListView } from './views/TransactionsListView';
import {
  useFinancialOperationModal,
  FinancialOperationModalView,
  FinancialOperationsDropdown,
  RefundModal,
  useProcessRefund,
  type FinancialOperationsDropdownType,
} from '../financial-operations';
import type { RefundModalSubmitData } from '../financial-operations';
import { UNKNOWN_GUEST_VALUE } from '@/src/components';
import type { GetClubTransactionsQueryVariables } from '@graphql/generated/graphql';
import { CreateTestClientButton } from '../financial-operations/refund/CreateTestClientButton';

export const Transactions: FC = () => {
  const { clubId, club } = useCurrentClub();
  const useList = useTransactionList({
    clubId,
    organizationId: club.organizationId,
  });
  const financialOperationModal = useFinancialOperationModal({
    transactionListFilters: useCallback(
      (clubId: string): GetClubTransactionsQueryVariables['filters'] => {
        const {
          type,
          accountType,
          subject,
          direction,
          playerId,
          dateFrom,
          dateTo,
          amountFrom,
          amountTo,
          tagIds,
        } = useList.filters;
        const playerIdValue = playerId.value;
        const playerFilter =
          playerIdValue === UNKNOWN_GUEST_VALUE
            ? { hasPhone: false }
            : playerIdValue
              ? { playerIds: [playerIdValue] }
              : undefined;

        return {
          clubId,
          ...(toApiTransactionType(type.value) && { type: toApiTransactionType(type.value) }),
          ...(subject.value && { subject: subject.value }),
          ...(direction.value && { direction: direction.value }),
          ...(accountType.value && { accountType: accountType.value }),
          ...(playerFilter && { players: playerFilter }),
          ...(dateFrom.value &&
            dateTo.value && {
              dateRange: { from: dateFrom.value, to: dateTo.value },
            }),
          ...((amountFrom.value !== null || amountTo.value !== null) && {
            amountRange: {
              ...(amountFrom.value !== null && { from: amountFrom.value }),
              ...(amountTo.value !== null && { to: amountTo.value }),
            },
          }),
          ...(tagIds.value.length > 0 && { tagIds: tagIds.value }),
        };
      },
      [
        useList.filters.type.value,
        useList.filters.accountType.value,
        useList.filters.subject.value,
        useList.filters.direction.value,
        useList.filters.playerId.value,
        useList.filters.dateFrom.value,
        useList.filters.dateTo.value,
        useList.filters.amountFrom.value,
        useList.filters.amountTo.value,
        useList.filters.tagIds.value,
      ]
    ),
    transactionListPagination: useMemo(
      () => ({
        limit: useList.pageSize,
        offset: (useList.page - 1) * useList.pageSize,
      }),
      [useList.page, useList.pageSize]
    ),
  });

  const { openEntity } = useUrlEntity({
    entityType: EntityType.TRANSACTION,
  });
  const hasActiveFilters = useMemo(() => {
    return (
      useList.filters.type.value !== null ||
      useList.filters.accountType.value !== null ||
      useList.filters.subject.value !== null ||
      useList.filters.direction.value !== null ||
      useList.filters.playerId.value !== null ||
      useList.filters.dateFrom.value !== null ||
      useList.filters.dateTo.value !== null ||
      useList.filters.amountFrom.value !== null ||
      useList.filters.amountTo.value !== null ||
      useList.filters.tagIds.value.length > 0
    );
  }, [useList.filters]);
  const filterBarContent = (
    <TransactionsFiltersBarView
      filters={useList.filters}
      loadTagsPage={useList.loadTagsPage}
      loadTagOne={useList.loadTagOne}
    />
  );
  const [refundModalOpen, setRefundModalOpen] = useState(false);
  const { processRefund, isLoading: isRefundLoading } = useProcessRefund(clubId ?? null);
  const handleOpenOperation = useCallback(
    (operationType: FinancialOperationsDropdownType) => {
      if (operationType === 'refund') {
        setRefundModalOpen(true);
      } else {
        financialOperationModal.handlers.open(operationType);
      }
    },
    [financialOperationModal.handlers]
  );
  const actions = (
    <div className="flex items-center gap-2">
      <CreateTestClientButton clubId={clubId} />
      <FinancialOperationsDropdown onOpen={handleOpenOperation} />
    </div>
  );

  return (
    <>
      <PageContent filters={filterBarContent} actions={actions} scrollable={false}>
        <div className="h-full flex flex-col min-h-0">
          <TransactionsListView
            transactions={useList.transactions}
            totalCount={useList.totalCount}
            loading={useList.loading}
            page={useList.page}
            pageSize={useList.pageSize}
            onPageChange={useList.onPageChange}
            onPageSizeChange={useList.onPageSizeChange}
            onRowClick={(transaction) => openEntity(transaction)}
            hasActiveFilters={hasActiveFilters}
          />
        </div>
      </PageContent>
      <FinancialOperationModalView
        isOpen={financialOperationModal.meta.open}
        isSaving={financialOperationModal.meta.loading}
        isCashboxProcessing={financialOperationModal.meta.isCashboxProcessing}
        values={financialOperationModal.values}
        errors={financialOperationModal.errors}
        clubPlayer={financialOperationModal.meta.clubPlayer}
        handlers={{
          setField: financialOperationModal.handlers.setField,
          setPlayerBalancesMinorOverride:
            financialOperationModal.handlers.setPlayerBalancesMinorOverride,
          setRefundTransaction: financialOperationModal.handlers.setRefundTransaction,
          close: financialOperationModal.handlers.close,
          save: financialOperationModal.handlers.save,
        }}
        validate={financialOperationModal.validate}
        loadTagsPage={financialOperationModal.meta.loadTagsPage}
        loadTagOne={financialOperationModal.meta.loadTagOne}
        loadRefundTransactionsPage={financialOperationModal.meta.loadRefundTransactionsPage}
        loadRefundTransactionOne={financialOperationModal.meta.loadRefundTransactionOne}
        maxRefundAmount={financialOperationModal.meta.maxRefundAmount}
        maxAmount={financialOperationModal.meta.maxAmount}
      />
      <financialOperationModal.ShiftOpenConfirmDialog />
      <RefundModal
        isOpen={refundModalOpen}
        onClose={() => setRefundModalOpen(false)}
        onSubmit={async (data: RefundModalSubmitData) => {
          const ok = await processRefund(data);
          if (ok) setRefundModalOpen(false);
        }}
        isLoading={isRefundLoading}
      />
    </>
  );
};
