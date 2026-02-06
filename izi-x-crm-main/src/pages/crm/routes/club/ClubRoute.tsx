import React from 'react';
import type { ReactNode } from 'react';
import { useIntl } from 'react-intl';
import type { MessageKey } from '@/src/generated/messages';
import { EntityOverlay } from '@/src/core';
import { PermissionsProvider } from '@/src/pages/crm/hooks';
import { useAppRouter } from '@/src/core';
import { EntitySwitcher } from '../../components/layout';
import { CrmLayout } from '../../components/layout/CrmLayout';
import { useClubsSectionsConfig } from '../../config';
import { useCurrentClub } from '@/src/pages/crm/hooks';
import { useCurrentShiftStatus } from '@/src/modules/clubs/shifts/hooks/useCurrentShiftStatus';
import { CashboxProvider } from '@/src/core';
import { PageRoute } from '../PageRoute';

function ClubRouteInner(): ReactNode {
  const intl = useIntl();
  const router = useAppRouter();
  const sectionsConfig = useClubsSectionsConfig();
  const { club, clubs } = useCurrentClub();
  const shiftStatus = useCurrentShiftStatus();

  const t = (id: MessageKey) => intl.formatMessage({ id });

  return (
    <CashboxProvider>
      <CrmLayout
        activeTab="clubs"
        sections={sectionsConfig}
        hasClubs={clubs.length > 0}
        shiftStatus={shiftStatus}
        switcher={
          <EntitySwitcher
            items={clubs}
            selectedItemId={club.id}
            onSelect={(id) => router.navigate.club(id)}
            placeholder={t('sidebar.selectClub')}
          />
        }
      >
        <PageRoute sectionsConfig={sectionsConfig} entityId={club.id} />
      </CrmLayout>

      <EntityOverlay />
    </CashboxProvider>
  );
}

export function ClubRoute(): ReactNode {
  return (
    <PermissionsProvider>
      <ClubRouteInner />
    </PermissionsProvider>
  );
}
