import React, { createContext, useContext, useMemo } from 'react';
import type { FC, ReactNode } from 'react';
import type {
  ClubGateBootstrapQuery,
  GetClubCashboxAdapterQuery,
} from '@graphql/generated/graphql';

type Club = NonNullable<NonNullable<ClubGateBootstrapQuery['club']>>;
type CashboxConfig = NonNullable<
  NonNullable<
    GetClubCashboxAdapterQuery['clubCashboxProviderConfig']
  >['organizationCashboxProvider']
>;

interface ClubContextValue {
  club: Club;
  clubId: string;
  clubs: Array<{ id: string; name: string }>;
  cashboxConfig: CashboxConfig | null;
}

export const ClubContext = createContext<ClubContextValue | undefined>(undefined);

interface ClubProviderProps {
  club: Club;
  clubs: Array<{ id: string; name: string }>;
  cashboxConfig: CashboxConfig | null;
  children: ReactNode;
}

export const ClubProvider: FC<ClubProviderProps> = ({ club, clubs, cashboxConfig, children }) => {
  const value = useMemo<ClubContextValue>(
    () => ({
      club,
      clubId: club.id,
      clubs,
      cashboxConfig,
    }),
    [club, clubs, cashboxConfig]
  );

  return <ClubContext.Provider value={value}>{children}</ClubContext.Provider>;
};

export const useCurrentClub = (): ClubContextValue => {
  const context = useContext(ClubContext);

  if (!context) {
    throw new Error('useCurrentClub must be used within ClubProvider');
  }

  return context;
};

export const useCurrentClubSafe = (): ClubContextValue | null => {
  return useContext(ClubContext) ?? null;
};
