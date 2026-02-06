import type { ReactNode } from 'react';
import { OrganizationMembershipStatus } from '@graphql/generated/graphql';
import { useCurrentOrganization } from '../hooks';
import { Confirm } from './orgs-confirm/Confirm';

export function PendingInviteGate({ children }: { children: ReactNode }): ReactNode {
  const { organizations } = useCurrentOrganization();

  // Force confirm: if there's any pending invite, show confirm flow.
  const pendingOrg = organizations.find(
    (org) => org.myMembershipStatus === OrganizationMembershipStatus.Pending
  );

  if (pendingOrg) {
    return <Confirm organizationId={pendingOrg.id} orgName={pendingOrg.name} />;
  }

  return <>{children}</>;
}
