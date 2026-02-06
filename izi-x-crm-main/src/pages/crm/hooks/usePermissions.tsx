import React, { createContext, type ReactNode, useContext, useMemo } from 'react';
import { useSuspenseQuery } from '@apollo/client/react';
import type {
  GetUserPermissionsQuery,
  GetUserPermissionsQueryVariables,
  UserPermissionsPayload,
} from '@graphql/generated/graphql';
import { GetUserPermissionsDocument } from '@graphql/generated/graphql';
import { useCurrentOrganization } from '../routes/org/hooks/useCurrentOrganization';
import { useCurrentClubSafe } from '../routes/club/hooks/useCurrentClub';

interface PermissionsContextValue {
  permissions: UserPermissionsPayload | null;
  fullAccess: boolean;
}
const PermissionsContext = createContext<PermissionsContextValue | null>(null);

interface PermissionsProviderProps {
  children: ReactNode;
}
export function PermissionsProvider({ children }: PermissionsProviderProps): ReactNode {
  const org = useCurrentOrganization();
  const club = useCurrentClubSafe();

  const { data } = useSuspenseQuery<GetUserPermissionsQuery, GetUserPermissionsQueryVariables>(
    GetUserPermissionsDocument,
    {
      variables: {
        organizationId: org.organizationId,
        clubId: club?.clubId,
      },
      fetchPolicy: 'cache-and-network',
    }
  );

  const permissions = (() => {
    const p = data?.userPermissions ?? null;

    if (!p) return null;

    return {
      ...p,
      clubPermissions: p.clubPermissions ?? [],
      orgPermissions: p.orgPermissions ?? [],
    };
  })();

  const fullAccess = permissions?.fullAccess ?? false;
  const value = useMemo<PermissionsContextValue>(
    () => ({
      permissions,
      fullAccess,
    }),
    [permissions, fullAccess]
  );

  return <PermissionsContext.Provider value={value}>{children}</PermissionsContext.Provider>;
}

export function usePermissions(): PermissionsContextValue {
  const context = useContext(PermissionsContext);

  if (!context) {
    throw new Error('usePermissions must be used within PermissionsProvider');
  }

  return context;
}
