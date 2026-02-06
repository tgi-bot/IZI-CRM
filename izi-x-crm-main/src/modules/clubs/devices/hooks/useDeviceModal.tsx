import { useCallback, useState } from 'react';
import { useMutation } from '@apollo/client/react';
import { useIntl } from 'react-intl';
import {
  UpdateDeviceDocument,
  type DeviceFieldsFragment,
  type UpdateDeviceMutation,
  type UpdateDeviceMutationVariables,
  DeviceType,
} from '@graphql/generated/graphql';
import { useSnackbar } from '@/src/components';
import { validateDeviceForm, type DeviceFormValidationErrors } from '../utils/validateDeviceForm';

export type DeviceFormState = {
  name: string;
  zoneId: string | null;
  errors: DeviceFormValidationErrors;
};
export interface UseDeviceModalParams {
  search?: string;
  zoneIds?: string[];
  types?: DeviceType[];
  isDeleted?: boolean;
}
export function useDeviceModal(_params: UseDeviceModalParams = {}) {
  const snackbar = useSnackbar();
  const intl = useIntl();
  const refetchQueries = ['GetDevices'];
  const [device, setDevice] = useState<DeviceFieldsFragment | null | undefined>(undefined);
  const [form, setForm] = useState<DeviceFormState>({
    name: '',
    zoneId: null,
    errors: {},
  });
  const [updateDevice, updateState] = useMutation<
    UpdateDeviceMutation,
    UpdateDeviceMutationVariables
  >(UpdateDeviceDocument, {
    refetchQueries,
    awaitRefetchQueries: true,
  });
  const isOpen = device !== undefined;
  const readOnly = device !== null && device !== undefined && device.deletedAt != null;
  const open = (nextDevice: DeviceFieldsFragment) => {
    setDevice(nextDevice);
    setForm({
      name: nextDevice.name ?? '',
      zoneId: nextDevice.zoneId ?? null,
      errors: {},
    });
  };

  const close = () => {
    setDevice(undefined);
  };

  const setField =
    <K extends keyof DeviceFormState>(key: K) =>
    (value: DeviceFormState[K]) =>
      setForm((prev) => ({
        ...prev,
        [key]: value,
        errors:
          key !== 'errors' && key in prev.errors
            ? { ...prev.errors, [key]: undefined }
            : prev.errors,
      }));
  const validate = useCallback(() => {
    const result = validateDeviceForm(form, intl);

    if (result.ok === false) {
      setForm((prev) => ({ ...prev, errors: result.errors }));
    }

    return result;
  }, [form, intl]);
  const save = async () => {
    if (!device) return;

    const result = validate();

    if (result.ok === false) return;

    await updateDevice({
      variables: {
        id: device.id,
        input: {
          name: form.name.trim(),
          zoneId: form.zoneId || undefined,
        },
      },
    });
    snackbar.success(
      intl.formatMessage({ id: 'devices.device.update.success' }, { name: form.name.trim() })
    );
    close();
  };

  const { errors, ...values } = form;

  return {
    values,
    errors,
    handlers: {
      setField,
      open,
      close,
      save,
    },
    validate,
    meta: {
      open: isOpen,
      readOnly,
      loading: updateState.loading,
      editingDevice: device,
    },
  };
}
