import React from 'react';
import type { FC } from 'react';
import { useIntl } from 'react-intl';
import { Plus, Archive } from 'lucide-react';
import { Button, AppLoading } from '@/src/components';
import { PageContent } from '@/src/pages/crm/components/PageContent';
import { useCurrentClub } from '@/src/pages/crm/hooks';
import { useTariffList } from './hooks/useTariffList';
import { useTariffModal } from './hooks/useTariffModal';
import { useTariffGroupList } from '../tariffs-groups/hooks/useTariffGroupList';
import { useTariffArchive } from './hooks/useTariffArchive';
import { useTariffReorder } from './hooks/useTariffReorder';
import { TariffModalView } from './views/TariffModalView';
import { TariffsListView } from './views/TariffsListView';
import { TariffFilters } from './components/TariffFilters';
import { useScheduleList } from '../schedules/hooks/useScheduleList';
import { useZoneList } from '../zones/hooks/useZoneList';
import type { MessageKey } from '@/src/generated/messages';
import { sortBySortOrder } from '@/src/hooks';

export const Tariffs: FC = () => {
  const intl = useIntl();
  const { clubId, club } = useCurrentClub();

  const useList = useTariffList({ clubId });
  const { groups: tariffGroups } = useTariffGroupList({ clubId, isDeleted: false });
  const { schedules } = useScheduleList({ clubId, isDeleted: false });
  // Load zones for creation mode
  const { zones: allZones } = useZoneList({ clubId });
  const useModal = useTariffModal({
    currentPage: useList.pagination.page,
    pageSize: useList.pagination.limit,
    filters: {
      clubId,
      isDeleted: useList.filters.inventoryView.value === 'archive',
      search: useList.filters.search.value.trim() || undefined,
      tariffGroupIds:
        useList.filters.tariffGroupIds.value.length > 0
          ? useList.filters.tariffGroupIds.value
          : undefined,
      channel:
        useList.filters.channels.value.length > 0 ? useList.filters.channels.value : undefined,
    },
    allZones,
  });
  const useArchive = useTariffArchive();
  const { reorder, loading: reorderLoading } = useTariffReorder();

  const t = (id: MessageKey) => intl.formatMessage({ id });

  const handleReorder = (tariffGroupId: string | null, fromIndex: number, toIndex: number) => {
    if (fromIndex === toIndex) return;

    const groupTariffs = sortBySortOrder(
      useList.tariffs.filter((t) => {
        if (tariffGroupId === null) {
          const hasNoGroupId = !t.tariffGroupId;
          const groupExists = tariffGroups.some((g) => g.id === t.tariffGroupId);

          return hasNoGroupId || !groupExists;
        }

        return t.tariffGroupId === tariffGroupId;
      })
    );

    reorder(groupTariffs, fromIndex, toIndex);
  };

  const filterBarContent = <TariffFilters clubId={clubId} filters={useList.filters} />;

  const actions = (
    <>
      <Button
        variant="amber"
        size="icon"
        active={useList.filters.inventoryView.value === 'archive'}
        onClick={() =>
          useList.filters.inventoryView.onChange(
            useList.filters.inventoryView.value === 'active' ? 'archive' : 'active'
          )
        }
        title={
          useList.filters.inventoryView.value === 'archive'
            ? intl.formatMessage({ id: 'pageHeader.showActive' })
            : intl.formatMessage({ id: 'pageHeader.showArchive' })
        }
      >
        <Archive size={18} />
      </Button>

      <Button size="sm" variant="brand" onClick={() => useModal.handlers.open(null)}>
        <Plus className="h-4 w-4 mr-2" />
        {t('tariffs.actions.addTariff')}
      </Button>
    </>
  );

  const hasActiveFilters =
    useList.filters.search.value.trim().length >= 2 ||
    useList.filters.tariffGroupIds.value.length > 0 ||
    useList.filters.channels.value.length > 0;

  return (
    <>
      <PageContent actions={actions} filters={filterBarContent} scrollable={true}>
        <div className="h-full flex flex-col min-h-0">
          {useList.loading ? (
            <AppLoading fullscreen={false} />
          ) : (
            <TariffsListView
              tariffs={useList.tariffs}
              tariffGroups={tariffGroups}
              inventoryView={useList.filters.inventoryView.value}
              onEdit={useModal.handlers.open}
              onToggleArchive={useArchive.toggleArchive}
              archivingTariffId={useArchive.archivingTariffId}
              onReorder={
                useList.filters.inventoryView.value === 'active' ? handleReorder : undefined
              }
              isReordering={reorderLoading}
              hasActiveFilters={hasActiveFilters}
              currency={club.currency}
              setInventoryView={useList.filters.inventoryView.onChange}
              pagination={useList.pagination}
              onPageChange={useList.onPageChange}
              onPageSizeChange={useList.onPageSizeChange}
            />
          )}
        </div>
      </PageContent>

      <TariffModalView
        isOpen={useModal.meta.open}
        readOnly={useModal.meta.readOnly}
        isSaving={useModal.meta.loading}
        values={useModal.values}
        errors={useModal.errors}
        validate={useModal.validate}
        mode={useModal.meta.mode}
        schedules={schedules}
        zones={useModal.zones}
        editingTariff={useModal.meta.editingTariff}
        handlers={{
          onClose: useModal.handlers.close,
          setField: useModal.handlers.setField,
          onSave: useModal.handlers.save,
        }}
      />
    </>
  );
};
