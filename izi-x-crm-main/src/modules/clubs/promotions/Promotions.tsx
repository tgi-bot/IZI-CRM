import React, { useMemo } from 'react';
import type { FC } from 'react';
import { useIntl } from 'react-intl';
import { Plus, Archive } from 'lucide-react';
import { Button, AppLoading } from '@/src/components';
import { PageContent } from '@/src/pages/crm/components/PageContent';
import { useCurrentClub } from '@/src/pages/crm/hooks';
import { usePromotionList } from './hooks/usePromotionList';
import { usePromotionModal } from './hooks/usePromotionModal';
import { usePromotionArchive } from './hooks/usePromotionArchive';
import { usePromotionReorder } from './hooks/usePromotionReorder';
import { PromotionModalView } from './views/PromotionModalView';
import { PromotionListView } from './views/PromotionListView';
import { PromotionFilters } from './components/PromotionFilters';
import type { MessageKey } from '@/src/generated/messages';
import { sortBySortOrder } from '@/src/hooks';

export const Promotions: FC = () => {
  const intl = useIntl();
  const { clubId } = useCurrentClub();

  const useList = usePromotionList({ clubId });
  const useModal = usePromotionModal({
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
  const useArchive = usePromotionArchive();
  const { reorder, loading: reorderLoading } = usePromotionReorder();

  const t = (id: MessageKey) => intl.formatMessage({ id });

  const hasActiveFilters = useMemo(() => {
    const filters = useList.filters;

    return filters.search.value.trim().length >= 2 || filters.channels.value.length > 0;
  }, [useList.filters]);

  const promotionsSorted = useMemo(() => sortBySortOrder(useList.promotions), [useList.promotions]);

  const handleSave = async () => {
    await useModal.handlers.save();
  };

  const handleReorder = (fromIndex: number, toIndex: number) => {
    reorder(promotionsSorted, fromIndex, toIndex);
  };

  const filterBarContent = <PromotionFilters filters={useList.filters} />;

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
        {t('promotions.actions.addPromotion')}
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
            <PromotionListView
              promotions={promotionsSorted}
              inventoryView={useList.filters.inventoryView.value}
              onEdit={useModal.handlers.open}
              onToggleArchive={useArchive.toggleArchive}
              archivingPromotionId={useArchive.archivingPromotionId}
              onReorder={
                useList.filters.inventoryView.value === 'active' ? handleReorder : undefined
              }
              isReordering={reorderLoading}
              pagination={useList.pagination}
              onPageChange={useList.onPageChange}
              onPageSizeChange={useList.onPageSizeChange}
              hasActiveFilters={hasActiveFilters}
            />
          )}
        </div>
      </PageContent>

      <PromotionModalView
        isOpen={useModal.meta.open}
        readOnly={useModal.meta.readOnly}
        isSaving={useModal.meta.loading}
        values={useModal.values}
        errors={useModal.errors}
        validate={useModal.validate}
        mode={useModal.meta.mode}
        editingPromotion={useModal.meta.editingPromotion}
        loadTargetPage={useModal.loadTargetPage}
        loadTargetOne={useModal.loadTargetOne}
        handlers={{
          onClose: useModal.handlers.close,
          setField: useModal.handlers.setField,
          onSave: handleSave,
        }}
      />
    </>
  );
};
