import React, { useMemo } from 'react';
import type { FC } from 'react';
import { useMutation } from '@apollo/client/react';
import { useIntl } from 'react-intl';
import { Plus } from 'lucide-react';
import { Button, DeleteModal, AppLoading, FiltersBar } from '@/src/components';
import { PageContent } from '@/src/pages/crm/components/PageContent';
import { useCurrentClub } from '@/src/pages/crm/hooks';
import { useTariffGroupList } from './hooks/useTariffGroupList';
import { useTariffGroupModal } from './hooks/useTariffGroupModal';
import { useTariffGroupReorder } from './hooks/useTariffGroupReorder';
import { TariffGroupListView } from './views/TariffGroupListView';
import { TariffGroupModalView } from './views/TariffGroupModalView';
import type { MessageKey } from '@/src/generated/messages';
import { sortBySortOrder } from '@/src/hooks';
import {
  DeleteTariffGroupDocument,
  type TariffGroupFieldsFragment,
} from '@graphql/generated/graphql';

export const TariffGroups: FC = () => {
  const intl = useIntl();
  const { clubId } = useCurrentClub();

  const useList = useTariffGroupList({ clubId });
  const useModal = useTariffGroupModal({
    currentPage: useList.pagination.page,
    pageSize: useList.pagination.limit,
    search: useList.filters.search.value,
    filters: {
      clubId,
      isDeleted: false,
    },
  });
  const [deleteGroup] = useMutation(DeleteTariffGroupDocument, {
    refetchQueries: ['GetTariffGroups'],
    awaitRefetchQueries: true,
  });
  const { reorder, loading: reorderLoading } = useTariffGroupReorder();

  const t = (id: MessageKey) => intl.formatMessage({ id });

  const groupsSorted = useMemo(() => sortBySortOrder(useList.groups), [useList.groups]);

  const handleReorder = (fromIndex: number, toIndex: number) => {
    reorder(groupsSorted, fromIndex, toIndex);
  };

  const handleSave = async () => {
    await useModal.handlers.save(clubId);
  };

  const filterBarContent = (
    <FiltersBar
      search={{
        value: useList.filters.search.value,
        onChange: useList.filters.search.onChange,
        placeholder: t('tariffGroups.filters.searchPlaceholder'),
      }}
      filters={[]}
      onReset={useList.filters.onReset}
    />
  );

  const hasActiveFilters = useList.filters.search.value.trim().length >= 2;

  return (
    <DeleteModal<TariffGroupFieldsFragment>
      onSubmit={(group) => deleteGroup({ variables: { id: group.id } })}
      title={t('tariffGroups.confirm.deleteCategory.title')}
      description={(group) =>
        intl.formatMessage(
          { id: 'tariffGroups.confirm.deleteCategory.description' },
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
                {t('tariffGroups.actions.addCategory')}
              </Button>
            }
            filters={filterBarContent}
          >
            <div className="h-full flex flex-col min-h-0">
              {useList.loading ? (
                <AppLoading fullscreen={false} />
              ) : (
                <TariffGroupListView
                  groups={groupsSorted}
                  onEdit={useModal.handlers.open}
                  onDelete={open}
                  onReorder={handleReorder}
                  isReordering={reorderLoading}
                  pagination={useList.pagination}
                  onPageChange={useList.onPageChange}
                  onPageSizeChange={useList.onPageSizeChange}
                  hasActiveFilters={hasActiveFilters}
                />
              )}
            </div>
          </PageContent>

          <TariffGroupModalView
            isOpen={useModal.meta.open}
            mode={useModal.meta.mode}
            isSaving={useModal.meta.loading}
            values={useModal.values}
            errors={useModal.errors}
            validate={useModal.validate}
            handlers={{
              onClose: useModal.handlers.close,
              setField: useModal.handlers.setField,
              onSave: handleSave,
            }}
          />
        </>
      )}
    </DeleteModal>
  );
};
