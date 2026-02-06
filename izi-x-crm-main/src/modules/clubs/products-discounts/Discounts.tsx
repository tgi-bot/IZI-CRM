import * as React from 'react';
import type { FC } from 'react';
import { useIntl } from 'react-intl';
import { Plus } from 'lucide-react';
import type { MessageKey } from '@/src/generated/messages';
import { PageContent } from '@/src/pages/crm/components/PageContent';
import { Button, DeleteModal, AppLoading } from '@/src/components';
import { useMutation } from '@apollo/client/react';
import { useCurrentClub } from '@/src/pages/crm/hooks';
import { useDiscountRuleModal } from './hooks/useDiscountRuleModal';
import { useProductDiscountRuleSave } from './hooks/useProductDiscountRuleSave';
import { useProductDiscountRuleOptions } from './hooks/useProductDiscountRuleOptions';
import { DiscountRuleModalView } from './views/DiscountRuleModalView';
import { DiscountRulesListView } from './views/DiscountRulesListView';
import { useProductDiscountRuleList } from './hooks/useProductDiscountRuleList';
import {
  DeleteProductDiscountRuleDocument,
  type ProductDiscountRuleFieldsFragment,
} from '@graphql/generated/graphql';

export const ProductsDiscounts: FC = () => {
  const intl = useIntl();
  const t = (id: MessageKey) => intl.formatMessage({ id });

  const { clubId } = useCurrentClub();
  const useModal = useDiscountRuleModal();

  const useList = useProductDiscountRuleList({ clubId });
  const optionsHook = useProductDiscountRuleOptions({ clubId });

  const [deleteRule] = useMutation(DeleteProductDiscountRuleDocument, {
    refetchQueries: ['GetProductDiscountRules'],
    awaitRefetchQueries: true,
  });

  const saveHook = useProductDiscountRuleSave({
    clubId,
    t,
    modal: {
      mode: useModal.meta.mode,
      editingRule: useModal.meta.editingRule,
      close: useModal.handlers.close,
    },
    submit: useModal.handlers.submit,
  });

  const actions = (
    <Button size="sm" variant="brand" onClick={useModal.handlers.openCreate}>
      <Plus className="h-4 w-4 mr-2" />
      {t('discounts.actions.add')}
    </Button>
  );

  return (
    <DeleteModal<ProductDiscountRuleFieldsFragment>
      onSubmit={(rule) => deleteRule({ variables: { id: rule.id } })}
      title={t('discounts.delete.title')}
      description={(rule) =>
        intl.formatMessage(
          { id: 'discounts.delete.description' },
          { percent: Number(rule?.percent ?? 0) }
        )
      }
    >
      {({ open }) => (
        <>
          <PageContent actions={actions} scrollable={true}>
            <div className="h-full flex flex-col min-h-0">
              {useList.loading || optionsHook.loading ? (
                <AppLoading fullscreen={false} />
              ) : (
                <DiscountRulesListView
                  rules={useList.rules}
                  getPlayerGroupName={optionsHook.getPlayerGroupName}
                  onEdit={useModal.handlers.openEdit}
                  onDelete={open}
                  pagination={useList.pagination}
                  onPageChange={useList.onPageChange}
                  onPageSizeChange={useList.onPageSizeChange}
                />
              )}
            </div>
          </PageContent>

          <DiscountRuleModalView
            isOpen={useModal.meta.open}
            mode={useModal.meta.mode}
            saving={saveHook.saving}
            values={useModal.values}
            errors={useModal.errors}
            clubId={clubId}
            handlers={{
              onClose: useModal.handlers.close,
              setField: useModal.handlers.setField,
              onSave: saveHook.save,
            }}
          />
        </>
      )}
    </DeleteModal>
  );
};
