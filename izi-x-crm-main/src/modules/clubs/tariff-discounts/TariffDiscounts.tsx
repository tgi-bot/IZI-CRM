import * as React from 'react';
import type { FC } from 'react';
import { useIntl } from 'react-intl';
import { Plus } from 'lucide-react';
import type { MessageKey } from '@/src/generated/messages';
import { PageContent } from '@/src/pages/crm/components/PageContent';
import { Button, DeleteModal, AppLoading } from '@/src/components';
import { useMutation } from '@apollo/client/react';
import { useCurrentClub } from '@/src/pages/crm/hooks';
import { useTariffDiscountRuleModal } from './hooks/useTariffDiscountRuleModal';
import { useTariffDiscountRuleSave } from './hooks/useTariffDiscountRuleSave';
import { useTariffDiscountRuleOptions } from './hooks/useTariffDiscountRuleOptions';
import { TariffDiscountRuleModalView } from './views/TariffDiscountRuleModalView';
import { TariffDiscountRulesListView } from './views/TariffDiscountRulesListView';
import { useTariffDiscountRuleList } from './hooks/useTariffDiscountRuleList';
import {
  DeleteTariffDiscountRuleDocument,
  type TariffDiscountRuleFieldsFragment,
} from '@graphql/generated/graphql';

export const TariffDiscounts: FC = () => {
  const intl = useIntl();
  const t = (id: MessageKey) => intl.formatMessage({ id });

  const { clubId } = useCurrentClub();
  const useModal = useTariffDiscountRuleModal();

  const useList = useTariffDiscountRuleList({ clubId });
  const optionsHook = useTariffDiscountRuleOptions({ clubId });

  const [deleteRule] = useMutation(DeleteTariffDiscountRuleDocument, {
    refetchQueries: ['GetTariffDiscountRules'],
    awaitRefetchQueries: true,
  });

  const saveHook = useTariffDiscountRuleSave({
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
      {t('tariffDiscounts.actions.add')}
    </Button>
  );

  return (
    <DeleteModal<TariffDiscountRuleFieldsFragment>
      onSubmit={(rule) => deleteRule({ variables: { id: rule.id } })}
      title={t('tariffDiscounts.delete.title')}
      description={(rule) =>
        intl.formatMessage(
          { id: 'tariffDiscounts.delete.description' },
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
                <TariffDiscountRulesListView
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

          <TariffDiscountRuleModalView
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
