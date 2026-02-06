import { useState } from 'react';
import { useIntl } from 'react-intl';
import { useMutation } from '@apollo/client/react';
import { useSnackbar } from '@/src/components';
import type { MessageKey } from '@/src/generated/messages';
import {
  SwitchSessionDeviceDocument,
  type SwitchSessionDeviceMutation,
  type SwitchSessionDeviceMutationVariables,
} from '@graphql/generated/graphql';

type SwitchSessionDeviceContext = {
  sessionId: string;
  clubId: string;
  currentDeviceId?: string | null;
  currentZoneId?: string | null;
};

export type SwitchSessionDeviceModalValues = {
  newDeviceId: string;
};

export type SwitchSessionDeviceModalErrors = {
  newDeviceId?: string;
  form?: string;
};

const INITIAL_VALUES: SwitchSessionDeviceModalValues = {
  newDeviceId: '',
};

export function useSwitchSessionDeviceModal() {
  const snackbar = useSnackbar();
  const intl = useIntl();
  const t = (id: MessageKey, values?: Record<string, string | number>) =>
    intl.formatMessage({ id }, values);

  const [ctx, setCtx] = useState<SwitchSessionDeviceContext | null>(null);
  const [values, setValues] = useState<SwitchSessionDeviceModalValues>(INITIAL_VALUES);
  const [errors, setErrors] = useState<SwitchSessionDeviceModalErrors>({});

  const [switchSessionDevice, switchState] = useMutation<
    SwitchSessionDeviceMutation,
    SwitchSessionDeviceMutationVariables
  >(SwitchSessionDeviceDocument);

  const open = (next: SwitchSessionDeviceContext) => {
    setCtx(next);
    setValues(INITIAL_VALUES);
    setErrors({});
  };

  const close = () => {
    setCtx(null);
    setValues(INITIAL_VALUES);
    setErrors({});
  };

  const setField =
    <K extends keyof SwitchSessionDeviceModalValues>(key: K) =>
    (value: SwitchSessionDeviceModalValues[K]) => {
      setValues((prev) => ({ ...prev, [key]: value }));
      setErrors((prev) => (key in prev ? { ...prev, [key]: undefined } : prev));
    };

  const validate = () => {
    const nextErrors: SwitchSessionDeviceModalErrors = {};

    if (!ctx) {
      nextErrors.form = t('sessions.entity.actions.errors.noSessionContext');
    }

    if (!values.newDeviceId) {
      nextErrors.newDeviceId = t('sessions.entity.actions.errors.deviceRequired');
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
      const result = await switchSessionDevice({
        variables: {
          input: {
            sessionId: ctx.sessionId,
            newDeviceId: values.newDeviceId,
          },
        },
      });

      snackbar.success(t('sessions.entity.actions.switch.success'));

      return result.data?.switchSessionDevice?.session ?? null;
    } catch (err) {
      const msg = err instanceof Error ? err.message : t('sessions.entity.actions.switch.error');

      setErrors((prev) => ({ ...prev, form: msg }));

      return null;
    }
  };

  return {
    values,
    errors,
    options: {
      excludeDeviceIds: ctx?.currentDeviceId ? [ctx.currentDeviceId] : [],
      clubId: ctx?.clubId ?? '',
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
      loading: switchState.loading,
    },
    context: ctx,
  };
}
