import React, { useState } from 'react';
import type { FC } from 'react';
import { useIntl } from 'react-intl';
import { Plus, Archive } from 'lucide-react';
import { Button } from '@/src/components';
import { PageContent } from '@/src/pages/crm/components/PageContent';
import { useCurrentClub } from '@/src/pages/crm/hooks';
import { useScheduleList } from './hooks/useScheduleList';
import { useScheduleModal } from './hooks/useScheduleModal';
import { useScheduleArchive } from './hooks/useScheduleArchive';
import { ScheduleListView } from './views/ScheduleListView';
import { ScheduleModalView } from './views/ScheduleModalView';
import type { MessageKey } from '@/src/generated/messages';

export const Schedules: FC = () => {
  const intl = useIntl();
  const { clubId } = useCurrentClub();

  const [inventoryView, setInventoryView] = useState<'active' | 'archive'>('active');

  const useList = useScheduleList({
    clubId,
    isDeleted: inventoryView === 'archive',
  });
  const useModal = useScheduleModal();
  const useArchive = useScheduleArchive();

  const t = (id: MessageKey) => intl.formatMessage({ id });

  const handleClone = (schedule: (typeof useList.schedules)[0]) => {
    useModal.handlers.open(null, schedule);
  };

  const actions = (
    <>
      <Button
        variant="amber"
        size="icon"
        active={inventoryView === 'archive'}
        onClick={() => setInventoryView(inventoryView === 'active' ? 'archive' : 'active')}
        title={
          inventoryView === 'archive'
            ? intl.formatMessage({ id: 'pageHeader.showActive' })
            : intl.formatMessage({ id: 'pageHeader.showArchive' })
        }
      >
        <Archive size={18} />
      </Button>

      <Button size="sm" variant="brand" onClick={() => useModal.handlers.open(null)}>
        <Plus className="h-4 w-4 mr-2" />
        {t('schedules.actions.addSchedule')}
      </Button>
    </>
  );

  return (
    <>
      <PageContent actions={actions} scrollable={false}>
        <div className="h-full flex flex-col min-h-0">
          <ScheduleListView
            schedules={useList.schedules}
            totalCount={useList.totalCount}
            loading={useList.loading}
            page={useList.page}
            pageSize={useList.pageSize}
            onPageChange={useList.onPageChange}
            onPageSizeChange={useList.onPageSizeChange}
            onRowClick={useModal.handlers.open}
            onRowEdit={useModal.handlers.open}
            onRowClone={handleClone}
            onRowArchive={useArchive.toggleArchive}
            inventoryView={inventoryView}
            archivingScheduleId={useArchive.archivingScheduleId}
          />
        </div>
      </PageContent>

      <ScheduleModalView
        isOpen={useModal.meta.open}
        readOnly={useModal.meta.readOnly}
        isSaving={useModal.meta.loading}
        mode={useModal.meta.mode}
        values={useModal.values}
        errors={useModal.errors}
        validate={useModal.validate}
        handlers={{
          onClose: useModal.handlers.close,
          setField: useModal.handlers.setField,
          onSave: useModal.handlers.save,
        }}
      />
    </>
  );
};
