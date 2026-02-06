import { useState, useCallback } from 'react';
import { useIntl } from 'react-intl';
import { useMutation } from '@apollo/client/react';
import {
  SendDeviceCommandDocument,
  type SendDeviceCommandMutation,
  type SendDeviceCommandMutationVariables,
  DeviceCommand,
} from '@graphql/generated/graphql';
import { useSnackbar } from '@/src/components';
import type { MessageKey } from '@/src/generated/messages';

export function useDeviceCommand() {
  const snackbar = useSnackbar();
  const intl = useIntl();
  const [loading, setLoading] = useState<Record<string, boolean>>({});
  const [error, setError] = useState<Error | null>(null);
  const t = (id: MessageKey) => intl.formatMessage({ id });
  const [sendCommandMutation] = useMutation<
    SendDeviceCommandMutation,
    SendDeviceCommandMutationVariables
  >(SendDeviceCommandDocument);

  const sendCommand = useCallback(
    async (deviceId: string, command: DeviceCommand) => {
      const commandKey = `${deviceId}-${command}`;

      setLoading((prev) => ({ ...prev, [commandKey]: true }));
      setError(null);
      try {
        const result = await sendCommandMutation({
          variables: {
            input: {
              deviceId,
              command,
            },
          },
        });

        if (result.error) {
          const errorMsg = result.error.message || t('controlCenter.errors.failed.sendCommand');

          snackbar.error(errorMsg);
          throw new Error(errorMsg);
        }

        const success = result.data?.sendDeviceCommand?.success ?? false;

        if (success) {
          snackbar.success(t('controlCenter.devices.commands.success'));
        }

        return success;
      } catch (err) {
        const errorMsg =
          err instanceof Error ? err.message : t('controlCenter.errors.failed.sendCommand');
        const error = new Error(errorMsg);

        setError(error);
        snackbar.error(errorMsg);
        throw error;
      } finally {
        setLoading((prev) => ({ ...prev, [commandKey]: false }));
      }
    },
    [sendCommandMutation, intl, t]
  );

  const isCommandLoading = useCallback(
    (deviceId: string, command: DeviceCommand) => {
      return loading[`${deviceId}-${command}`] ?? false;
    },
    [loading]
  );

  return {
    sendCommand,
    isCommandLoading,
    error,
  };
}
