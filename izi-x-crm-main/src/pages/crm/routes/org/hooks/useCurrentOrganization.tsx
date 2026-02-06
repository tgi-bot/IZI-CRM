import React, { createContext, useContext, useMemo } from 'react';
import type { FC, ReactNode } from 'react';
import type { GetOrganizationsQuery } from '@graphql/generated/graphql';

type Organization = GetOrganizationsQuery['organizations']['items'][0];
type Organizations = Organization[];

interface OrgContextValue {
  organization: Organization;
  organizationId: string;
  organizations: Organizations;
}

export const OrgContext = createContext<OrgContextValue | undefined>(undefined);

interface OrgProviderProps {
  organization: Organization;
  organizations: Organizations;
  children: ReactNode;
}

export const OrgProvider: FC<OrgProviderProps> = ({ organization, organizations, children }) => {
  const value = useMemo<OrgContextValue>(
    () => ({
      organization,
      organizationId: organization.id,
      organizations,
    }),
    [organization, organizations]
  );

  return <OrgContext.Provider value={value}>{children}</OrgContext.Provider>;
};

export const useCurrentOrganization = (): OrgContextValue => {
  const context = useContext(OrgContext);

  if (!context) {
    throw new Error('useCurrentOrganization must be used within OrgProvider');
  }

  return context;
};
