import { useCallback, useState } from 'react';
import { useMutation } from '@apollo/client/react';
import { useIntl } from 'react-intl';
import {
  CreateTariffGroupDocument,
  UpdateTariffGroupDocument,
  type CreateTariffGroupMutation,
  type CreateTariffGroupMutationVariables,
  type TariffGroupFieldsFragment,
  type UpdateTariffGroupMutation,
  type UpdateTariffGroupMutationVariables,
} from '@graphql/generated/graphql';
import { useSnackbar } from '@/src/components';
import {
  validateTariffGroupForm,
  type TariffGroupFormValidationErrors,
} from '../utils/validateTariffGroupForm';

type Mode = 'create' | 'edit';
export type TariffGroupFormState = {
  name: string;
  errors: TariffGroupFormValidationErrors;
};

const INITIAL_FORM_STATE: TariffGroupFormState = {
  name: '',
  errors: {},
};

export function useTariffGroupModal({
  currentPage: _currentPage,
  pageSize: _pageSize,
  search: _search,
  filters: _filters,
}: {
  currentPage?: number;
  pageSize?: number;
  search?: string;
  filters?: {
    clubId: string;
    isDeleted: boolean;
  };
} = {}) {
  const intl = useIntl();
  const snackbar = useSnackbar();
  const refetchQueries = ['GetTariffGroups'];
  const [group, setGroup] = useState<TariffGroupFieldsFragment | null | undefined>(undefined);
  const [form, setForm] = useState<TariffGroupFormState>(INITIAL_FORM_STATE);
  const [createGroup, createState] = useMutation<
    CreateTariffGroupMutation,
    CreateTariffGroupMutationVariables
  >(CreateTariffGroupDocument, {
    refetchQueries,
    awaitRefetchQueries: true,
  });
  const [updateGroup, updateState] = useMutation<
    UpdateTariffGroupMutation,
    UpdateTariffGroupMutationVariables
  >(UpdateTariffGroupDocument, {
    refetchQueries,
    awaitRefetchQueries: true,
  });
  const mode: Mode = group === undefined || group === null ? 'create' : 'edit';
  const readOnly = false;
  const isOpen = group !== undefined;
  const open = (nextGroup: TariffGroupFieldsFragment | null) => {
    setGroup(nextGroup);
    setForm(
      nextGroup
        ? {
            name: nextGroup.name ?? '',
            errors: {},
          }
        : INITIAL_FORM_STATE
    );
  };

  const close = () => {
    setGroup(undefined);
  };

  const setField =
    <K extends keyof TariffGroupFormState>(key: K) =>
    (value: TariffGroupFormState[K]) =>
      setForm((prev) => ({
        ...prev,
        [key]: value,
        errors:
          key !== 'errors' && key in prev.errors
            ? { ...prev.errors, [key]: undefined }
            : prev.errors,
      }));
  const validate = useCallback(() => {
    const result = validateTariffGroupForm(form, intl);

    if (result.ok === false) {
      setForm((prev) => ({ ...prev, errors: result.errors }));
    }

    return result;
  }, [form, intl]);
  const save = async (clubId: string) => {
    const input = {
      name: form.name.trim(),
    };

    if (group) {
      await updateGroup({
        variables: {
          id: group.id,
          input,
        },
      });
      snackbar.success(
        intl.formatMessage(
          { id: 'tariffGroups.category.update.success' },
          { name: form.name.trim() }
        )
      );
    } else {
      await createGroup({
        variables: {
          input: {
            ...input,
            clubId,
          },
        },
      });
      snackbar.success(
        intl.formatMessage(
          { id: 'tariffGroups.category.create.success' },
          { name: form.name.trim() }
        )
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
      editingGroup: group,
    },
  };
}
