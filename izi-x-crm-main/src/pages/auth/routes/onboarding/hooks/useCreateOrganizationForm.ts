import { useState } from 'react';
import type { FormEvent } from 'react';
import { useIntl } from 'react-intl';
import { useSuspenseQuery, useMutation } from '@apollo/client/react';
import { GetOrganizationsDocument, CreateOrganizationDocument } from '@graphql/generated/graphql';
import { useAuth } from '@/src/core';
import { useAppRouter } from '@/src/core';

export function useCreateOrganizationForm() {
  const intl = useIntl();
  const router = useAppRouter();
  const { logout } = useAuth();
  const { data: organizationsData } = useSuspenseQuery(GetOrganizationsDocument);
  const [createOrganizationMutation, { loading }] = useMutation(CreateOrganizationDocument);

  const organizations = organizationsData?.organizations?.items ?? [];

  const [name, setName] = useState('');
  const [nameError, setNameError] = useState<string | null>(null);

  const onSubmit = async (e: FormEvent): Promise<void> => {
    e.preventDefault();

    setNameError(null);

    if (!name.trim()) {
      setNameError(intl.formatMessage({ id: 'create.nameRequired' }));

      return;
    }

    const result = await createOrganizationMutation({
      variables: {
        input: { name: name.trim() },
      },
    });

    const organization = result.data?.createOrganization?.organization;

    if (organization) {
      router.navigate.organizationClubs(organization.id);
    }
  };

  const onNameChange = (value: string): void => {
    setName(value);
    setNameError(null);
  };

  const onBack = (): void => {
    const firstOrg = organizations[0];

    if (firstOrg) {
      router.navigate.organizationClubs(firstOrg.id);
    }
  };

  return {
    name,
    nameError,
    loading,
    organizations,
    onNameChange,
    onSubmit,
    onBack,
    onLogout: logout,
  };
}
