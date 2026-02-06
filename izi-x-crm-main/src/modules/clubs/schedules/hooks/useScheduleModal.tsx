import { useCallback, useState } from 'react';
import { useMutation } from '@apollo/client/react';
import { useIntl } from 'react-intl';
import {
  CreateScheduleDocument,
  UpdateScheduleDocument,
  type CreateScheduleMutation,
  type CreateScheduleMutationVariables,
  type ScheduleFieldsFragment,
  type UpdateScheduleMutation,
  type UpdateScheduleMutationVariables,
  DayOfWeek,
  type TimeIntervalInput,
} from '@graphql/generated/graphql';
import { useSnackbar } from '@/src/components';
import { useCurrentClub } from '@/src/pages/crm/hooks';
import {
  validateScheduleForm,
  type ScheduleFormValidationErrors,
} from '../utils/validateScheduleForm';
import { dayOfWeekToNumber, numberToDayOfWeek } from '@/src/components';

type Mode = 'create' | 'edit' | 'view';
export type TimeIntervalUI = {
  from: string;
  to: string;
};
export type ScheduleFormState = {
  name: string;
  daysOfWeek: number[]; // 0-6 для UI
  timeIntervals: TimeIntervalUI[]; // {from, to} для UI
  includedDates: string[]; // YYYY-MM-DD
  excludedDates: string[]; // YYYY-MM-DD
  validFrom: string | null; // YYYY-MM-DD
  validUntil: string | null; // YYYY-MM-DD
  errors: ScheduleFormValidationErrors;
};

const INITIAL_FORM_STATE: ScheduleFormState = {
  name: '',
  daysOfWeek: [],
  timeIntervals: [],
  includedDates: [],
  excludedDates: [],
  validFrom: null,
  validUntil: null,
  errors: {},
};

export function useScheduleModal() {
  const snackbar = useSnackbar();
  const { clubId } = useCurrentClub();
  const intl = useIntl();
  const [schedule, setSchedule] = useState<ScheduleFieldsFragment | null | undefined>(undefined);
  const [scheduleToClone, setScheduleToClone] = useState<ScheduleFieldsFragment | null>(null);
  const [form, setForm] = useState<ScheduleFormState>(INITIAL_FORM_STATE);
  const [createSchedule, createState] = useMutation<
    CreateScheduleMutation,
    CreateScheduleMutationVariables
  >(CreateScheduleDocument, {
    refetchQueries: ['GetSchedules'],
    awaitRefetchQueries: true,
  });
  const [updateSchedule, updateState] = useMutation<
    UpdateScheduleMutation,
    UpdateScheduleMutationVariables
  >(UpdateScheduleDocument, {
    refetchQueries: ['GetSchedules'],
    awaitRefetchQueries: true,
  });
  const mode: Mode =
    schedule === undefined || schedule === null ? 'create' : schedule.isSystem ? 'view' : 'edit';
  const readOnly =
    schedule !== undefined && schedule !== null
      ? schedule.isSystem === true ||
        (schedule.deletedAt !== null && schedule.deletedAt !== undefined)
      : false;
  const isOpen = schedule !== undefined || scheduleToClone !== null;
  const open = (nextSchedule: ScheduleFieldsFragment | null, toClone?: ScheduleFieldsFragment) => {
    if (toClone) {
      setSchedule(null);
      setScheduleToClone(toClone);
      setForm({
        name: `${toClone.name} (${intl.formatMessage({ id: 'schedules.clone.nameSuffix' })})`,
        daysOfWeek: toClone.daysOfWeek.map((d) => dayOfWeekToNumber(d)),
        timeIntervals: toClone.timeIntervals.map((ti) => ({
          from: ti.startTime,
          to: ti.endTime,
        })),
        includedDates: toClone.includedDates,
        excludedDates: toClone.excludedDates,
        validFrom: toClone.validFrom ?? null,
        validUntil: toClone.validUntil ?? null,
        errors: {},
      });
    } else {
      setScheduleToClone(null);
      setSchedule(nextSchedule);
      setForm(
        nextSchedule
          ? {
              name: nextSchedule.name ?? '',
              daysOfWeek: nextSchedule.daysOfWeek.map((d) => dayOfWeekToNumber(d)),
              timeIntervals: nextSchedule.timeIntervals.map((ti) => ({
                from: ti.startTime,
                to: ti.endTime,
              })),
              includedDates: nextSchedule.includedDates,
              excludedDates: nextSchedule.excludedDates,
              validFrom: nextSchedule.validFrom ?? null,
              validUntil: nextSchedule.validUntil ?? null,
              errors: {},
            }
          : INITIAL_FORM_STATE
      );
    }
  };

  const close = () => {
    setSchedule(undefined);
    setScheduleToClone(null);
  };

  const setField =
    <K extends keyof ScheduleFormState>(key: K) =>
    (value: ScheduleFormState[K]) =>
      setForm((prev) => {
        const newForm = { ...prev, [key]: value };

        if (key !== 'errors' && key in prev.errors) {
          newForm.errors = { ...prev.errors, [key]: undefined };
        }

        return newForm;
      });
  const save = async () => {
    const daysOfWeekEnum: DayOfWeek[] = form.daysOfWeek.map((d) => numberToDayOfWeek(d));
    const timeIntervalsInput: TimeIntervalInput[] = form.timeIntervals.map((ti) => ({
      startTime: ti.from,
      endTime: ti.to,
    }));
    const input = {
      name: form.name.trim(),
      daysOfWeek: daysOfWeekEnum,
      timeIntervals: timeIntervalsInput,
      includedDates: form.includedDates,
      excludedDates: form.excludedDates,
      validFrom: form.validFrom || undefined,
      validUntil: form.validUntil || undefined,
    };

    if (schedule) {
      await updateSchedule({
        variables: {
          id: schedule.id,
          input,
        },
      });
      snackbar.success(
        intl.formatMessage({ id: 'schedules.schedule.update.success' }, { name: form.name.trim() })
      );
    } else {
      await createSchedule({
        variables: {
          input: {
            ...input,
            clubId,
          },
        },
      });
      snackbar.success(
        intl.formatMessage({ id: 'schedules.schedule.create.success' }, { name: form.name.trim() })
      );
    }

    close();
  };

  const validate = useCallback(() => {
    const result = validateScheduleForm(form, intl);

    if (result.ok === false) {
      setForm((prev) => ({ ...prev, errors: result.errors }));
    }

    return result;
  }, [form, intl]);

  return {
    values: {
      name: form.name,
      daysOfWeek: form.daysOfWeek,
      timeIntervals: form.timeIntervals,
      includedDates: form.includedDates,
      excludedDates: form.excludedDates,
      validFrom: form.validFrom,
      validUntil: form.validUntil,
    },
    errors: form.errors,
    handlers: {
      setField,
      open,
      close,
      save,
    },
    validate,
    meta: {
      open: isOpen,
      mode,
      readOnly,
      loading: createState.loading || updateState.loading,
      editingSchedule: schedule,
    },
  };
}
