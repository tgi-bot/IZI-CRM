import { useMutation } from '@apollo/client/react';
import { DeleteDeviceDocument, RestoreDeviceDocument } from '@graphql/generated/graphql';
import { useArchive } from '@/src/hooks';
import type { DeviceWithAvailability } from './useDeviceList';

export function useDeviceArchive() {
  const [deleteDevice] = useMutation(DeleteDeviceDocument, {
    refetchQueries: ['GetDevices'],
    awaitRefetchQueries: true,
  });

  const [restoreDevice] = useMutation(RestoreDeviceDocument, {
    refetchQueries: ['GetDevices'],
    awaitRefetchQueries: true,
  });

  const archive = useArchive<DeviceWithAvailability>({
    archive: (device) => deleteDevice({ variables: { id: device.id } }),
    restore: (device) => restoreDevice({ variables: { id: device.id } }),
  });

  const toggleArchive = (device: DeviceWithAvailability) => {
    const isDeleted = device.deletedAt !== null && device.deletedAt !== undefined;

    return isDeleted ? archive.restore(device) : archive.archive(device);
  };

  return {
    toggleArchive,
    archivingDeviceId: archive.loadingItemId,
  };
}
