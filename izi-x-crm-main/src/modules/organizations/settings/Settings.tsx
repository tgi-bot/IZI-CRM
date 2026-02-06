import React from 'react';
import type { FC } from 'react';
import { useMutation, useQuery } from '@apollo/client/react';
import { useIntl } from 'react-intl';
import { DeleteModal } from '@/src/components';
import { PageContent } from '@/src/pages/crm/components/PageContent';
import { useCurrentOrganization } from '@/src/pages/crm/hooks';
import { useAppRouter } from '@/src/core';
import { useSettingsForm } from './hooks/useSettingsForm';
import { SettingsView } from './views/SettingsView';
import type { MessageKey } from '@/src/generated/messages';
import {
  DeleteOrganizationDocument,
  GetOrganizationsDocument,
  type GetOrganizationsQuery,
} from '@graphql/generated/graphql';

type Organization = GetOrganizationsQuery['organizations']['items'][0];

/**
 * Settings module
 * Manages organization settings
 * Uses PageContent for page layout
 */
export const Settings: FC = () => {
  const intl = useIntl();
  const { organization } = useCurrentOrganization();
  const router = useAppRouter();
  const { refetch: refetchOrganizations } = useQuery(GetOrganizationsDocument);

  const useForm = useSettingsForm(organization);
  const [deleteOrganization] = useMutation(DeleteOrganizationDocument, {
    refetchQueries: ['GetOrganizations'],
    awaitRefetchQueries: true,
  });

  const t = (id: MessageKey) => intl.formatMessage({ id });

  const isLoadingOrganization = !organization;

  return (
    <DeleteModal<Organization>
      onSubmit={async (org) => {
        await deleteOrganization({ variables: { id: org.id } });

        const { data: refetchData } = await refetchOrganizations();
        const updated = refetchData?.organizations?.items || [];

        if (updated.length > 0) {
          router.navigate.organizationClubs(updated[0].id);
        } else {
          router.navigate.auth.main();
        }
      }}
      title={t('deleteModal.title')}
      description={(org) =>
        intl.formatMessage({ id: 'deleteModal.description' }, { name: org?.name ?? '' })
      }
    >
      {({ open, close, isOpen, deletingItem, loading }) => (
        <PageContent>
          <SettingsView
            values={useForm.values}
            handlers={useForm.handlers}
            meta={{
              ...useForm.meta,
              isLoadingOrganization,
            }}
            organization={organization}
            deleteHook={{
              isOpen,
              onOpen: open,
              onClose: close,
              onSubmit: () => undefined,
              loading,
              deletingOrganization: deletingItem,
            }}
          />
        </PageContent>
      )}
    </DeleteModal>
  );
};
