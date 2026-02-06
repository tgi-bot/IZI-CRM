import React from 'react';
import type { FC } from 'react';
import { useMutation } from '@apollo/client/react';
import { useIntl } from 'react-intl';
import { Plus } from 'lucide-react';
import { Button, DeleteModal } from '@/src/components';
import { PageContent } from '@/src/pages/crm/components/PageContent';
import { useCurrentOrganization } from '@/src/pages/crm/hooks';
import { useProviderList } from './hooks/useProviderList';
import { useProviderModal } from './hooks/useProviderModal';
import { ProviderListView } from './views/ProviderListView';
import { ProviderModalView } from './views/ProviderModalView';
import type { MessageKey } from '@/src/generated/messages';
import {
  DeleteOrganizationCashboxProviderDocument,
  DeleteOrganizationPaymentProviderDocument,
} from '@graphql/generated/graphql';
import type { Provider } from './types';

export const Providers: FC = () => {
  const intl = useIntl();
  const { organizationId } = useCurrentOrganization();

  const useList = useProviderList({ organizationId });
  const useModal = useProviderModal();
  const [deletePaymentProvider] = useMutation(DeleteOrganizationPaymentProviderDocument, {
    refetchQueries: ['GetOrganizationPaymentProviders'],
    awaitRefetchQueries: true,
  });
  const [deleteCashboxProvider] = useMutation(DeleteOrganizationCashboxProviderDocument, {
    refetchQueries: ['GetOrganizationCashboxProviders'],
    awaitRefetchQueries: true,
  });

  const t = (id: MessageKey) => intl.formatMessage({ id });

  return (
    <DeleteModal<Provider>
      onSubmit={async (provider) => {
        if (provider.type === 'payment') {
          await deletePaymentProvider({ variables: { id: provider.data.id } });

          return;
        }

        await deleteCashboxProvider({ variables: { id: provider.data.id } });
      }}
      title={(provider) => {
        if (!provider) return '';

        return provider.type === 'payment'
          ? t('providers.payment.delete.title')
          : t('providers.cashbox.delete.title');
      }}
      description={(provider) => {
        if (!provider) return '';
        if (provider.type === 'payment') {
          return intl.formatMessage(
            { id: 'providers.payment.delete.description' },
            { name: provider.data.name }
          );
        }

        return intl.formatMessage(
          { id: 'providers.cashbox.delete.description' },
          {
            adapter: provider.data.adapter,
            country: provider.data.countryCode,
          }
        );
      }}
    >
      {({ open }) => (
        <>
          <PageContent
            actions={
              <Button
                size="sm"
                variant="brand"
                onClick={() => {
                  useModal.handlers.open(null);
                }}
              >
                <Plus className="h-4 w-4 mr-2" />
                {t('actions.add')}
              </Button>
            }
            scrollable={false}
          >
            <div className="h-full flex flex-col min-h-0">
              <ProviderListView
                providers={useList.providers}
                totalCount={useList.totalCount}
                loading={useList.loading}
                page={useList.page}
                pageSize={useList.pageSize}
                onPageChange={useList.onPageChange}
                onPageSizeChange={useList.onPageSizeChange}
                onRowClick={useModal.handlers.open}
                onRowEdit={useModal.handlers.open}
                onRowDelete={open}
              />
            </div>
          </PageContent>

          <ProviderModalView
            isOpen={useModal.isOpen}
            provider={useModal.provider}
            providerType={useModal.providerType}
            mode={useModal.mode}
            loading={useModal.loading}
            handlers={{
              onClose: useModal.handlers.close,
              setProviderType: useModal.handlers.setProviderType,
            }}
            paymentModal={useModal.paymentModal}
            cashboxModal={useModal.cashboxModal}
          />
        </>
      )}
    </DeleteModal>
  );
};
