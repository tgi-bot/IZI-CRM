import React from 'react';
import type { ReactNode } from 'react';
import { useIntl } from 'react-intl';
import type { MessageKey } from '@/src/generated/messages';
import { PermissionsProvider } from '@/src/pages/crm/hooks';
import { useAppRouter } from '@/src/core';
import { EntitySwitcher } from '../../components/layout';
import { CrmLayout } from '../../components/layout/CrmLayout';
import { useOrganizationsSectionsConfig } from '../../config';
import { useCurrentOrganization } from '@/src/pages/crm/hooks';
import { PageRoute } from '../PageRoute';

function OrgRouteInner(): ReactNode {
  const intl = useIntl();
  const router = useAppRouter();
  const sectionsConfig = useOrganizationsSectionsConfig();
  const { organization, organizations } = useCurrentOrganization();
  const hasClubs = Number(organization.clubsCount ?? 0) > 0;

  const t = (id: MessageKey) => intl.formatMessage({ id });

  const switcher = (
    <EntitySwitcher
      items={organizations}
      selectedItemId={organization.id}
      onSelect={(id) => router.navigate.organization(id)}
      placeholder={t('sidebar.selectOrganization')}
      showAddOrganization
      onAddOrganization={() => router.navigate.auth.onboarding()}
    />
  );

  return (
    <CrmLayout
      activeTab="organizations"
      sections={sectionsConfig}
      switcher={switcher}
      hasClubs={hasClubs}
    >
      <PageRoute sectionsConfig={sectionsConfig} entityId={organization.id} />
    </CrmLayout>
  );
}

export function OrgRoute(): ReactNode {
  return (
    <PermissionsProvider>
      <OrgRouteInner />
    </PermissionsProvider>
  );
}
