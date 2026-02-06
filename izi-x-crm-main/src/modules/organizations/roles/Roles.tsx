import type { FC } from 'react';
import { useMutation } from '@apollo/client/react';
import { useIntl } from 'react-intl';
import { Plus } from 'lucide-react';
import { Button, DeleteModal } from '@/src/components';
import { PageContent } from '@/src/pages/crm/components/PageContent';
import { useCurrentOrganization } from '@/src/pages/crm/hooks';
import { useRoleList } from './hooks/useRoleList';
import { useRoleModal } from './hooks/useRoleModal';
import { RoleListView } from './views/RoleListView';
import { RoleModalView } from './views/RoleModalView';
import type { MessageKey } from '@/src/generated/messages';
import { DeleteRoleDocument, type RoleFieldsFragment } from '@graphql/generated/graphql';

export const Roles: FC = () => {
  const intl = useIntl();
  const { organizationId } = useCurrentOrganization();

  const useList = useRoleList({ organizationId });
  const useModal = useRoleModal();
  const [deleteRole] = useMutation(DeleteRoleDocument, {
    refetchQueries: ['GetRoles'],
    awaitRefetchQueries: true,
  });

  const t = (id: MessageKey) => intl.formatMessage({ id });

  return (
    <DeleteModal<RoleFieldsFragment>
      onSubmit={(role) => deleteRole({ variables: { id: role.id } })}
      title={t('confirm.deleteRole.title')}
      description={(role) =>
        intl.formatMessage({ id: 'confirm.deleteRole.description' }, { name: role?.name ?? '' })
      }
    >
      {({ open }) => (
        <>
          <PageContent
            actions={
              <Button size="sm" variant="brand" onClick={() => useModal.handlers.open(null)}>
                <Plus className="h-4 w-4 mr-2" />
                {t('actions.addRole')}
              </Button>
            }
            scrollable={false}
          >
            <div className="h-full flex flex-col min-h-0">
              <RoleListView
                roles={useList.roles}
                totalCount={useList.totalCount}
                loading={useList.loading}
                page={useList.page}
                pageSize={useList.pageSize}
                onPageChange={useList.onPageChange}
                onPageSizeChange={useList.onPageSizeChange}
                onRowClick={useModal.handlers.open}
                onRowView={useModal.handlers.open}
                onRowEdit={useModal.handlers.open}
                onRowDelete={open}
              />
            </div>
          </PageContent>

          <RoleModalView
            isOpen={useModal.meta.open}
            readOnly={useModal.meta.readOnly}
            mode={useModal.meta.mode}
            isSaving={useModal.meta.loading}
            values={useModal.values}
            errors={useModal.errors}
            options={useModal.options}
            validate={useModal.validate}
            handlers={{
              onClose: useModal.handlers.close,
              setField: useModal.handlers.setField,
              onSave: useModal.handlers.save,
            }}
          />
        </>
      )}
    </DeleteModal>
  );
};
