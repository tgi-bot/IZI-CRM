import { useMemo, useState } from 'react';
import { useIntl } from 'react-intl';
import { skipToken, useMutation, useQuery } from '@apollo/client/react';
import dayjs, { type Dayjs } from 'dayjs';
import { useSnackbar } from '@/src/components';
import type { MessageKey } from '@/src/generated/messages';
import { UNKNOWN_GUEST_VALUE } from '@/src/components';
import {
  ExtendSessionDocument,
  GetPlayerTariffsDocument,
  PlayerTariffFieldsFragmentDoc,
  PlayerTariffStatus,
  type ExtendSessionMutation,
  type ExtendSessionMutationVariables,
  type GetPlayerTariffsQuery,
  type GetPlayerTariffsQueryVariables,
} from '@graphql/generated/graphql';
import { useFragment as getFragmentData } from '@graphql/generated/fragment-masking';

export type ExtendSessionModalContext = {
  sessionId: string;
  clubId: string;
  playerId: string;
  minFrom: Date;
  zoneId: string | null;
};

export type ExtendSessionModalValues = {
  playerTariffId: string;
  from: Dayjs | null;
  to: Dayjs | null;
};

export type ExtendSessionModalErrors = {
  playerTariffId?: string;
  from?: string;
  to?: string;
  form?: string;
};

const INITIAL_VALUES: ExtendSessionModalValues = {
  playerTariffId: '',
  from: null,
  to: null,
};

export function useExtendSessionModal() {
  const snackbar = useSnackbar();
  const intl = useIntl();
  const t = (id: MessageKey, values?: Record<string, string | number>) =>
    intl.formatMessage({ id }, values);

  const [ctx, setCtx] = useState<ExtendSessionModalContext | null>(null);
  const [values, setValues] = useState<ExtendSessionModalValues>(INITIAL_VALUES);
  const [errors, setErrors] = useState<ExtendSessionModalErrors>({});

  const [extendSession, extendState] = useMutation<
    ExtendSessionMutation,
    ExtendSessionMutationVariables
  >(ExtendSessionDocument);

  const { data: tariffsData, loading: tariffsLoading } = useQuery<
    GetPlayerTariffsQuery,
    GetPlayerTariffsQueryVariables
  >(
    GetPlayerTariffsDocument,
    ctx
      ? {
          variables: {
            filters: {
              clubId: ctx.clubId,
              players:
                ctx.playerId === UNKNOWN_GUEST_VALUE
                  ? { hasPhone: false }
                  : ctx.playerId
                    ? { playerIds: [ctx.playerId] }
                    : undefined,
              status: PlayerTariffStatus.Committed,
            },
            limit: 50,
            offset: 0,
          },
          fetchPolicy: 'cache-and-network',
        }
      : skipToken
  );

  const tariffOptions = useMemo(() => {
    const items = tariffsData?.playerTariffs?.items ?? [];
    const tariffs = items.map((raw) => getFragmentData(PlayerTariffFieldsFragmentDoc, raw));

    const filteredTariffs = ctx?.zoneId
      ? tariffs.filter((pt) => pt.zoneId === ctx.zoneId)
      : tariffs;

    return filteredTariffs.map((pt) => {
      const label = pt.name ?? pt.id;

      return { value: pt.id, label };
    });
  }, [tariffsData, ctx?.zoneId]);

  const open = (next: ExtendSessionModalContext) => {
    setCtx(next);
    setValues((prev) => ({
      ...INITIAL_VALUES,
      from: dayjs(next.minFrom),
      to: prev.to,
    }));
    setErrors({});
  };

  const close = () => {
    setCtx(null);
    setValues(INITIAL_VALUES);
    setErrors({});
  };

  const setField =
    <K extends keyof ExtendSessionModalValues>(key: K) =>
    (value: ExtendSessionModalValues[K]) => {
      setValues((prev) => {
        const next = { ...prev, [key]: value };

        if (key === 'from' && value && ctx) {
          const fromTime = (value as Dayjs).toDate().getTime();
          const minFromTime = ctx.minFrom.getTime();

          if (fromTime < minFromTime) {
            next.from = dayjs(ctx.minFrom);
          }

          if (next.to && next.to.toDate().getTime() <= next.from!.toDate().getTime()) {
            next.to = null;
          }
        }

        return next;
      });
      setErrors((prev) => (key in prev ? { ...prev, [key]: undefined } : prev));
    };

  const validate = () => {
    const nextErrors: ExtendSessionModalErrors = {};

    if (!ctx) {
      nextErrors.form = t('sessions.entity.actions.errors.noSessionContext');
    }

    if (!values.playerTariffId) {
      nextErrors.playerTariffId = t('sessions.entity.actions.errors.playerTariffRequired');
    }

    if (!values.from) {
      nextErrors.from = t('sessions.entity.actions.errors.fromRequired');
    } else if (ctx && values.from.toDate().getTime() < ctx.minFrom.getTime()) {
      nextErrors.from = t('sessions.entity.actions.errors.fromTooEarly', {
        minFrom: ctx.minFrom.toISOString(),
      });
    }

    if (!values.to) {
      nextErrors.to = t('sessions.entity.actions.errors.toRequired');
    } else if (values.from && values.to.toDate().getTime() <= values.from.toDate().getTime()) {
      nextErrors.to = t('sessions.entity.actions.errors.toBeforeFrom');
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);

      return { ok: false as const, errors: nextErrors };
    }

    return { ok: true as const };
  };

  const save = async () => {
    const validation = validate();

    if (!validation.ok || !ctx) return null;
    try {
      const result = await extendSession({
        variables: {
          input: {
            sessionId: ctx.sessionId,
            playerTariffId: values.playerTariffId,
            plannedEndAt: values.to!.toDate().toISOString(),
          },
        },
      });

      snackbar.success(t('sessions.entity.actions.extend.success'));

      return result.data?.extendSession?.session ?? null;
    } catch (err) {
      const msg = err instanceof Error ? err.message : t('sessions.entity.actions.extend.error');

      setErrors((prev) => ({ ...prev, form: msg }));

      return null;
    }
  };

  return {
    values,
    errors,
    options: {
      tariffOptions,
      tariffsLoading,
    },
    handlers: {
      setField,
      open,
      close,
      save,
    },
    validate,
    meta: {
      open: Boolean(ctx),
      loading: extendState.loading,
    },
    context: ctx,
  };
}
