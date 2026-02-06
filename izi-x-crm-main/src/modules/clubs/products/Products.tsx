import React, { useMemo } from 'react';
import type { FC } from 'react';
import { useIntl } from 'react-intl';
import { Plus, Archive } from 'lucide-react';
import { Button, AppLoading } from '@/src/components';
import { PageContent } from '@/src/pages/crm/components/PageContent';
import { useCurrentClub } from '@/src/pages/crm/hooks';
import { useProductList } from './hooks/useProductList';
import { useProductModal } from './hooks/useProductModal';
import { useProductCategoryList } from '../products-categories/hooks/useProductCategoryList';
import { useProductArchive } from './hooks/useProductArchive';
import { useProductReorder } from './hooks/useProductReorder';
import { ProductModalView } from './views/ProductModalView';
import { ProductsListView } from './views/ProductsListView';
import { ProductFilters } from './components/ProductFilters';
import type { MessageKey } from '@/src/generated/messages';
import { sortBySortOrder } from '@/src/hooks';
import { getEnumIcon, getEnumOptions } from '@/src/components';
import { PurchaseChannel } from '@graphql/generated/graphql';

export const Products: FC = () => {
  const intl = useIntl();
  const { clubId, club } = useCurrentClub();

  const useList = useProductList({ clubId });
  const useModal = useProductModal({
    currentPage: useList.pagination.page,
    pageSize: useList.pagination.limit,
    filters: {
      clubId,
      isDeleted: useList.filters.inventoryView.value === 'archive',
      search: useList.filters.search.value.trim() || undefined,
      categoryIds:
        useList.filters.categoryIds.value.length > 0
          ? useList.filters.categoryIds.value
          : undefined,
      channel:
        useList.filters.channels.value.length > 0 ? useList.filters.channels.value : undefined,
      showLowStockOnly:
        useList.filters.inventoryView.value === 'archive'
          ? undefined
          : useList.filters.showLowStockOnly.value,
    },
  });
  const useArchive = useProductArchive();
  const { reorder, loading: reorderLoading } = useProductReorder();

  const { categories } = useProductCategoryList({ clubId, isDeleted: false });

  const t = (id: MessageKey) => intl.formatMessage({ id });

  const hasActiveFilters = useMemo(() => {
    const filters = useList.filters;

    return (
      filters.search.value.trim().length >= 2 ||
      filters.categoryIds.value.length > 0 ||
      filters.channels.value.length > 0 ||
      filters.showLowStockOnly.value
    );
  }, [useList.filters]);

  const handleReorder = (categoryId: string, fromIndex: number, toIndex: number) => {
    if (fromIndex === toIndex) return;

    const categoryProducts = sortBySortOrder(
      useList.products.filter((p) => {
        if (categoryId === 'no-category') {
          const hasNoCategoryId = !p.categoryId || p.categoryId === '';
          const categoryExists = categories.some((c) => c.id === p.categoryId);

          return hasNoCategoryId || !categoryExists;
        }

        return p.categoryId === categoryId;
      })
    );

    reorder(categoryProducts, fromIndex, toIndex);
  };

  const filterBarContent = <ProductFilters clubId={clubId} filters={useList.filters} />;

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
        {t('products.actions.addProduct')}
      </Button>
    </>
  );

  return (
    <>
      <PageContent actions={actions} filters={filterBarContent} scrollable={true}>
        <div className="h-full flex flex-col min-h-0">
          {useList.loading ? (
            <AppLoading fullscreen={false} />
          ) : (
            <ProductsListView
              products={useList.products}
              categories={categories}
              inventoryView={useList.filters.inventoryView.value}
              onEdit={useModal.handlers.open}
              onToggleArchive={useArchive.toggleArchive}
              archivingProductId={useArchive.archivingProductId}
              onReorder={
                useList.filters.inventoryView.value === 'active' ? handleReorder : undefined
              }
              isReordering={reorderLoading}
              displayLocationOptions={getEnumOptions(intl, PurchaseChannel).map((opt) => ({
                id: opt.value,
                label: opt.label,
                icon: getEnumIcon(PurchaseChannel, opt.value)!,
              }))}
              currency={club.currency}
              setInventoryView={useList.filters.inventoryView.onChange}
              pagination={useList.pagination}
              onPageChange={useList.onPageChange}
              onPageSizeChange={useList.onPageSizeChange}
              hasActiveFilters={hasActiveFilters}
            />
          )}
        </div>
      </PageContent>

      <ProductModalView
        isOpen={useModal.meta.open}
        readOnly={useModal.meta.readOnly}
        isSaving={useModal.meta.loading}
        values={useModal.values}
        errors={useModal.errors}
        validate={useModal.validate}
        mode={useModal.meta.mode}
        editingProduct={useModal.meta.editingProduct}
        handlers={{
          onClose: useModal.handlers.close,
          setField: useModal.handlers.setField,
          onSave: useModal.handlers.save,
        }}
      />
    </>
  );
};
