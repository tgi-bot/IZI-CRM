import React, { useMemo } from 'react';
import type { FC } from 'react';
import { useSuspenseQuery, skipToken } from '@apollo/client/react';
import { useCurrentEntity, useNavStack } from '@/src/core';
import { EntityType } from '../types';
import { HoldView } from './views/HoldView';
import {
  GetDeviceHoldDocument,
  DeviceHoldFieldsFragmentDoc,
  type GetDeviceHoldQuery,
  type GetDeviceHoldQueryVariables,
  type DeviceHoldFieldsFragment,
} from '@graphql/generated/graphql';
import { useFragment as getFragmentData } from '@graphql/generated/fragment-masking';
import { useDeviceHoldDelete } from './hooks/useDeviceHoldDelete';
import { ConfirmModal } from '@/src/components';
import { useIntl } from 'react-intl';
import type { MessageKey } from '@/src/generated/messages';
import { logger } from '@/src/core';

export const Hold: FC = () => {
  const intl = useIntl();
  const holdEntity = useCurrentEntity(EntityType.HOLD);
  const holdId = holdEntity?.id;
  const { deleteHold, loading: deleteLoading } = useDeviceHoldDelete();
  const { pop } = useNavStack();
  const t = (id: MessageKey) => intl.formatMessage({ id });
  const { data } = useSuspenseQuery<GetDeviceHoldQuery, GetDeviceHoldQueryVariables>(
    GetDeviceHoldDocument,
    holdId
      ? {
          variables: { id: holdId },
          fetchPolicy: 'cache-first',
        }
      : skipToken
  );
  const hold = useMemo<DeviceHoldFieldsFragment | null>(() => {
    if (!data?.deviceHold) return null;

    return getFragmentData(DeviceHoldFieldsFragmentDoc, data.deviceHold);
  }, [data]);

  if (!hold) {
    return null;
  }

  const handleDelete = async () => {
    if (!holdId) return;
    try {
      await deleteHold(holdId);
      pop();
    } catch (err) {
      logger.error(
        'Failed to delete hold',
        'Hold',
        err instanceof Error ? err : new Error(String(err))
      );
    }
  };

  return (
    <ConfirmModal
      onConfirm={handleDelete}
      mode="delete"
      title={t('controlCenter.holds.modal.deleteTitle')}
      description={t('controlCenter.holds.modal.deleteDescription')}
    >
      {({ open, loading }) => (
        <HoldView
          hold={hold}
          onUpdate={() => {
            // Read-only mode: updates disabled
          }}
          onDelete={() => {
            if (loading || deleteLoading) return;
            open();
          }}
        />
      )}
    </ConfirmModal>
  );
};
