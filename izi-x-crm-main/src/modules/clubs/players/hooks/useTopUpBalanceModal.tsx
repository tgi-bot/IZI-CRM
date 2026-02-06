import { useCallback, useMemo, useState } from 'react';
import { useIntl } from 'react-intl';
import { useApolloClient } from '@apollo/client/react';
import { useSnackbar } from '@/src/components';
import type { MessageKey } from '@/src/generated/messages';
import {
  GetClubPlayerMinimalDocument,
  GetClubPlayerForPaymentDocument,
} from '@graphql/generated/graphql';
import { useCurrentClub } from '@/src/pages/crm/hooks';
import { PaymentMethodKind } from '@/src/core';
import { useCashbox } from '@/src/core';

export type BalanceType = 'gaming' | 'bonus';
export type TopUpBalanceModalValues = {
  balanceType: BalanceType | null;
  amount: number | undefined;
};
export type TopUpBalanceModalErrors = {
  balanceType?: string;
  amount?: string;
  form?: string;
};

const INITIAL_VALUES: TopUpBalanceModalValues = {
  balanceType: null,
  amount: undefined,
};

export interface TopUpBalanceModalContext {
  playerId: string;
  clubId: string;
}
export function useTopUpBalanceModal() {
  const snackbar = useSnackbar();
  const intl = useIntl();
  const t = (id: MessageKey, values?: Record<string, string | number>) =>
    intl.formatMessage({ id }, values);
  const apolloClient = useApolloClient();
  const { cashbox } = useCashbox();
  let clubCtx: ReturnType<typeof useCurrentClub> | null = null;

  try {
    clubCtx = useCurrentClub();
  } catch {
    clubCtx = null;
  }

  const [ctx, setCtx] = useState<TopUpBalanceModalContext | null>(null);
  const [values, setValues] = useState<TopUpBalanceModalValues>(INITIAL_VALUES);
  const [errors, setErrors] = useState<TopUpBalanceModalErrors>({});
  const [isSaving, setIsSaving] = useState(false);

  const open = useCallback((next: TopUpBalanceModalContext) => {
    setCtx(next);
    setValues(INITIAL_VALUES);
    setErrors({});
  }, []);

  const close = useCallback(() => {
    setCtx(null);
    setValues(INITIAL_VALUES);
    setErrors({});
  }, []);

  const setField = useCallback(
    <K extends keyof TopUpBalanceModalValues>(key: K) =>
      (value: TopUpBalanceModalValues[K]) => {
        setValues((prev) => ({ ...prev, [key]: value }));
        setErrors((prev) => (key in prev ? { ...prev, [key]: undefined } : prev));
      },
    []
  ) as <K extends keyof TopUpBalanceModalValues>(
    key: K
  ) => (value: TopUpBalanceModalValues[K]) => void;

  const validate = useCallback(() => {
    const nextErrors: TopUpBalanceModalErrors = {};

    if (!ctx) {
      nextErrors.form = t('players.topUp.errors.noContext');
    }

    if (!values.balanceType) {
      nextErrors.balanceType = t('players.topUp.errors.balanceTypeRequired');
    }

    if (values.amount === undefined || values.amount === null) {
      nextErrors.amount = t('players.topUp.errors.amountRequired');
    } else if (values.amount <= 0) {
      nextErrors.amount = t('players.topUp.errors.amountMustBePositive');
    } else if (!Number.isFinite(values.amount)) {
      nextErrors.amount = t('players.topUp.errors.amountInvalid');
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);

      return { ok: false as const, errors: nextErrors };
    }

    return { ok: true as const };
  }, [ctx, values, t]);

  const save = useCallback(async () => {
    const validation = validate();

    if (!validation.ok || !ctx) return null;

    setIsSaving(true);
    try {
      const transaction = await cashbox.topUp({
        clubId: ctx.clubId,
        playerId: ctx.playerId,
        balanceType: values.balanceType!,
        amountMajor: values.amount!,
        paymentMethod: PaymentMethodKind.Cash,
      });

      if (!transaction) {
        throw new Error(t('players.topUp.errors.transactionFailed'));
      }

      if (ctx && clubCtx) {
        apolloClient.cache.evict({
          id: 'ROOT_QUERY',
          fieldName: 'clubPlayer',
          args: {
            clubId: ctx.clubId,
            playerId: ctx.playerId,
          },
        });

        // Re-fetch fresh player data (Apollo will write it to cache).
        await apolloClient.query({
          query: GetClubPlayerMinimalDocument,
          variables: {
            clubId: ctx.clubId,
            playerId: ctx.playerId,
          },
          fetchPolicy: 'network-only',
        });

        await Promise.all([
          apolloClient.query({
            query: GetClubPlayerForPaymentDocument,
            variables: {
              filters: {
                clubId: ctx.clubId,
                players: {
                  playerIds: [ctx.playerId],
                },
              },
            },
            fetchPolicy: 'network-only',
          }),
          apolloClient.refetchQueries({
            include: ['GetClubPlayers'],
          }),
        ]);
      }

      snackbar.success(t('players.topUp.success'));
      close();

      return transaction;
    } finally {
      setIsSaving(false);
    }
  }, [ctx, values, clubCtx, apolloClient, validate, cashbox, t, close]);

  const handlers = useMemo(
    () => ({
      setField,
      open,
      close,
      save,
    }),
    [setField, open, close, save]
  );

  return {
    values,
    errors,
    handlers,
    validate,
    meta: {
      open: Boolean(ctx),
      loading: isSaving,
    },
    context: ctx,
  };
}
