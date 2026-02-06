import { useCallback, useMemo, useState } from 'react';
import { useIntl } from 'react-intl';
import { useMutation, useApolloClient } from '@apollo/client/react';
import type { DocumentNode } from '@apollo/client';
import { useSnackbar } from '@/src/components';
import { useAccess } from '@/src/core';
import type { MessageKey } from '@/src/generated/messages';
import {
  CreateTopUpDocument,
  CreditGamingBalanceDocument,
  DebitGamingBalanceDocument,
  CreditBonusBalanceDocument,
  DebitBonusBalanceDocument,
  RefundTransactionDocument,
  GetClubPlayerDocument,
  GetClubPlayerMinimalDocument,
  ClubPlayerListFieldsFragmentDoc,
  PlayerFieldsFragmentDoc,
  GetTransactionTagDocument,
  GetTransactionTagsDocument,
  TransactionTagFieldsFragmentDoc,
  TransactionType,
  AccountType,
  TransactionDirection,
  type GetClubTransactionsQueryVariables,
  type CreateTopUpMutation,
  type CreateTopUpMutationVariables,
  type CreditGamingBalanceMutation,
  type CreditGamingBalanceMutationVariables,
  type DebitGamingBalanceMutation,
  type DebitGamingBalanceMutationVariables,
  type CreditBonusBalanceMutation,
  type CreditBonusBalanceMutationVariables,
  type DebitBonusBalanceMutation,
  type DebitBonusBalanceMutationVariables,
  type RefundTransactionMutation,
  type RefundTransactionMutationVariables,
} from '@graphql/generated/graphql';
import {
  useCurrentClub,
  useCurrentOrganization,
  useCurrencyConverters,
} from '@/src/pages/crm/hooks';
import { useFragment as getFragmentData } from '@graphql/generated/fragment-masking';
import { UNKNOWN_GUEST_VALUE } from '@/src/components';
import type { FinancialOperationType } from '../types';
import { PaymentMethodKind } from '@/src/core';
import {
  validateFinancialOperationForm,
  type FinancialOperationFormState,
} from '../utils/validateFinancialOperationForm';
import { executeFinancialOperation } from '../utils/executeFinancialOperation';
import { useRefundTransactions } from './useRefundTransactions';
import { useCashbox } from '@/src/core';
import { useRequireShiftOpen } from '@/src/modules/clubs/shifts/hooks/useRequireShiftOpen';
import { simulateCashboxHandshake } from '../../shifts/utils/cashboxSimulation';

const INITIAL_FORM_STATE: Omit<FinancialOperationFormState, 'errors'> = {
  operationType: '',
  playerId: '',
  amount: '',
  paymentMethod: PaymentMethodKind.Card,
  cashAmount: '',
  change: '',
  reason: '',
  tagIds: [],
  realBalanceAction: 'credit',
  originalTransactionId: '',
};

export interface UseFinancialOperationModalParams {
  transactionListFilters?: (clubId: string) => GetClubTransactionsQueryVariables['filters'];
  transactionListPagination?: {
    limit: number;
    offset: number;
  };
}
export function useFinancialOperationModal(_params: UseFinancialOperationModalParams = {}) {
  const snackbar = useSnackbar();
  const intl = useIntl();
  const t = (id: MessageKey, values?: Record<string, string | number>) =>
    intl.formatMessage({ id }, values);
  const access = useAccess();
  const apolloClient = useApolloClient();
  const { clubId, club } = useCurrentClub();
  const { cashbox } = useCashbox();
  const { currency } = club;
  const { convertMinorToMajor: toMajorNumber } = useCurrencyConverters();
  const [isOpen, setIsOpen] = useState(false);
  const [form, setForm] = useState<FinancialOperationFormState>({
    ...INITIAL_FORM_STATE,
    errors: {},
  });
  const [isSaving, setIsSaving] = useState(false);
  const [maxRefundAmount, setMaxRefundAmount] = useState<number | undefined>(undefined);
  const [playerBalancesMinorOverride, setPlayerBalancesMinorOverride] = useState<{
    gamingBalanceMinor: number;
    bonusBalanceMinor: number;
  } | null>(null);
  const [isCashboxProcessing, setIsCashboxProcessing] = useState(false);
  const { requireShiftOpen, ShiftOpenConfirmDialog } = useRequireShiftOpen();
  const [createTopUp] = useMutation<CreateTopUpMutation, CreateTopUpMutationVariables>(
    CreateTopUpDocument
  );
  const [creditGamingBalance] = useMutation<
    CreditGamingBalanceMutation,
    CreditGamingBalanceMutationVariables
  >(CreditGamingBalanceDocument);
  const [debitGamingBalance] = useMutation<
    DebitGamingBalanceMutation,
    DebitGamingBalanceMutationVariables
  >(DebitGamingBalanceDocument);
  const [creditBonusBalance] = useMutation<
    CreditBonusBalanceMutation,
    CreditBonusBalanceMutationVariables
  >(CreditBonusBalanceDocument);
  const [debitBonusBalance] = useMutation<
    DebitBonusBalanceMutation,
    DebitBonusBalanceMutationVariables
  >(DebitBonusBalanceDocument);
  const [refundTransaction] = useMutation<
    RefundTransactionMutation,
    RefundTransactionMutationVariables
  >(RefundTransactionDocument);
  const clubPlayerMinimal = useMemo(() => {
    if (!form.playerId) return null;

    try {
      const cached = apolloClient.readQuery({
        query: GetClubPlayerMinimalDocument,
        variables: {
          clubId,
          playerId: form.playerId,
        },
      }) as { clubPlayer?: unknown } | null;

      if (!cached?.clubPlayer) return null;

      return getFragmentData(ClubPlayerListFieldsFragmentDoc, cached.clubPlayer);
    } catch {
      return null;
    }
  }, [apolloClient, clubId, form.playerId]);
  const clubPlayer = useMemo(() => {
    if (!form.playerId) return null;

    const gamingBalanceMinor =
      playerBalancesMinorOverride?.gamingBalanceMinor ??
      Number(clubPlayerMinimal?.gamingBalance?.minor ?? 0);
    const bonusBalanceMinor =
      playerBalancesMinorOverride?.bonusBalanceMinor ??
      Number(clubPlayerMinimal?.bonusBalance?.minor ?? 0);

    const player = clubPlayerMinimal?.player
      ? getFragmentData(PlayerFieldsFragmentDoc, clubPlayerMinimal.player)
      : null;

    return {
      gamingBalance: toMajorNumber({ minor: gamingBalanceMinor }),
      bonusBalance: toMajorNumber({ minor: bonusBalanceMinor }),
      player: {
        name: player?.name ?? null,
        surname: player?.surname ?? null,
        phone: player?.phone ?? null,
        email: player?.email ?? null,
      },
    };
  }, [clubPlayerMinimal, form.playerId, playerBalancesMinorOverride, toMajorNumber]);

  const maxAmount = useMemo(() => {
    if (!clubPlayer) return undefined;
    const operationType = form.operationType as FinancialOperationType;

    if (operationType === 'adjustRealBalance' && form.realBalanceAction === 'debit') {
      return clubPlayer.gamingBalance;
    }

    if (operationType === 'debitBonus') {
      return clubPlayer.bonusBalance;
    }

    return undefined;
  }, [clubPlayer, form.operationType, form.realBalanceAction]);
  const orgCtx = useCurrentOrganization();
  const { organizationId } = orgCtx;
  const { loadRefundTransactionsPage, loadRefundTransactionOne } = useRefundTransactions(
    clubId,
    form,
    currency
  );

  const tagFilterParams = useMemo(() => {
    const operationType = form.operationType as FinancialOperationType;

    switch (operationType) {
      case 'topUp':
        return {
          applicableTypes: [TransactionType.TopUp],
          applicableAccountTypes: [AccountType.Gaming],
          applicableDirections: [TransactionDirection.Credit],
        };
      case 'adjustRealBalance':
        return {
          applicableTypes: [TransactionType.Adjustment],
          applicableAccountTypes: [AccountType.Gaming],
          applicableDirections: [
            form.realBalanceAction === 'credit'
              ? TransactionDirection.Credit
              : TransactionDirection.Debit,
          ],
        };
      case 'creditBonus':
        return {
          applicableTypes: [TransactionType.Adjustment],
          applicableAccountTypes: [AccountType.Bonus],
          applicableDirections: [TransactionDirection.Credit],
        };
      case 'debitBonus':
        return {
          applicableTypes: [TransactionType.Adjustment],
          applicableAccountTypes: [AccountType.Bonus],
          applicableDirections: [TransactionDirection.Debit],
        };
      case 'refundTransaction':
        return {
          applicableTypes: [TransactionType.Charge],
          applicableAccountTypes: [AccountType.Gaming],
        };
      default:
        return {};
    }
  }, [form.operationType, form.realBalanceAction]);

  const loadTagsPage = useCallback(
    async ({ offset, search }: { offset: number; search?: string }) => {
      if (!organizationId) return { items: [], hasMore: false };

      const LIMIT = 100;
      const { data } = await apolloClient.query({
        query: GetTransactionTagsDocument,
        variables: {
          limit: LIMIT,
          offset,
          filters: {
            organizationId,
            isDeleted: false,
            ...tagFilterParams,
            search: search && search.trim().length >= 2 ? search.trim() : undefined,
          },
        },
      });

      const items = data?.transactionTags?.items ?? [];
      const totalCount = data?.transactionTags?.totalCount ?? 0;
      const mapped = items.map((t) => {
        const tag = getFragmentData(TransactionTagFieldsFragmentDoc, t);

        return { value: tag.id, label: tag.title };
      });

      return {
        items: mapped,
        hasMore: offset + mapped.length < totalCount,
      };
    },
    [apolloClient, organizationId, tagFilterParams]
  );

  const loadTagOne = useCallback(
    async (id: string) => {
      const { data } = await apolloClient.query({
        query: GetTransactionTagDocument,
        variables: { id },
      });

      const tag = data?.transactionTag
        ? getFragmentData(TransactionTagFieldsFragmentDoc, data.transactionTag)
        : null;

      return tag ? { value: tag.id, label: tag.title } : { value: id, label: id };
    },
    [apolloClient]
  );
  const refetchQueryDocuments = useMemo(() => {
    const docs: (DocumentNode | string)[] = ['GetClubTransactions'];

    // ClientSelect now lazy-loads internally; keep cache warm for the selected player only.
    if (form.playerId) {
      docs.push('GetClubPlayerMinimal');
    }

    return docs;
  }, [form.playerId]);

  const pickAllowedRealBalanceAction = useCallback((): 'credit' | 'debit' => {
    const canCredit = access.hasAll('club.finance.op.creditGamingBalance');
    const canDebit = access.hasAll('club.finance.op.debitGamingBalance');

    if (canCredit) return 'credit';
    if (canDebit) return 'debit';

    return 'credit';
  }, [access]);

  const open = useCallback(
    (operationType: FinancialOperationType, playerId?: string) => {
      setIsOpen(true);
      setPlayerBalancesMinorOverride(null);
      setMaxRefundAmount(undefined);
      setForm({
        ...INITIAL_FORM_STATE,
        operationType,
        playerId: playerId ?? '',
        realBalanceAction:
          operationType === 'adjustRealBalance' ? pickAllowedRealBalanceAction() : 'credit',
        errors: {},
      });
    },
    [pickAllowedRealBalanceAction]
  );
  const close = useCallback(() => {
    setIsOpen(false);
    setPlayerBalancesMinorOverride(null);
    setMaxRefundAmount(undefined);
    setForm({
      ...INITIAL_FORM_STATE,
      errors: {},
    });
  }, []);
  const setField =
    <K extends keyof FinancialOperationFormState>(key: K) =>
    (value: FinancialOperationFormState[K]) =>
      setForm((prev) => {
        if (key === 'operationType') {
          const nextOperationType = value as unknown as FinancialOperationType | '';

          return {
            ...prev,
            [key]: value,
            realBalanceAction:
              nextOperationType === 'adjustRealBalance'
                ? pickAllowedRealBalanceAction()
                : prev.realBalanceAction,
            errors:
              key !== 'errors' && key in prev.errors
                ? { ...prev.errors, [key]: undefined }
                : prev.errors,
          };
        }

        if (key === 'playerId') {
          setPlayerBalancesMinorOverride(null);
          setMaxRefundAmount(undefined);
        }

        if (key === 'playerId' && prev.operationType === 'refundTransaction') {
          return {
            ...prev,
            [key]: value,
            originalTransactionId: '',
            amount: '',
            errors: {
              ...prev.errors,
              ...(key !== 'errors' && key in prev.errors ? { [key]: undefined } : {}),
              originalTransactionId: undefined,
            },
          };
        }

        if (key === 'originalTransactionId' && prev.operationType === 'refundTransaction') {
          // Amount/maxRefundAmount are set by a dedicated handler using option meta from LazyLoadSelect.
          setMaxRefundAmount(undefined);

          return {
            ...prev,
            [key]: value,
            amount: '',
            errors: {
              ...prev.errors,
              ...(key !== 'errors' && key in prev.errors ? { [key]: undefined } : {}),
            },
          };
        }

        return {
          ...prev,
          [key]: value,
          errors:
            key !== 'errors' && key in prev.errors
              ? { ...prev.errors, [key]: undefined }
              : prev.errors,
        };
      });
  const validate = useCallback(() => {
    const result = validateFinancialOperationForm(form, intl);

    if (result.ok === false) {
      setForm((prev) => ({ ...prev, errors: result.errors }));
    }

    return result;
  }, [form, intl]);
  const save = useCallback(async () => {
    const validation = validate();

    if (validation.ok === false) {
      return;
    }

    const operationType = form.operationType as FinancialOperationType;
    // Отмена транзакции — внутренний реверс по балансу, без кассы и смены.
    // Возврат — отдельная модалка, будет с кассой.
    const requiresCashbox = operationType === 'topUp';
    if (requiresCashbox) {
      const ok = await requireShiftOpen();
      if (!ok) return;

      setIsCashboxProcessing(true);
      try {
        await simulateCashboxHandshake('payment');
      } finally {
        setIsCashboxProcessing(false);
      }
    }

    setIsSaving(true);
    try {
      let effectiveForm = form;

      if (operationType === 'adjustRealBalance') {
        const canCredit = access.hasAll('club.finance.op.creditGamingBalance');
        const canDebit = access.hasAll('club.finance.op.debitGamingBalance');

        if (!canCredit && !canDebit) {
          snackbar.error(
            intl.formatMessage({ id: 'errors.server.graphql.unauthorized' as MessageKey })
          );
          setIsSaving(false);

          return;
        }

        let nextAction = form.realBalanceAction;

        if (nextAction === 'credit' && !canCredit && canDebit) nextAction = 'debit';
        if (nextAction === 'debit' && !canDebit && canCredit) nextAction = 'credit';

        if (nextAction !== form.realBalanceAction) {
          setForm((prev) => ({ ...prev, realBalanceAction: nextAction }));
          effectiveForm = { ...form, realBalanceAction: nextAction };
        }
      }

      const amountMajor = parseFloat(form.amount);
      const defaultReasons = {
        topUp: t('financialOperations.modal.defaultReason.topUp'),
        creditBonus: t('financialOperations.modal.defaultReason.creditBonus'),
      };

      const transaction =
        operationType === 'topUp'
          ? await cashbox.topUp({
              clubId,
              playerId: effectiveForm.playerId,
              balanceType: 'gaming',
              amountMajor,
              paymentMethod: effectiveForm.paymentMethod,
              tagIds: effectiveForm.tagIds,
              reason: defaultReasons.topUp,
            })
          : await executeFinancialOperation(
              operationType,
              effectiveForm,
              clubId,
              amountMajor,
              {
                createTopUp,
                creditGamingBalance,
                debitGamingBalance,
                creditBonusBalance,
                debitBonusBalance,
                refundTransaction,
              },
              defaultReasons
            );

      if (!transaction) {
        throw new Error(t('financialOperations.modal.errors.transactionFailed'));
      }

      await apolloClient.refetchQueries({
        include: refetchQueryDocuments,
      });

      if (form.playerId) {
        const playerFilter =
          form.playerId === UNKNOWN_GUEST_VALUE
            ? { hasPhone: false }
            : form.playerId
              ? { playerIds: [form.playerId] }
              : undefined;
        const { data: playerData } = await apolloClient.query({
          query: GetClubPlayerDocument,
          variables: {
            clubId,
            playerId: form.playerId,
            playerFilter,
          },
          fetchPolicy: 'network-only',
        });

        const refreshedClubPlayer = playerData?.clubPlayer
          ? getFragmentData(ClubPlayerListFieldsFragmentDoc, playerData.clubPlayer)
          : null;

        if (refreshedClubPlayer) {
          setPlayerBalancesMinorOverride({
            gamingBalanceMinor: Number(refreshedClubPlayer.gamingBalance?.minor ?? 0),
            bonusBalanceMinor: Number(refreshedClubPlayer.bonusBalance?.minor ?? 0),
          });
        }
      }

      const successKey = `financialOperations.modal.success.${operationType}` as MessageKey;

      snackbar.success(t(successKey));
      close();
    } finally {
      setIsSaving(false);
    }
  }, [
    form,
    validate,
    requireShiftOpen,
    clubId,
    intl,
    createTopUp,
    creditGamingBalance,
    debitGamingBalance,
    creditBonusBalance,
    debitBonusBalance,
    refundTransaction,
    apolloClient,
    toMajorNumber,
    t,
    close,
    refetchQueryDocuments,
    form.playerId,
  ]);
  const { errors, ...values } = form;

  return {
    values,
    errors,
    ShiftOpenConfirmDialog,
    handlers: {
      setField,
      setRefundTransaction: (data: { transactionId: string; maxRefundAmount?: number } | null) => {
        if (!data) {
          setMaxRefundAmount(undefined);
          setForm((prev) => ({
            ...prev,
            originalTransactionId: '',
            amount: '',
          }));

          return;
        }

        setMaxRefundAmount(data.maxRefundAmount);
        setForm((prev) => ({
          ...prev,
          originalTransactionId: data.transactionId,
          amount: data.maxRefundAmount !== undefined ? String(data.maxRefundAmount) : prev.amount,
        }));
      },
      setPlayerBalancesMinorOverride: (data) => {
        if (!data || data.playerId !== form.playerId) {
          setPlayerBalancesMinorOverride(null);

          return;
        }

        setPlayerBalancesMinorOverride({
          gamingBalanceMinor: data.gamingBalanceMinor,
          bonusBalanceMinor: data.bonusBalanceMinor,
        });
      },
      open,
      close,
      save,
    },
    validate,
    meta: {
      open: isOpen,
      loading: isSaving,
      isCashboxProcessing,
      clubPlayer,
      loadTagsPage,
      loadTagOne,
      loadRefundTransactionsPage,
      loadRefundTransactionOne,
      maxRefundAmount,
      maxAmount,
    },
  };
}
