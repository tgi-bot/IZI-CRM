import { useCallback, useState } from 'react';
import { useMutation } from '@apollo/client/react';
import { useIntl } from 'react-intl';
import {
  CreatePlayerGroupDocument,
  UpdatePlayerGroupDocument,
  type CreatePlayerGroupMutation,
  type CreatePlayerGroupMutationVariables,
  type PlayerGroupFieldsFragment,
  type UpdatePlayerGroupMutation,
  type UpdatePlayerGroupMutationVariables,
} from '@graphql/generated/graphql';
import { useSnackbar } from '@/src/components';
import { useCurrentOrganization } from '@/src/pages/crm/hooks';
import {
  validatePlayerGroupForm,
  type PlayerGroupFormValidationErrors,
} from '../utils/validatePlayerGroupForm';

type Mode = 'create' | 'edit' | 'view';

export type PlayerGroupFormState = {
  name: string;
  description: string;
  errors: PlayerGroupFormValidationErrors;
};

const INITIAL_FORM_STATE: PlayerGroupFormState = {
  name: '',
  description: '',
  errors: {},
};

export function usePlayerGroupModal() {
  const snackbar = useSnackbar();
  const { organizationId } = useCurrentOrganization();
  const intl = useIntl();
  const [group, setGroup] = useState<PlayerGroupFieldsFragment | null | undefined>(undefined);
  const [form, setForm] = useState<PlayerGroupFormState>(INITIAL_FORM_STATE);
  const [createGroup, createState] = useMutation<
    CreatePlayerGroupMutation,
    CreatePlayerGroupMutationVariables
  >(CreatePlayerGroupDocument, {
    refetchQueries: ['GetPlayerGroups'],
    awaitRefetchQueries: true,
  });
  const [updateGroup, updateState] = useMutation<
    UpdatePlayerGroupMutation,
    UpdatePlayerGroupMutationVariables
  >(UpdatePlayerGroupDocument, {
    refetchQueries: ['GetPlayerGroups'],
    awaitRefetchQueries: true,
  });
  const mode: Mode = group === undefined || group === null ? 'create' : 'edit';
  const readOnly = false;
  const isOpen = group !== undefined;
  const open = (nextGroup: PlayerGroupFieldsFragment | null) => {
    setGroup(nextGroup);
    setForm(
      nextGroup
        ? {
            name: nextGroup.name ?? '',
            description: nextGroup.description ?? '',
            errors: {},
          }
        : INITIAL_FORM_STATE
    );
  };

  const close = () => {
    setGroup(undefined);
  };

  const setField =
    <K extends keyof PlayerGroupFormState>(key: K) =>
    (value: PlayerGroupFormState[K]) =>
      setForm((prev) => ({
        ...prev,
        [key]: value,
        errors:
          key !== 'errors' && key in prev.errors
            ? { ...prev.errors, [key]: undefined }
            : prev.errors,
      }));
  const validate = useCallback(() => {
    const result = validatePlayerGroupForm(form, intl);

    if (result.ok === false) {
      setForm((prev) => ({ ...prev, errors: result.errors }));
    }

    return result;
  }, [form, intl]);
  const save = async () => {
    const input = {
      name: form.name.trim(),
      description: form.description.trim() || null,
    };

    if (group) {
      await updateGroup({
        variables: {
          id: group.id,
          input,
        },
      });
      snackbar.success(
        intl.formatMessage({ id: 'playersGroups.group.update.success' }, { name: form.name.trim() })
      );
    } else {
      await createGroup({
        variables: {
          input: {
            ...input,
            organizationId,
          },
        },
      });
      snackbar.success(
        intl.formatMessage({ id: 'playersGroups.group.create.success' }, { name: form.name.trim() })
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
    },
  };
}
