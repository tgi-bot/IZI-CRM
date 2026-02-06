import React, { Suspense } from 'react';
import type { FC } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { ROUTE_PATHS } from '@/src/core';
import { SidebarProvider } from './components/sidebar';
import { NavStackProvider } from '@/src/core';
import { AppLoading } from '@/src/components';
import { OrgRoute } from './routes/org/OrgRoute';
import { ClubRoute } from './routes/club/ClubRoute';
import { PendingInviteGate } from './routes/PendingInviteGate';
import { AuthGate } from './routes/AuthGate';
import { OrgGate } from './routes/org/OrgGate';
import { ClubGate } from './routes/club/ClubGate';
import { OrgsRedirect } from './routes/org/OrgsRedirect';
import { ClubsRedirect } from './routes/club/ClubsRedirect';

export const CrmRoutes: FC = () => {
  const orgElement = (
    <OrgGate>
      <PendingInviteGate>
        <OrgRoute />
      </PendingInviteGate>
    </OrgGate>
  );
  const clubElement = (
    <ClubGate>
      <PendingInviteGate>
        <ClubRoute />
      </PendingInviteGate>
    </ClubGate>
  );

  return (
    <NavStackProvider>
      <SidebarProvider>
        <Suspense fallback={<AppLoading />}>
          <AuthGate>
            <Routes>
              <Route path="orgs" element={<OrgsRedirect />} />
              <Route path="orgs/:organizationId/:pageId?/*" element={orgElement} />

              <Route path="clubs" element={<ClubsRedirect />} />
              <Route path="clubs/:clubId/:pageId?/*" element={clubElement} />

              <Route path="*" element={<Navigate to={ROUTE_PATHS.crm.orgs} replace />} />
            </Routes>
          </AuthGate>
        </Suspense>
      </SidebarProvider>
    </NavStackProvider>
  );
};
