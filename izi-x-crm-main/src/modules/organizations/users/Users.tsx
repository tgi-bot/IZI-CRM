import React from 'react';
import type { FC } from 'react';
import { useMutation } from '@apollo/client/react';
import { useIntl } from 'react-intl';
import { Plus } from 'lucide-react';
import { Button, DeleteModal } from '@/src/components';
import { PageContent } from '@/src/pages/crm/components/PageContent';
import { useUserList } from './hooks/useUserList';
import { useUserModal } from './hooks/useUserModal';
import { useUserResendInvite } from './hooks/useUserResendInvite';
import { UsersTableView } from './views/UsersTableView';
import { UserModalView } from './views/UserModalView';
import type { MessageKey } from '@/src/generated/messages';
import {
  RemoveOrganizationUserDocument,
  type UserFieldsFragment,
} from '@graphql/generated/graphql';

export const Users: FC = () => {
  const intl = useIntl();

  const useList = useUserList();
  const useModal = useUserModal();
  const useResend = useUserResendInvite();
  const [removeUser] = useMutation(RemoveOrganizationUserDocument, {
    refetchQueries: ['GetOrganizationUsers'],
    awaitRefetchQueries: true,
  });

  const t = (id: MessageKey) => intl.formatMessage({ id });

  return (
    <DeleteModal<UserFieldsFragment>
      onSubmit={(user) =>
        removeUser({
          variables: {
            input: {
              organizationId: user.organizationId,
              userId: user.userId,
            },
          },
        })
      }
      title={t('confirm.deleteUser.title')}
      description={(user) =>
        intl.formatMessage(
          { id: 'confirm.deleteUser.description' },
          { name: user ? user.user.name || user.user.email : '' }
        )
      }
    >
      {({ open }) => (
        <>
          <PageContent
            actions={
              <Button size="sm" variant="brand" onClick={() => useModal.handlers.open(null)}>
                <Plus className="h-4 w-4 mr-2" />
                {t('actions.addUser')}
              </Button>
            }
            scrollable={false}
          >
            <div className="h-full flex flex-col min-h-0">
              <UsersTableView
                users={useList.users}
                totalCount={useList.totalCount}
                loading={useList.loading}
                page={useList.page}
                pageSize={useList.pageSize}
                onPageChange={useList.onPageChange}
                onPageSizeChange={useList.onPageSizeChange}
                onRowClick={useModal.handlers.open}
                onEdit={useModal.handlers.open}
                onDelete={open}
                onResendInvitation={useResend.resendInvite}
                resendingUserId={useResend.resendingUserId}
              />
            </div>
          </PageContent>

          <UserModalView
            isOpen={useModal.meta.open}
            isSaving={useModal.meta.loading}
            loadingData={useModal.meta.loadingData}
            values={useModal.values}
            errors={useModal.errors}
            validate={useModal.validate}
            handlers={{
              onClose: useModal.handlers.close,
              setField: useModal.handlers.setField,
              onSave: useModal.handlers.save,
            }}
            roles={useModal.meta.roles}
            clubs={useModal.meta.clubs}
            editingUser={useModal.meta.editingUser}
          />
        </>
      )}
    </DeleteModal>
  );
};
