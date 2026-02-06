import React, { useMemo } from 'react';
import type { FC } from 'react';
import { useMutation } from '@apollo/client/react';
import { useIntl } from 'react-intl';
import { Plus } from 'lucide-react';
import { Button, DeleteModal } from '@/src/components';
import { PageContent } from '@/src/pages/crm/components/PageContent';
import { useCurrentOrganization } from '@/src/pages/crm/hooks';
import { useTransactionTagList } from './hooks/useTransactionTagList';
import { useTransactionTagModal } from './hooks/useTransactionTagModal';
import { TransactionTagListView } from './views/TransactionTagListView';
import { TransactionTagModalView } from './views/TransactionTagModalView';
import { TransactionTagFiltersBarView } from './views/TransactionTagFiltersBarView';
import type { MessageKey } from '@/src/generated/messages';
import {
  DeleteTransactionTagDocument,
  type TransactionTagFieldsFragment,
} from '@graphql/generated/graphql';

export const TransactionTags: FC = () => {
  const intl = useIntl();
  const { organizationId } = useCurrentOrganization();
  const useList = useTransactionTagList({ organizationId });
  const useModal = useTransactionTagModal();
  const [deleteTag] = useMutation(DeleteTransactionTagDocument, {
    refetchQueries: ['GetTransactionTags'],
    awaitRefetchQueries: true,
  });
  const t = (id: MessageKey) => intl.formatMessage({ id });
  const hasActiveFilters = useMemo(() => {
    return useList.filters.search.value.trim().length > 0;
  }, [useList.filters.search.value]);
  const filterBarContent = (
    <TransactionTagFiltersBarView
      search={useList.filters.search}
      onReset={useList.filters.onReset}
    />
  );

  return (
    <DeleteModal<TransactionTagFieldsFragment>
      onSubmit={(tag) => deleteTag({ variables: { id: tag.id } })}
      title={t('transactionTags.confirm.deleteTag.title')}
      description={(tag) =>
        intl.formatMessage(
          { id: 'transactionTags.confirm.deleteTag.description' },
          { name: tag?.title ?? '' }
        )
      }
    >
      {({ open }) => (
        <>
          <PageContent
            actions={
              <Button size="sm" variant="brand" onClick={() => useModal.handlers.open(null)}>
                <Plus className="h-4 w-4 mr-2" />
                {t('transactionTags.actions.addTag')}
              </Button>
            }
            filters={filterBarContent}
            scrollable={false}
          >
            <div className="h-full flex flex-col min-h-0">
              <TransactionTagListView
                tags={useList.tags}
                totalCount={useList.totalCount}
                loading={useList.loading}
                page={useList.page}
                pageSize={useList.pageSize}
                onPageChange={useList.onPageChange}
                onPageSizeChange={useList.onPageSizeChange}
                onRowClick={useModal.handlers.open}
                onRowEdit={useModal.handlers.open}
                onRowDelete={open}
                hasActiveFilters={hasActiveFilters}
              />
            </div>
          </PageContent>
          <TransactionTagModalView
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
