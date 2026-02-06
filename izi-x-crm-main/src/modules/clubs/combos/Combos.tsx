import React, { useMemo } from 'react';
import type { FC } from 'react';
import { useIntl } from 'react-intl';
import { Plus, Archive } from 'lucide-react';
import { Button, AppLoading } from '@/src/components';
import { PageContent } from '@/src/pages/crm/components/PageContent';
import { useCurrentClub } from '@/src/pages/crm/hooks';
import { useComboList } from './hooks/useComboList';
import { useComboModal } from './hooks/useComboModal';
import { useComboArchive } from './hooks/useComboArchive';
import { useComboReorder } from './hooks/useComboReorder';
import { ComboModalView } from './views/ComboModalView';
import { ComboListView } from './views/ComboListView';
import { ComboFilters } from './components/ComboFilters';
import type { MessageKey } from '@/src/generated/messages';
import { sortBySortOrder } from '@/src/hooks';

export const Combos: FC = () => {
  const intl = useIntl();
  const { clubId } = useCurrentClub();

  const useList = useComboList({ clubId });
  const useModal = useComboModal({
    currentPage: useList.pagination.page,
    pageSize: useList.pagination.limit,
    filters: {
      clubId,
      isDeleted: useList.filters.inventoryView.value === 'archive',
      search: useList.filters.search.value.trim() || undefined,
      channel:
        useList.filters.channels.value.length > 0 ? useList.filters.channels.value : undefined,
    },
  });
  const useArchive = useComboArchive();
  const { reorder, loading: reorderLoading } = useComboReorder();

  const t = (id: MessageKey) => intl.formatMessage({ id });

  const combosSorted = useMemo(() => sortBySortOrder(useList.combos), [useList.combos]);

  const handleSave = async () => {
    await useModal.handlers.save();
  };

  const handleReorder = (fromIndex: number, toIndex: number) => {
    reorder(combosSorted, fromIndex, toIndex);
  };

  const filterBarContent = <ComboFilters filters={useList.filters} />;

  const hasActiveFilters = useMemo(
    () =>
      useList.filters.search.value.trim().length >= 2 || useList.filters.channels.value.length > 0,
    [useList.filters.search.value, useList.filters.channels.value]
  );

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
        {t('combos.actions.addCombo')}
      </Button>
    </>
  );

  return (
    <>
      <PageContent actions={actions} filters={filterBarContent} scrollable={false}>
        <div className="h-full flex flex-col min-h-0">
          {useList.loading ? (
            <AppLoading fullscreen={false} />
          ) : (
            <ComboListView
              combos={combosSorted}
              inventoryView={useList.filters.inventoryView.value}
              onEdit={useModal.handlers.open}
              onToggleArchive={useArchive.toggleArchive}
              archivingComboId={useArchive.archivingComboId}
              onReorder={
                useList.filters.inventoryView.value === 'active' ? handleReorder : undefined
              }
              isReordering={reorderLoading}
              hasActiveFilters={hasActiveFilters}
              pagination={useList.pagination}
              onPageChange={useList.onPageChange}
              onPageSizeChange={useList.onPageSizeChange}
            />
          )}
        </div>
      </PageContent>

      <ComboModalView
        isOpen={useModal.meta.open}
        readOnly={useModal.meta.readOnly}
        isSaving={useModal.meta.loading}
        values={useModal.values}
        errors={useModal.errors}
        validate={useModal.validate}
        mode={useModal.meta.mode}
        editingCombo={useModal.meta.editingCombo}
        clubId={useModal.clubId}
        handlers={{
          onClose: useModal.handlers.close,
          setField: useModal.handlers.setField,
          onSave: handleSave,
          addTariff: useModal.handlers.addTariff,
          removeTariff: useModal.handlers.removeTariff,
          updateTariff: useModal.handlers.updateTariff,
          updateTariffZone: useModal.handlers.updateTariffZone,
          updateTariffQuantity: useModal.handlers.updateTariffQuantity,
          addProduct: useModal.handlers.addProduct,
          removeProduct: useModal.handlers.removeProduct,
          updateProduct: useModal.handlers.updateProduct,
          updateProductQuantity: useModal.handlers.updateProductQuantity,
        }}
      />
    </>
  );
};
