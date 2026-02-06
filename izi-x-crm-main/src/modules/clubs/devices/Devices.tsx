import React, { useMemo, useState } from 'react';
import type { FC } from 'react';
import { useIntl } from 'react-intl';
import { Plus, Archive } from 'lucide-react';
import { Button } from '@/src/components';
import { PageContent } from '@/src/pages/crm/components/PageContent';
import { useCurrentClub } from '@/src/pages/crm/hooks';
import { useNavStack } from '@/src/core';
import { EntityType } from '@/src/core';
import { useQuery } from '@apollo/client/react';
import { useFragment as getFragmentData } from '@graphql/generated/fragment-masking';
import { GetZonesDocument, ZoneFieldsFragmentDoc } from '@graphql/generated/graphql';
import { useDeviceList } from './hooks/useDeviceList';
import { useDeviceModal } from './hooks/useDeviceModal';
import { useDeviceArchive } from './hooks/useDeviceArchive';
import { useDevicePairingCode } from './hooks/useDevicePairingCode';
import { usePcClientDownloadLink } from './hooks/usePcClientDownloadLink';
import { DevicesListView } from './views/DevicesListView';
import { DevicesFiltersBarView } from './views/DevicesFiltersBarView';
import { DeviceModalView } from './views/DeviceModalView';
import { AddDeviceModalView } from './views/AddDeviceModalView';
import type { MessageKey } from '@/src/generated/messages';

export const Devices: FC = () => {
  const intl = useIntl();
  const { clubId } = useCurrentClub();
  const { push } = useNavStack();

  const [inventoryView, setInventoryView] = useState<'active' | 'archive'>('active');

  const useList = useDeviceList({
    clubId,
    isDeleted: inventoryView === 'archive',
  });
  const useModal = useDeviceModal({
    search: useList.filters.search.value,
    zoneIds: useList.filters.zoneIds.value,
    types: useList.filters.types.value,
    isDeleted: inventoryView === 'archive',
  });
  const useArchive = useDeviceArchive();

  const { data: zonesData } = useQuery(GetZonesDocument, {
    variables: {
      filters: { clubId },
      limit: 100,
      offset: 0,
    },
  });
  const zoneOptions = useMemo(() => {
    const zones = zonesData?.zones?.items ?? [];

    return zones.map((z) => {
      const zone = getFragmentData(ZoneFieldsFragmentDoc, z);

      return {
        label: zone.name,
        value: zone.id,
        deviceCount: zone.deviceCount,
      };
    });
  }, [zonesData]);

  const pairingCode = useDevicePairingCode();
  const downloadUrl = usePcClientDownloadLink();

  const [isAddDeviceModalOpen, setIsAddDeviceModalOpen] = useState(false);

  const t = (id: MessageKey) => intl.formatMessage({ id });

  const hasActiveFilters =
    useList.filters.search.value.trim().length >= 2 ||
    useList.filters.zoneIds.value.length > 0 ||
    useList.filters.types.value.length > 0;

  const toggleInventoryView = () => {
    setInventoryView((prev) => (prev === 'active' ? 'archive' : 'active'));
  };

  const actions = (
    <>
      <Button
        variant="amber"
        size="icon"
        active={inventoryView === 'archive'}
        onClick={toggleInventoryView}
        title={
          inventoryView === 'archive'
            ? intl.formatMessage({ id: 'pageHeader.showActive' })
            : intl.formatMessage({ id: 'pageHeader.showArchive' })
        }
      >
        <Archive size={18} />
      </Button>

      <Button size="sm" variant="brand" onClick={() => setIsAddDeviceModalOpen(true)}>
        <Plus className="h-4 w-4 mr-2" />
        {t('devices.actions.addDevice')}
      </Button>
    </>
  );

  return (
    <>
      <PageContent
        actions={actions}
        filters={<DevicesFiltersBarView filters={useList.filters} />}
        scrollable={false}
      >
        <div className="h-full flex flex-col min-h-0">
          <DevicesListView
            devices={useList.devices}
            zones={zoneOptions.map((z) => ({ id: z.value, name: z.label }))}
            inventoryView={inventoryView}
            loading={useList.loading}
            onView={(device) => push(EntityType.DEVICE, { id: device.id })}
            onEdit={useModal.handlers.open}
            onToggleArchive={useArchive.toggleArchive}
            archivingDeviceId={useArchive.archivingDeviceId}
            hasActiveFilters={hasActiveFilters}
          />
        </div>
      </PageContent>

      <DeviceModalView
        isOpen={useModal.meta.open}
        readOnly={useModal.meta.readOnly}
        isSaving={useModal.meta.loading}
        values={useModal.values}
        errors={useModal.errors}
        handlers={{
          onClose: useModal.handlers.close,
          setField: useModal.handlers.setField,
          onSave: useModal.handlers.save,
        }}
        validate={useModal.validate}
      />

      <AddDeviceModalView
        isOpen={isAddDeviceModalOpen}
        onClose={() => setIsAddDeviceModalOpen(false)}
        downloadUrl={downloadUrl}
        rootToken={pairingCode.values.token}
        expiresInMs={pairingCode.values.expiresInMs}
        isRootTokenLoading={pairingCode.meta.loading}
        onGenerateRootToken={pairingCode.handlers.generate}
        onRegenerateRootToken={pairingCode.handlers.regenerate}
      />
    </>
  );
};
