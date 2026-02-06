import { useCallback, useState } from 'react';
import { useIntl } from 'react-intl';
import dayjs, { type Dayjs } from 'dayjs';
import { useMutation, useApolloClient } from '@apollo/client/react';
import {
  CreateDeviceHoldDocument,
  type CreateDeviceHoldMutation,
  type CreateDeviceHoldMutationVariables,
} from '@graphql/generated/graphql';
import {
  validateCreateHoldForm,
  type CreateHoldFormValidationErrors,
} from '../utils/validateCreateHoldForm';

export type CreateHoldFormState = {
  deviceId: string | null;
  reason: string;
  startDate: Dayjs | null;
  startTime: Dayjs | null;
  endDate: Dayjs | null;
  endTime: Dayjs | null;
  errors: CreateHoldFormValidationErrors;
};

const INITIAL_FORM_STATE: CreateHoldFormState = {
  deviceId: null,
  reason: '',
  startDate: dayjs(),
  startTime: dayjs(),
  endDate: null,
  endTime: null,
  errors: {},
};

export function useCreateHoldModal() {
  const intl = useIntl();
  const apolloClient = useApolloClient();
  const [isOpen, setIsOpen] = useState(false);
  const [form, setForm] = useState<CreateHoldFormState>(INITIAL_FORM_STATE);
  const [isRefetching, setIsRefetching] = useState(false);
  const [createHoldMutation, { loading: createLoading }] = useMutation<
    CreateDeviceHoldMutation,
    CreateDeviceHoldMutationVariables
  >(CreateDeviceHoldDocument);

  const open = useCallback((deviceId?: string | null) => {
    const now = dayjs();

    setIsOpen(true);
    setForm({
      ...INITIAL_FORM_STATE,
      deviceId: deviceId ?? null,
      startDate: now,
      startTime: now,
      endDate: null,
      endTime: null,
    });
  }, []);

  const close = useCallback(() => {
    if (!createLoading && !isRefetching) {
      setIsOpen(false);
      setForm(INITIAL_FORM_STATE);
    }
  }, [createLoading, isRefetching]);

  const setReason = useCallback((value: string) => {
    setForm((prev) => {
      if (!prev.errors.reason) {
        return { ...prev, reason: value };
      }

      return {
        ...prev,
        reason: value,
        errors: { ...prev.errors, reason: undefined },
      };
    });
  }, []);

  const setField = useCallback(
    <K extends keyof CreateHoldFormState>(key: K) =>
      (value: CreateHoldFormState[K]) => {
        setForm((prev) => {
          if (key === 'errors') {
            return { ...prev, [key]: value };
          }

          // Only clear errors for device and reason (frontend validation)
          const errorKey = key === 'deviceId' ? 'device' : key === 'reason' ? 'reason' : null;

          if (
            errorKey &&
            errorKey in prev.errors &&
            prev.errors[errorKey as keyof typeof prev.errors]
          ) {
            const nextErrors = { ...prev.errors };

            nextErrors[errorKey as keyof typeof nextErrors] = undefined;

            return {
              ...prev,
              [key]: value,
              errors: nextErrors,
            };
          }

          return { ...prev, [key]: value };
        });
      },
    []
  ) as <K extends keyof CreateHoldFormState>(key: K) => (value: CreateHoldFormState[K]) => void;

  const validate = useCallback(() => {
    const result = validateCreateHoldForm(form, intl);

    if (result.ok === false) {
      setForm((prev) => ({ ...prev, errors: result.errors }));
    }

    return result;
  }, [form, intl]);

  const save = useCallback(async () => {
    const result = validate();

    if (!result.ok) {
      return;
    }

    const from = form
      .startDate!.hour(form.startTime!.hour())
      .minute(form.startTime!.minute())
      .second(0)
      .millisecond(0);
    const to = form
      .endDate!.hour(form.endTime!.hour())
      .minute(form.endTime!.minute())
      .second(0)
      .millisecond(0);

    await createHoldMutation({
      variables: {
        input: {
          deviceId: form.deviceId!,
          dateTimeRange: {
            from: from.toDate().toISOString(),
            to: to.toDate().toISOString(),
          },
          reason: form.reason.trim(),
        },
      },
    });
    setIsRefetching(true);
    try {
      await apolloClient.refetchQueries({
        include: ['GetDeviceHolds', 'GetSessionsForTimeline'],
      });
    } finally {
      setIsRefetching(false);
    }

    close();
  }, [form, validate, createHoldMutation, apolloClient, close]);

  const { errors, ...values } = form;

  return {
    values,
    errors,
    handlers: {
      setField,
      setReason,
      open,
      close,
      save,
    },
    validate,
    meta: {
      open: isOpen,
      loading: createLoading || isRefetching,
    },
  };
}
