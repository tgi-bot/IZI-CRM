import { useSuspenseQuery } from '@apollo/client/react';
import {
  GetClubCashboxAdapterDocument,
  type CashboxAdapter,
  GetClubDocument,
  type GetClubQuery,
  ClubBasicFieldsFragmentDoc,
  type ClubBasicFieldsFragment,
} from '@graphql/generated/graphql';
import { useFragment as getFragmentData } from '@graphql/generated/fragment-masking';

export interface UseClubWithConfigsResult {
  club: ClubBasicFieldsFragment;
  cashbox: {
    adapter: CashboxAdapter | null;
    countryCode: string | null;
    cashierName: string | null;
  };
}

export function useClubWithConfigs(clubId: string): UseClubWithConfigsResult {
  const { data: clubData } = useSuspenseQuery<GetClubQuery>(GetClubDocument, {
    variables: { id: clubId },
    fetchPolicy: 'cache-first',
  });

  if (!clubData?.club) {
    throw new Error(`Club not found: ${clubId}`);
  }

  const club = getFragmentData(ClubBasicFieldsFragmentDoc, clubData.club);

  const { data: cashboxData } = useSuspenseQuery(GetClubCashboxAdapterDocument, {
    variables: { clubId },
  });

  const provider = cashboxData?.clubCashboxProviderConfig?.organizationCashboxProvider ?? null;

  return {
    club,
    cashbox: {
      adapter: provider?.adapter ?? null,
      countryCode: provider?.countryCode ?? null,
      cashierName: provider?.cashier?.value ?? null,
    },
  };
}
