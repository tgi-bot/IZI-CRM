import React from 'react';
import type { FC } from 'react';
import { useMutation } from '@apollo/client/react';
import { Routes, Route, useNavigate } from 'react-router-dom';
import { useIntl } from 'react-intl';
import { Plus } from 'lucide-react';
import { Button, DeleteModal } from '@/src/components';
import { PageContent } from '@/src/pages/crm/components/PageContent';
import { useCurrentClub } from '@/src/pages/crm/hooks';
import { useWidgetRuleList } from './hooks/useWidgetRuleList';
import { WidgetRuleListView } from './views/WidgetRuleListView';
import { WidgetRuleForm } from './WidgetRuleForm';
import type { MessageKey } from '@/src/generated/messages';
import {
  DeleteWidgetRuleDocument,
  type WidgetRuleFieldsFragment,
} from '@graphql/generated/graphql';

const BannersList: FC = () => {
  const intl = useIntl();
  const navigate = useNavigate();
  const { clubId } = useCurrentClub();

  const useList = useWidgetRuleList({ clubId, isDeleted: false });
  const [deleteRule] = useMutation(DeleteWidgetRuleDocument, {
    refetchQueries: ['GetWidgetRules'],
    awaitRefetchQueries: true,
  });

  const t = (id: MessageKey) => intl.formatMessage({ id });

  const handleAdd = () => {
    navigate('new', { relative: 'path' });
  };

  const handleRowClick = (rule: WidgetRuleFieldsFragment) => {
    navigate(rule.id, { relative: 'path' });
  };

  return (
    <DeleteModal<WidgetRuleFieldsFragment>
      onSubmit={(rule) => deleteRule({ variables: { id: rule.id } })}
      title={t('banners.delete.title')}
      description={(rule) =>
        intl.formatMessage({ id: 'banners.delete.description' }, { name: rule?.name ?? '' })
      }
    >
      {({ open }) => (
        <PageContent
          actions={
            <Button size="sm" variant="brand" onClick={handleAdd}>
              <Plus className="h-4 w-4 mr-2" />
              {t('banners.actions.addRule')}
            </Button>
          }
          scrollable={false}
        >
          <div className="h-full flex flex-col min-h-0">
            <WidgetRuleListView
              rules={useList.rules}
              totalCount={useList.totalCount}
              loading={useList.loading}
              page={useList.pagination?.page}
              pageSize={useList.pagination?.limit}
              onPageChange={useList.onPageChange}
              onPageSizeChange={useList.onPageSizeChange}
              onRowClick={handleRowClick}
              onRowDelete={open}
            />
          </div>
        </PageContent>
      )}
    </DeleteModal>
  );
};

export const Banners: FC = () => {
  return (
    <Routes>
      <Route path="new" element={<WidgetRuleForm />} />
      <Route path=":ruleId" element={<WidgetRuleForm />} />
      <Route index element={<BannersList />} />
    </Routes>
  );
};
