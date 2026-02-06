import React from 'react';
import type { FC } from 'react';
import { useMutation } from '@apollo/client/react';
import { Routes, Route, useNavigate } from 'react-router-dom';
import { useIntl } from 'react-intl';
import { Plus } from 'lucide-react';
import { Button, DeleteModal } from '@/src/components';
import { PageContent } from '@/src/pages/crm/components/PageContent';
import { useCurrentClub } from '@/src/pages/crm/hooks';
import { useScreensaverRuleList } from './hooks/useScreensaverRuleList';
import { ScreensaverRuleListView } from './views/ScreensaverRuleListView';
import { ScreensaverRuleForm } from './ScreensaverRuleForm';
import type { MessageKey } from '@/src/generated/messages';
import {
  DeleteScreensaverRuleDocument,
  type ScreensaverRuleFieldsFragment,
} from '@graphql/generated/graphql';

const ScreensaversList: FC = () => {
  const intl = useIntl();
  const navigate = useNavigate();
  const { clubId } = useCurrentClub();

  const useList = useScreensaverRuleList({ clubId, isDeleted: false });
  const [deleteRule] = useMutation(DeleteScreensaverRuleDocument, {
    refetchQueries: ['GetScreensaverRules'],
    awaitRefetchQueries: true,
  });

  const t = (id: MessageKey) => intl.formatMessage({ id });

  const handleAdd = () => {
    navigate('new', { relative: 'path' });
  };

  const handleRowClick = (rule: ScreensaverRuleFieldsFragment) => {
    navigate(rule.id, { relative: 'path' });
  };

  return (
    <DeleteModal<ScreensaverRuleFieldsFragment>
      onSubmit={(rule) => deleteRule({ variables: { id: rule.id } })}
      title={t('screensavers.delete.title')}
      description={(rule) =>
        intl.formatMessage({ id: 'screensavers.delete.description' }, { name: rule?.name ?? '' })
      }
    >
      {({ open }) => (
        <PageContent
          actions={
            <Button size="sm" variant="brand" onClick={handleAdd}>
              <Plus className="h-4 w-4 mr-2" />
              {t('screensavers.actions.addRule')}
            </Button>
          }
          scrollable={false}
        >
          <div className="h-full flex flex-col min-h-0">
            <ScreensaverRuleListView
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

export const Screensavers: FC = () => {
  return (
    <Routes>
      <Route path="new" element={<ScreensaverRuleForm />} />
      <Route path=":ruleId" element={<ScreensaverRuleForm />} />
      <Route index element={<ScreensaversList />} />
    </Routes>
  );
};
