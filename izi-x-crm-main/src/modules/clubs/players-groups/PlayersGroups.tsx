import React, { useMemo } from 'react';
import type { FC } from 'react';
import { useMutation } from '@apollo/client/react';
import { useIntl } from 'react-intl';
import { Navigate } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { Button, DeleteModal } from '@/src/components';
import { PageContent } from '@/src/pages/crm/components/PageContent';
import { useCurrentOrganization } from '@/src/pages/crm/hooks';
import type { PlayerGroupFieldsFragment } from '@graphql/generated/graphql';
import { usePlayerGroupList } from './hooks/usePlayerGroupList';
import { usePlayerGroupModal } from './hooks/usePlayerGroupModal';
import { PlayerGroupListView } from './views/PlayerGroupListView';
import { PlayerGroupModalView } from './views/PlayerGroupModalView';
import { PlayerGroupFiltersBarView } from './views/PlayerGroupFiltersBarView';
import type { MessageKey } from '@/src/generated/messages';
import { DeletePlayerGroupDocument } from '@graphql/generated/graphql';

export const PlayersGroups: FC = () => {
  const intl = useIntl();
  const { organizationId } = useCurrentOrganization();

  if (!organizationId) {
    return <Navigate to="../" replace />;
  }

  const useList = usePlayerGroupList({
    organizationId,
  });
  const useModal = usePlayerGroupModal();
  const [deleteGroup] = useMutation(DeletePlayerGroupDocument, {
    refetchQueries: ['GetPlayerGroups'],
    awaitRefetchQueries: true,
  });

  const t = (id: MessageKey) => intl.formatMessage({ id });

  const hasActiveFilters = useMemo(() => {
    return useList.filters.search.value.trim().length > 0;
  }, [useList.filters.search.value]);

  const filterBarContent = (
    <PlayerGroupFiltersBarView search={useList.filters.search} onReset={useList.filters.onReset} />
  );

  const handleRowClick = (group: PlayerGroupFieldsFragment) => {
    useModal.handlers.open(group);
  };

  return (
    <DeleteModal<PlayerGroupFieldsFragment>
      onSubmit={(group) => deleteGroup({ variables: { id: group.id } })}
      title={t('playersGroups.confirm.deleteGroup.title')}
      description={(group) =>
        intl.formatMessage(
          { id: 'playersGroups.confirm.deleteGroup.description' },
          { name: group?.name ?? '' }
        )
      }
    >
      {({ open }) => (
        <>
          <PageContent
            actions={
              <Button size="sm" variant="brand" onClick={() => useModal.handlers.open(null)}>
                <Plus className="h-4 w-4 mr-2" />
                {t('playersGroups.actions.addGroup')}
              </Button>
            }
            filters={filterBarContent}
            scrollable={false}
          >
            <div className="h-full flex flex-col min-h-0">
              <PlayerGroupListView
                groups={useList.groups}
                totalCount={useList.totalCount}
                loading={useList.loading}
                page={useList.page}
                pageSize={useList.pageSize}
                onPageChange={useList.onPageChange}
                onPageSizeChange={useList.onPageSizeChange}
                onRowClick={handleRowClick}
                onRowEdit={useModal.handlers.open}
                onRowDelete={open}
                hasActiveFilters={hasActiveFilters}
              />
            </div>
          </PageContent>

          <PlayerGroupModalView
            isOpen={useModal.meta.open}
            readOnly={useModal.meta.readOnly}
            isSaving={useModal.meta.loading}
            values={useModal.values}
            errors={useModal.errors}
            validate={useModal.validate}
            mode={useModal.meta.mode}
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
