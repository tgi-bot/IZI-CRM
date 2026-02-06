import React from 'react';
import type { ReactNode } from 'react';
import { Suspense } from 'react';
import { useCreateOrganizationForm } from './hooks/useCreateOrganizationForm';
import { CreateOrganizationView } from './views/CreateOrganizationView';
import { AppLoading } from '@/src/components';

export function CreateOrganization(): ReactNode {
  return (
    <Suspense fallback={<AppLoading fullscreen={false} />}>
      <CreateOrganizationInner />
    </Suspense>
  );
}

function CreateOrganizationInner(): ReactNode {
  const form = useCreateOrganizationForm();

  return (
    <CreateOrganizationView
      name={form.name}
      nameError={form.nameError}
      loading={form.loading}
      hasOrganizations={form.organizations.length > 0}
      onNameChange={form.onNameChange}
      onSubmit={(e) => {
        void form.onSubmit(e);
      }}
      onBack={form.onBack}
      onLogout={form.onLogout}
    />
  );
}
