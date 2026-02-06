import { useCallback, useState } from 'react';
import { useMutation, useQuery } from '@apollo/client/react';
import { useIntl } from 'react-intl';
import {
  AssignOrganizationUserRolesDocument,
  GetRolesDocument,
  GetCrmClubsDocument,
  type AssignOrganizationUserRolesMutation,
  type AssignOrganizationUserRolesMutationVariables,
  type GetRolesQuery,
  type GetCrmClubsQuery,
  type RoleAssignment,
  type UserFieldsFragment,
  type RoleFieldsFragment,
  type ClubBasicFieldsFragment,
  ClubBasicFieldsFragmentDoc,
  RoleFieldsFragmentDoc,
} from '@graphql/generated/graphql';
import { useFragment as getFragmentData } from '@graphql/generated/fragment-masking';
import { useSnackbar } from '@/src/components';
import { useCurrentOrganization } from '@/src/pages/crm/hooks';
import { validateUserForm, type UserFormValidationErrors } from '../utils/validateUserForm';

export type UserFormState = {
  email: string;
  roleAssignments: RoleAssignment[];
  errors: UserFormValidationErrors;
};

const INITIAL_FORM_STATE: UserFormState = {
  email: '',
  roleAssignments: [],
  errors: {},
};

export function useUserModal() {
  const snackbar = useSnackbar();
  const { organizationId } = useCurrentOrganization();
  const intl = useIntl();

  const [user, setUser] = useState<UserFieldsFragment | null | undefined>(undefined);
  const [form, setForm] = useState<UserFormState>(INITIAL_FORM_STATE);

  const isOpen = user !== undefined;

  // Load roles and clubs - only when modal is open
  const { data: rolesData, loading: rolesLoading } = useQuery<GetRolesQuery>(GetRolesDocument, {
    variables: {
      orgId: organizationId!,
      limit: 100,
      offset: 0,
    },
    skip: !isOpen || !organizationId,
    fetchPolicy: 'cache-and-network',
  });
  const roles: RoleFieldsFragment[] = (rolesData?.roles?.items ?? []).map((r) =>
    getFragmentData(RoleFieldsFragmentDoc, r)
  );

  const { data: clubsData, loading: clubsLoading } = useQuery<GetCrmClubsQuery>(
    GetCrmClubsDocument,
    {
      variables: {
        limit: 300,
        offset: 0,
        organizationId: organizationId!,
      },
      skip: !isOpen || !organizationId,
      fetchPolicy: 'cache-and-network',
    }
  );
  const clubs: ClubBasicFieldsFragment[] = (clubsData?.crmClubs?.items ?? []).map((c) => {
    const club = getFragmentData(ClubBasicFieldsFragmentDoc, c);

    return club;
  });

  const loadingData = rolesLoading || clubsLoading;

  const [assignMutation, { loading }] = useMutation<
    AssignOrganizationUserRolesMutation,
    AssignOrganizationUserRolesMutationVariables
  >(AssignOrganizationUserRolesDocument, {
    refetchQueries: ['GetOrganizationUsers'],
    awaitRefetchQueries: true,
  });

  const mode = user === undefined || user === null ? 'create' : 'edit';

  const open = (nextUser: UserFieldsFragment | null) => {
    setUser(nextUser);
    setForm(
      nextUser
        ? {
            email: nextUser.user.email ?? '',
            roleAssignments:
              nextUser.roles?.map((r) => ({
                roleId: r.roleId,
                clubIds: r.clubIds ?? [],
              })) ?? [],
            errors: {},
          }
        : INITIAL_FORM_STATE
    );
  };

  const close = () => {
    setUser(undefined);
  };

  const setField =
    <K extends keyof UserFormState>(key: K) =>
    (value: UserFormState[K]) =>
      setForm((prev) => {
        const newForm = { ...prev, [key]: value };

        if (key !== 'errors' && key in prev.errors) {
          newForm.errors = { ...prev.errors, [key]: undefined };
        }

        return newForm;
      });

  const save = async () => {
    const result = validateUserForm(form, intl);

    if (result.ok === false) {
      setForm((prev) => ({ ...prev, errors: result.errors }));

      return;
    }

    await assignMutation({
      variables: {
        input: {
          organizationId,
          email: form.email.trim(),
          roles: form.roleAssignments,
        },
      },
    });

    const userName = form.email.trim();

    snackbar.success(intl.formatMessage({ id: 'users.save.success' }, { name: userName }));

    close();
  };

  const validate = useCallback(() => {
    const result = validateUserForm(form, intl);

    if (result.ok === false) {
      setForm((prev) => ({ ...prev, errors: result.errors }));
    }

    return result;
  }, [form, intl]);

  return {
    values: {
      email: form.email,
      roleAssignments: form.roleAssignments,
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
      loading,
      loadingData,
      roles,
      clubs,
      editingUser: user,
    },
  };
}
