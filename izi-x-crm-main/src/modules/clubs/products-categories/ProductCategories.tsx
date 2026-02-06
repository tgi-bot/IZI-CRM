import React, { useMemo } from 'react';
import type { FC } from 'react';
import { useMutation } from '@apollo/client/react';
import { useIntl } from 'react-intl';
import { Plus } from 'lucide-react';
import { Button, DeleteModal, AppLoading, FiltersBar } from '@/src/components';
import { PageContent } from '@/src/pages/crm/components/PageContent';
import { useCurrentClub } from '@/src/pages/crm/hooks';
import { useProductCategoryList } from './hooks/useProductCategoryList';
import { useProductCategoryModal } from './hooks/useProductCategoryModal';
import { useProductCategoryReorder } from './hooks/useProductCategoryReorder';
import { ProductCategoryListView } from './views/ProductCategoryListView';
import { ProductCategoryModalView } from './views/ProductCategoryModalView';
import type { MessageKey } from '@/src/generated/messages';
import { sortBySortOrder } from '@/src/hooks';
import {
  DeleteProductCategoryDocument,
  type ProductCategoryFieldsFragment,
} from '@graphql/generated/graphql';

export const ProductCategories: FC = () => {
  const intl = useIntl();
  const { clubId } = useCurrentClub();

  const useList = useProductCategoryList({ clubId });
  const useModal = useProductCategoryModal({
    currentPage: useList.pagination.page,
    pageSize: useList.pagination.limit,
    search: useList.filters.search.value,
    filters: {
      clubId,
      isDeleted: false,
    },
  });
  const [deleteCategory] = useMutation(DeleteProductCategoryDocument, {
    refetchQueries: ['GetProductCategories'],
    awaitRefetchQueries: true,
  });
  const { reorder, loading: reorderLoading } = useProductCategoryReorder();

  const t = (id: MessageKey) => intl.formatMessage({ id });

  const categoriesSorted = useMemo(() => sortBySortOrder(useList.categories), [useList.categories]);

  const handleReorder = (fromIndex: number, toIndex: number) => {
    reorder(categoriesSorted, fromIndex, toIndex);
  };

  const handleSave = async () => {
    await useModal.handlers.save(clubId);
  };

  const filterBarContent = (
    <FiltersBar
      search={{
        value: useList.filters.search.value,
        onChange: useList.filters.search.onChange,
        placeholder: t('productCategories.filters.searchPlaceholder'),
      }}
      filters={[]}
      onReset={useList.filters.onReset}
    />
  );

  const hasActiveFilters = useList.filters.search.value.trim().length >= 2;

  return (
    <DeleteModal<ProductCategoryFieldsFragment>
      onSubmit={(category) => deleteCategory({ variables: { id: category.id } })}
      title={t('productCategories.confirm.deleteCategory.title')}
      description={(category) =>
        intl.formatMessage(
          { id: 'productCategories.confirm.deleteCategory.description' },
          { name: category?.name ?? '' }
        )
      }
    >
      {({ open }) => (
        <>
          <PageContent
            actions={
              <Button size="sm" variant="brand" onClick={() => useModal.handlers.open(null)}>
                <Plus className="h-4 w-4 mr-2" />
                {t('productCategories.actions.addCategory')}
              </Button>
            }
            filters={filterBarContent}
          >
            <div className="h-full flex flex-col min-h-0">
              {useList.loading ? (
                <AppLoading fullscreen={false} />
              ) : (
                <ProductCategoryListView
                  categories={categoriesSorted}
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

          <ProductCategoryModalView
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
