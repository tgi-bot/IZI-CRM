import React, { useCallback } from 'react';
import type { FC } from 'react';
import { PageContent } from '@/src/pages/crm/components/PageContent';
import { useCurrentOrganization } from '@/src/pages/crm/hooks';
import { useClubPaymentMethodConfigList } from './hooks/useClubPaymentMethodConfigList';
import { useClubPaymentMethodConfigModal } from './hooks/useClubPaymentMethodConfigModal';
import { ClubPaymentMethodConfigListView } from './views/ClubPaymentMethodConfigListView';
import { ClubPaymentMethodConfigModalView } from './views/ClubPaymentMethodConfigModalView';
import { useProviderList } from '../providers/hooks/useProviderList';
import { ClubConfigsLoader } from './components/ClubConfigsLoader';
import { filterCashboxProviders } from './utils/filterCashboxProviders';
import { PaymentMethod } from '@graphql/generated/graphql';

export const PaymentsConfigs: FC = () => {
  const { organizationId } = useCurrentOrganization();
  const useList = useClubPaymentMethodConfigList({ organizationId });
  const useModal = useClubPaymentMethodConfigModal();
  const providersList = useProviderList({ organizationId });
  const handleClubClick = useCallback(
    (
      clubId: string,
      configsByClub: Record<
        string,
        Record<
          PaymentMethod,
          import('@graphql/generated/graphql').ClubPaymentMethodConfigFieldsFragment | null
        >
      >,
      cashboxConfigsByClub: Record<string, { id: string; name: string } | null>
    ) => {
      const club = useList.clubs.find((c) => c.id === clubId);

      if (!club) return;
      const paymentConfigs = configsByClub[clubId];
      const cashboxConfig = cashboxConfigsByClub[clubId];

      useModal.handlers.open(clubId, {
        paymentConfigs: paymentConfigs
          ? [
              {
                method: PaymentMethod.Card,
                providerId:
                  paymentConfigs[PaymentMethod.Card]?.organizationPaymentProviderId ?? null,
              },
              {
                method: PaymentMethod.ApplePay,
                providerId:
                  paymentConfigs[PaymentMethod.ApplePay]?.organizationPaymentProviderId ?? null,
              },
            ]
          : undefined,
        cashboxProviderId: cashboxConfig?.id ?? null,
      });
    },
    [useList.clubs, useModal.handlers]
  );

  return (
    <>
      <PageContent scrollable={false}>
        <div className="h-full flex flex-col min-h-0">
          <ClubConfigsLoader clubs={useList.clubs} loading={useList.loading}>
            {({ configsByClub, cashboxConfigsByClub, loading }) => {
              if (loading) {
                return (
                  <ClubPaymentMethodConfigListView
                    clubs={[]}
                    totalCount={0}
                    page={useList.page}
                    pageSize={useList.pageSize}
                    onPageChange={useList.onPageChange}
                    onPageSizeChange={useList.onPageSizeChange}
                    configsByClub={{}}
                    cashboxConfigsByClub={{}}
                    loading={true}
                    onClubClick={() => {}}
                  />
                );
              }

              return (
                <ClubPaymentMethodConfigListView
                  clubs={useList.clubs}
                  totalCount={useList.totalCount}
                  page={useList.page}
                  pageSize={useList.pageSize}
                  onPageChange={useList.onPageChange}
                  onPageSizeChange={useList.onPageSizeChange}
                  configsByClub={configsByClub}
                  cashboxConfigsByClub={cashboxConfigsByClub}
                  loading={false}
                  onClubClick={(clubId) =>
                    handleClubClick(clubId, configsByClub, cashboxConfigsByClub)
                  }
                />
              );
            }}
          </ClubConfigsLoader>
        </div>
      </PageContent>
      {useModal.meta.clubId &&
        (() => {
          const club = useList.clubs.find((c) => c.id === useModal.meta.clubId);

          if (!club) return null;
          const filteredCashboxProviders = filterCashboxProviders(
            providersList.providersAll,
            club.countryCode
          );

          return (
            <ClubPaymentMethodConfigModalView
              isOpen={useModal.meta.open}
              isSaving={useModal.meta.loading}
              clubName={club.name}
              values={useModal.values}
              errors={useModal.errors}
              handlers={{
                onClose: useModal.handlers.close,
                setField: useModal.handlers.setField,
                onSave: useModal.handlers.save,
              }}
              paymentProviders={useModal.meta.paymentProviders}
              cashboxProviders={filteredCashboxProviders}
            />
          );
        })()}
    </>
  );
};
