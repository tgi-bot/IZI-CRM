import React, { useMemo } from 'react';
import type { FC } from 'react';
import { useMutation } from '@apollo/client/react';
import { useIntl } from 'react-intl';
import { Plus } from 'lucide-react';
import { Button, DeleteModal, AppLoading, FiltersBar } from '@/src/components';
import { PageContent } from '@/src/pages/crm/components/PageContent';
import { useCurrentClub } from '@/src/pages/crm/hooks';
import { useZoneList } from './hooks/useZoneList';
import { useZoneModal } from './hooks/useZoneModal';
import { useZoneReorder } from './hooks/useZoneReorder';
import { ZoneListView } from './views/ZoneListView';
import { ZoneModalView } from './views/ZoneModalView';
import type { MessageKey } from '@/src/generated/messages';
import { DeleteZoneDocument, type ZoneFieldsFragment } from '@graphql/generated/graphql';
import { sortBySortOrder } from '@/src/hooks';

export const Zones: FC = () => {
  const intl = useIntl();
  const { clubId } = useCurrentClub();

  const useList = useZoneList({ clubId });
  const useModal = useZoneModal({
    currentPage: useList.pagination.page,
    pageSize: useList.pagination.limit,
    search: useList.filters.search.value,
  });
  const [deleteZone] = useMutation(DeleteZoneDocument, {
    refetchQueries: ['GetZones'],
    awaitRefetchQueries: true,
  });
  const { reorder, loading: reorderLoading } = useZoneReorder();

  const t = (id: MessageKey) => intl.formatMessage({ id });

  const zonesSorted = useMemo(() => sortBySortOrder(useList.zones), [useList.zones]);

  const handleReorder = (fromIndex: number, toIndex: number) => {
    reorder(zonesSorted, fromIndex, toIndex);
  };

  const handleSave = async () => {
    await useModal.handlers.save(clubId);
  };

  const filterBarContent = (
    <FiltersBar
      search={{
        value: useList.filters.search.value,
        onChange: useList.filters.search.onChange,
        placeholder: t('zones.filters.searchPlaceholder'),
      }}
      filters={[]}
      onReset={useList.filters.onReset}
    />
  );

  const hasActiveFilters = useList.filters.search.value.trim().length >= 2;

  return (
    <DeleteModal<ZoneFieldsFragment>
      onSubmit={async (zone) => {
        if (!clubId) {
          throw new Error('clubId is required for zone deletion');
        }

        await deleteZone({ variables: { clubId, id: zone.id } });
      }}
      title={t('zones.confirm.deleteZone.title')}
      description={(zone) =>
        intl.formatMessage(
          { id: 'zones.confirm.deleteZone.description' },
          { name: zone?.name ?? '' }
        )
      }
    >
      {({ open }) => (
        <>
          <PageContent
            actions={
              <Button size="sm" variant="brand" onClick={() => useModal.handlers.open(null)}>
                <Plus className="h-4 w-4 mr-2" />
                {t('zones.actions.addZone')}
              </Button>
            }
            filters={filterBarContent}
          >
            <div className="h-full flex flex-col min-h-0">
              {useList.loading ? (
                <AppLoading fullscreen={false} />
              ) : (
                <ZoneListView
                  zones={zonesSorted}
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

          <ZoneModalView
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
