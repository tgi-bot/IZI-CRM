import React, { useCallback, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import {
  PaymentMethod,
  type ClubBasicFieldsFragment,
  type ClubPaymentMethodConfigFieldsFragment,
  type GetClubPaymentMethodConfigsQuery,
} from '@graphql/generated/graphql';
import { useFragment as getFragmentData } from '@graphql/generated/fragment-masking';
import { ClubPaymentMethodConfigFieldsFragmentDoc } from '@graphql/generated/graphql';
import { useCurrentOrganization } from '@/src/pages/crm/hooks';
import { usePaymentMethodConfigsBatch } from '../hooks/usePaymentMethodConfigsBatch';
import { ClubCashboxConfigsLoader } from './ClubCashboxConfigsLoader';

type PaymentMethodConfigItem = NonNullable<
  NonNullable<GetClubPaymentMethodConfigsQuery['clubPaymentMethodConfigs']>['items']
>[number];

interface ClubConfigsLoaderProps {
  clubs: ClubBasicFieldsFragment[];
  loading: boolean;
  children: (props: {
    configsByClub: Record<
      string,
      Record<PaymentMethod, ClubPaymentMethodConfigFieldsFragment | null>
    >;
    cashboxConfigsByClub: Record<string, { id: string; name: string } | null>;
    loading: boolean;
  }) => ReactNode;
}

export function ClubConfigsLoader({
  clubs,
  loading: initialLoading,
  children,
}: ClubConfigsLoaderProps) {
  const { organizationId } = useCurrentOrganization();

  const { items: paymentConfigItems, loading: paymentConfigsLoading } =
    usePaymentMethodConfigsBatch(organizationId ?? '');

  const configsByClub = useMemo(() => {
    const result: Record<
      string,
      Record<PaymentMethod, ClubPaymentMethodConfigFieldsFragment | null>
    > = {};

    paymentConfigItems.forEach((item) => {
      const config = getFragmentData(
        ClubPaymentMethodConfigFieldsFragmentDoc,
        item as PaymentMethodConfigItem
      );

      if (!result[config.clubId]) {
        result[config.clubId] = {
          [PaymentMethod.Card]: null,
          [PaymentMethod.ApplePay]: null,
        };
      }

      result[config.clubId][config.method] = config;
    });

    return result;
  }, [paymentConfigItems]);

  const [cashboxConfigsByClub, setCashboxConfigsByClub] = useState<
    Record<string, { id: string; name: string } | null>
  >({});
  const [cashboxLoading, setCashboxLoading] = useState(false);

  const handleCashboxConfigLoaded = useCallback(
    (clubId: string, config: { id: string; name: string } | null) => {
      setCashboxConfigsByClub((prev) => ({ ...prev, [clubId]: config }));
    },
    []
  );

  const isAnyLoading = initialLoading || paymentConfigsLoading || cashboxLoading;

  return (
    <>
      <ClubCashboxConfigsLoader
        clubs={clubs}
        onConfigLoaded={handleCashboxConfigLoaded}
        onLoadingChange={setCashboxLoading}
      />
      {children({
        configsByClub,
        cashboxConfigsByClub,
        loading: isAnyLoading,
      })}
    </>
  );
}
