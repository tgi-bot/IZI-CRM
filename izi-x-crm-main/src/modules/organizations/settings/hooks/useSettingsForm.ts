import { useEffect, useState } from 'react';
import { useMutation, useQuery } from '@apollo/client/react';
import { useIntl } from 'react-intl';
import {
  UpdateOrganizationDocument,
  GetOrganizationsDocument,
  type UpdateOrganizationMutation,
  type UpdateOrganizationMutationVariables,
  type GetOrganizationsQuery,
} from '@graphql/generated/graphql';
import { useSnackbar } from '@/src/components';

type Organization = GetOrganizationsQuery['organizations']['items'][0];

export type SettingsFormState = {
  name: string;
};

const INITIAL_FORM_STATE: SettingsFormState = {
  name: '',
};

export function useSettingsForm(organization: Organization | undefined) {
  const snackbar = useSnackbar();
  const intl = useIntl();
  const { refetch: refetchOrganizations } = useQuery(GetOrganizationsDocument);

  const [form, setForm] = useState<SettingsFormState>(INITIAL_FORM_STATE);
  const [error, setError] = useState<string | null>(null);

  const [updateOrganizationMutation, { loading }] = useMutation<
    UpdateOrganizationMutation,
    UpdateOrganizationMutationVariables
  >(UpdateOrganizationDocument, {
    refetchQueries: ['GetOrganizations'],
    awaitRefetchQueries: true,
  });

  // Инициализация формы при изменении organization
  useEffect(() => {
    if (organization) {
      setForm({
        name: organization.name,
      });
      setError(null);
    }
  }, [organization?.id]);

  const setField =
    <K extends keyof SettingsFormState>(key: K) =>
    (value: SettingsFormState[K]) =>
      setForm((prev) => ({ ...prev, [key]: value }));

  const hasChanges = organization ? form.name !== organization.name : false;

  const save = async () => {
    if (!organization || !form.name.trim() || !hasChanges) {
      return;
    }

    setError(null);

    if (!form.name.trim()) {
      setError(intl.formatMessage({ id: 'errors.orgNameRequired' }));

      return;
    }

    try {
      await updateOrganizationMutation({
        variables: {
          id: organization.id,
          input: { name: form.name.trim() },
        },
      });

      await refetchOrganizations();

      snackbar.success(intl.formatMessage({ id: 'update.success' }, { name: form.name.trim() }));
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : intl.formatMessage({ id: 'update.error' });

      setError(errorMessage);
    }
  };

  const cancel = () => {
    if (organization) {
      setForm({
        name: organization.name,
      });
      setError(null);
    }
  };

  return {
    values: form,
    handlers: {
      setField,
      save,
      cancel,
    },
    meta: {
      hasChanges,
      loading,
      error,
      organizationName: organization?.name,
    },
  };
}
