import type { ReactNode } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import { ROUTE_PATHS, useAppRouter } from '@/src/core';
import { OrgProvider } from './hooks/useCurrentOrganization';
import { useResolvedOrganization } from './hooks/useResolvedOrganization';

export function OrgGate({ children }: { children: ReactNode }): ReactNode {
  const router = useAppRouter();
  const { organizationId: urlParamId, pageId } = useParams<{
    organizationId?: string;
    pageId?: string;
  }>();

  const { organization, organizations } = useResolvedOrganization();

  if (!organization) {
    return (
      <Navigate to={`${ROUTE_PATHS.auth.base}/${ROUTE_PATHS.auth.relative.onboarding}`} replace />
    );
  }

  if (urlParamId !== organization.id) {
    const to = router.build.crm.org(organization.id, pageId);

    return <Navigate to={to} replace />;
  }

  return (
    <OrgProvider organization={organization} organizations={organizations}>
      {children}
    </OrgProvider>
  );
}
