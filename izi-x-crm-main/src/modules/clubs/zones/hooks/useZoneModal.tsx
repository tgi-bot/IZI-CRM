import { useCallback, useState } from 'react';
import { useMutation } from '@apollo/client/react';
import { useIntl } from 'react-intl';
import {
  CreateZoneDocument,
  UpdateZoneDocument,
  type CreateZoneMutation,
  type CreateZoneMutationVariables,
  type ZoneFieldsFragment,
  type UpdateZoneMutation,
  type UpdateZoneMutationVariables,
} from '@graphql/generated/graphql';
import { useSnackbar } from '@/src/components';
import { validateZoneForm, type ZoneFormValidationErrors } from '../utils/validateZoneForm';

type Mode = 'create' | 'edit';
export type ZoneFormState = {
  name: string;
  errors: ZoneFormValidationErrors;
};

const INITIAL_FORM_STATE: ZoneFormState = {
  name: '',
  errors: {},
};

export interface UseZoneModalParams {
  currentPage?: number;
  pageSize?: number;
  search?: string;
}
export function useZoneModal(_params: UseZoneModalParams = {}) {
  const snackbar = useSnackbar();
  const intl = useIntl();
  const refetchQueries = ['GetZones'];
  const [zone, setZone] = useState<ZoneFieldsFragment | null | undefined>(undefined);
  const [form, setForm] = useState<ZoneFormState>(INITIAL_FORM_STATE);
  const [createZone, createState] = useMutation<CreateZoneMutation, CreateZoneMutationVariables>(
    CreateZoneDocument,
    {
      refetchQueries,
      awaitRefetchQueries: true,
    }
  );
  const [updateZone, updateState] = useMutation<UpdateZoneMutation, UpdateZoneMutationVariables>(
    UpdateZoneDocument,
    {
      refetchQueries,
      awaitRefetchQueries: true,
    }
  );
  const mode: Mode = zone === undefined || zone === null ? 'create' : 'edit';
  const readOnly = false;
  const isOpen = zone !== undefined;
  const open = (nextZone: ZoneFieldsFragment | null) => {
    setZone(nextZone);
    setForm(
      nextZone
        ? {
            name: nextZone.name ?? '',
            errors: {},
          }
        : INITIAL_FORM_STATE
    );
  };

  const close = () => {
    setZone(undefined);
  };

  const setField =
    <K extends keyof ZoneFormState>(key: K) =>
    (value: ZoneFormState[K]) =>
      setForm((prev) => ({
        ...prev,
        [key]: value,
        errors:
          key !== 'errors' && key in prev.errors
            ? { ...prev.errors, [key]: undefined }
            : prev.errors,
      }));
  const validate = useCallback(() => {
    const result = validateZoneForm(form, intl);

    if (result.ok === false) {
      setForm((prev) => ({ ...prev, errors: result.errors }));
    }

    return result;
  }, [form, intl]);
  const save = async (clubId: string) => {
    const input = {
      name: form.name.trim(),
    };

    if (zone) {
      await updateZone({
        variables: {
          clubId,
          id: zone.id,
          input,
        },
      });
      snackbar.success(
        intl.formatMessage({ id: 'zones.zone.update.success' }, { name: form.name.trim() })
      );
    } else {
      await createZone({
        variables: {
          input: {
            ...input,
            clubId,
          },
        },
      });
      snackbar.success(
        intl.formatMessage({ id: 'zones.zone.create.success' }, { name: form.name.trim() })
      );
    }

    close();
  };

  const { errors, ...values } = form;

  return {
    values,
    errors,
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
      editingZone: zone,
    },
  };
}
