import { useEffect, useRef } from 'react';
import { useQuery } from '@apollo/client/react';
import {
  GetClubCashboxProviderConfigDocument,
  type GetClubCashboxProviderConfigQuery,
} from '@graphql/generated/graphql';
import { useFragment as getFragmentData } from '@graphql/generated/fragment-masking';
import { ClubCashboxProviderConfigFieldsFragmentDoc } from '@graphql/generated/graphql';

interface ClubCashboxConfigItemProps {
  clubId: string;
  onConfigLoaded: (config: { id: string; name: string } | null) => void;
  onLoadingChange: (loading: boolean) => void;
}

export function ClubCashboxConfigItem({
  clubId,
  onConfigLoaded,
  onLoadingChange,
}: ClubCashboxConfigItemProps) {
  const { data, loading } = useQuery(GetClubCashboxProviderConfigDocument, {
    variables: {
      clubId,
    },
  });

  const onLoadingChangeRef = useRef(onLoadingChange);
  const onConfigLoadedRef = useRef(onConfigLoaded);
  const prevLoadingRef = useRef<boolean | undefined>(undefined);
  const prevDataRef = useRef<GetClubCashboxProviderConfigQuery | null | undefined>(undefined);

  useEffect(() => {
    onLoadingChangeRef.current = onLoadingChange;
    onConfigLoadedRef.current = onConfigLoaded;
  }, [onLoadingChange, onConfigLoaded]);

  useEffect(() => {
    if (prevLoadingRef.current !== loading) {
      prevLoadingRef.current = loading;
      onLoadingChangeRef.current(loading);
    }
  }, [loading]);

  useEffect(() => {
    if (!loading && prevDataRef.current !== data) {
      prevDataRef.current = data;
      if (data?.clubCashboxProviderConfig) {
        const config = getFragmentData(
          ClubCashboxProviderConfigFieldsFragmentDoc,
          data.clubCashboxProviderConfig
        );

        onConfigLoadedRef.current({
          id: config.organizationCashboxProvider.id,
          name: `${config.organizationCashboxProvider.adapter} - ${config.organizationCashboxProvider.countryCode}`,
        });
      } else {
        onConfigLoadedRef.current(null);
      }
    }
  }, [data, loading]);

  return null;
}
