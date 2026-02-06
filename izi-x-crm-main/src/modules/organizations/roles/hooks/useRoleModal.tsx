import { useCallback, useState } from 'react';
import { useMutation } from '@apollo/client/react';
import { useIntl } from 'react-intl';
import {
  CreateRoleDocument,
  SystemUserRole,
  UpdateRoleDocument,
  type CreateRoleMutation,
  type CreateRoleMutationVariables,
  type RoleFieldsFragment,
  type UpdateRoleMutation,
  type UpdateRoleMutationVariables,
} from '@graphql/generated/graphql';
import { formatEnumLabel, useSnackbar } from '@/src/components';
import { useCurrentOrganization } from '@/src/pages/crm/hooks';
import type { AccessKey } from '@/src/core';
import { inferAccessKeysFromPermissions, resolveRequiredPermissions } from '@/src/core';

type Mode = 'create' | 'edit';

export interface RoleFormValidationErrors {
  name?: string;
}

type RoleFormValidationResult = { ok: true } | { ok: false; errors: RoleFormValidationErrors };

export type RoleFormState = {
  name: string;
  fullAccess: boolean;
  accessKeys: AccessKey[];
  errors: RoleFormValidationErrors;
};

const INITIAL_FORM_STATE: RoleFormState = {
  name: '',
  fullAccess: false,
  accessKeys: [],
  errors: {},
};

export function useRoleModal() {
  const snackbar = useSnackbar();
  const { organizationId } = useCurrentOrganization();
  const intl = useIntl();

  const [role, setRole] = useState<RoleFieldsFragment | null | undefined>(undefined);
  const [form, setForm] = useState<RoleFormState>(INITIAL_FORM_STATE);

  const [createRole, createState] = useMutation<CreateRoleMutation, CreateRoleMutationVariables>(
    CreateRoleDocument,
    {
      refetchQueries: ['GetRoles'],
      awaitRefetchQueries: true,
    }
  );
  const [updateRole, updateState] = useMutation<UpdateRoleMutation, UpdateRoleMutationVariables>(
    UpdateRoleDocument
  );

  const mode: Mode = role === undefined || role === null ? 'create' : 'edit';

  // System roles (role.code != null) must be fully read-only.
  const readOnly = Boolean(role && role.code);
  const isOpen = role !== undefined;

  const open = (nextRole: RoleFieldsFragment | null) => {
    setRole(nextRole);
    setForm(
      nextRole
        ? {
            name:
              nextRole.name?.trim() ||
              formatEnumLabel(
                intl,
                SystemUserRole,
                nextRole.code,
                intl.formatMessage({ id: 'roles.system.unnamed' })
              ) ||
              '',
            fullAccess: nextRole.fullAccess ?? false,
            accessKeys:
              nextRole.fullAccess === true
                ? []
                : inferAccessKeysFromPermissions({
                    club: nextRole.clubPermissions ?? [],
                    org: nextRole.orgPermissions ?? [],
                  }),
            errors: {},
          }
        : INITIAL_FORM_STATE
    );
  };

  const close = () => {
    setRole(undefined);
  };

  const setField =
    <K extends keyof RoleFormState>(key: K) =>
    (value: RoleFormState[K]) =>
      setForm((prev) => ({
        ...prev,
        [key]: value,
        errors:
          key !== 'errors' && key in prev.errors
            ? { ...prev.errors, [key]: undefined }
            : prev.errors,
      }));

  const validate = useCallback(() => {
    const errors: RoleFormValidationErrors = {};

    if (!form.name.trim()) {
      errors.name = intl.formatMessage({ id: 'errors.roleNameRequired' });
    }

    const result: RoleFormValidationResult =
      Object.keys(errors).length > 0 ? { ok: false, errors } : { ok: true };

    if (result.ok === false) {
      setForm((prev) => ({ ...prev, errors: result.errors }));
    }

    return result;
  }, [form, intl]);

  const save = async () => {
    const granted = form.fullAccess
      ? { club: [], org: [] }
      : resolveRequiredPermissions(form.accessKeys);

    const input = {
      name: form.name.trim(),
      fullAccess: form.fullAccess,
      orgPermissions: granted.org,
      clubPermissions: granted.club,
    };

    if (role) {
      await updateRole({
        variables: {
          id: role.id,
          input,
        },
      });
      snackbar.success(
        intl.formatMessage({ id: 'role.update.success' }, { name: form.name.trim() })
      );
    } else {
      await createRole({
        variables: {
          input: {
            ...input,
            organizationId,
          },
        },
      });
      snackbar.success(
        intl.formatMessage({ id: 'role.create.success' }, { name: form.name.trim() })
      );
    }

    close();
  };

  const { errors, ...values } = form;

  return {
    values,
    errors,
    options: {
      // Used by the view to detect permission state mismatches vs our access key model.
      // WHY: roles can be "broken" (partial permissions inside a key). Saving via accessKeys
      // normalizes the permission set (adds missing perms and/or removes partial ones).
      rolePermissions:
        role && role.fullAccess !== true
          ? {
              club: role.clubPermissions ?? [],
              org: role.orgPermissions ?? [],
            }
          : null,
    },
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
