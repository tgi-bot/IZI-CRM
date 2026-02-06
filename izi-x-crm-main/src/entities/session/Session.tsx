import React, { useEffect, useMemo, useState } from 'react';
import type { FC } from 'react';
import { useApolloClient, useQuery, skipToken } from '@apollo/client/react';
import { useIntl } from 'react-intl';
import { ArrowRightLeft, CalendarPlus, Play, Power } from 'lucide-react';
import { useCurrentEntity, useNavStack } from '@/src/core';
import { EntityType } from '../types';
import type { MessageKey } from '@/src/generated/messages';
import {
  GetSessionDocument,
  SessionDeviceFieldsFragmentDoc,
  SessionPlayerTariffFieldsFragmentDoc,
  SessionFieldsFragmentDoc,
  SessionStatus,
  type SessionFieldsFragment,
  type GetSessionQuery,
  type GetSessionQueryVariables,
} from '@graphql/generated/graphql';
import { useFragment as getFragmentData } from '@graphql/generated/fragment-masking';
import { Button, ConfirmDialog, DialogFooter } from '@/src/components';
import { SessionView } from './views/SessionView';
import { useExtendSessionModal } from './hooks/useExtendSessionModal';
import { useSwitchSessionDeviceModal } from './hooks/useSwitchSessionDeviceModal';
import { useSessionAction } from './hooks/useSessionAction';
import { ExtendSessionModalView } from './views/ExtendSessionModalView';
import { SwitchDeviceModalView } from './views/SwitchDeviceModalView';

export const Session: FC = () => {
  const intl = useIntl();
  const initialSession = useCurrentEntity(EntityType.SESSION) as SessionFieldsFragment | null;
  const { push, pop } = useNavStack();
  const apolloClient = useApolloClient();
  const t = (id: MessageKey) => intl.formatMessage({ id });
  // Используем useQuery для получения актуальных данных из Apollo cache
  const { data: sessionData } = useQuery<GetSessionQuery, GetSessionQueryVariables>(
    GetSessionDocument,
    initialSession
      ? {
          variables: { id: initialSession.id },
          fetchPolicy: 'cache-and-network',
        }
      : skipToken
  );
  const session = sessionData?.session
    ? getFragmentData(SessionFieldsFragmentDoc, sessionData.session)
    : initialSession;

  if (!session) {
    return null;
  }

  const [currentTimeMs, setCurrentTimeMs] = useState(() => Date.now());
  const [isEndConfirmOpen, setIsEndConfirmOpen] = useState(false);
  const [isEnding, setIsEnding] = useState(false);

  // Update current time for active sessions
  useEffect(() => {
    if (session.status !== SessionStatus.Active && session.status !== SessionStatus.Started) {
      return;
    }

    const interval = setInterval(() => {
      setCurrentTimeMs(Date.now());
    }, 1000);

    return () => clearInterval(interval);
  }, [session]);
  const handleDeviceClick = (deviceId: string) => {
    push(EntityType.DEVICE, { id: deviceId });
  };

  const handlePlayerTariffClick = (playerTariffId: string) => {
    push(EntityType.PLAYER_TARIFF, { id: playerTariffId });
  };

  const handlePlayerClick = () => {
    push(EntityType.PLAYER, { playerId: session.playerId, clubId: session.clubId });
  };

  const sessionDevices = useMemo(() => {
    return session.sessionDevices.map((raw) =>
      getFragmentData(SessionDeviceFieldsFragmentDoc, raw)
    );
  }, [session.sessionDevices]);
  const currentDevice = useMemo(() => {
    const active = sessionDevices.find((d) => !d.actualEndAt);

    if (active) return active;

    return sessionDevices.length > 0 ? sessionDevices[0] : null;
  }, [sessionDevices]);
  const currentDeviceId = currentDevice?.deviceId ?? null;
  const currentZoneId = currentDevice?.device?.zoneId ?? null;
  const sessionTariffs = useMemo(() => {
    return session.sessionPlayerTariffs.map((raw) =>
      getFragmentData(SessionPlayerTariffFieldsFragmentDoc, raw)
    );
  }, [session.sessionPlayerTariffs]);
  const minExtendFrom = useMemo(() => {
    const times = sessionTariffs
      .map((t) => t.effectiveEndAt ?? t.plannedEndAt)
      .filter(Boolean)
      .map((d) => new Date(d as string).getTime());
    const maxTime =
      times.length > 0 ? Math.max(...times) : new Date(session.plannedEndAt).getTime();

    return new Date(maxTime);
  }, [sessionTariffs, session.plannedEndAt]);
  const extendModal = useExtendSessionModal();
  const switchModal = useSwitchSessionDeviceModal();
  const startAction = useSessionAction('start');
  const endAction = useSessionAction('end');
  const [isExtending, setIsExtending] = useState(false);
  const [isSwitching, setIsSwitching] = useState(false);
  const isEnded = Boolean(session.actualEndAt);
  const canStart = session.status === SessionStatus.Pending;
  const canEnd =
    session.status === SessionStatus.Active || session.status === SessionStatus.Started;
  const handleExtendOpen = () => {
    extendModal.handlers.open({
      sessionId: session.id,
      clubId: session.clubId,
      playerId: session.playerId,
      minFrom: minExtendFrom,
      zoneId: currentZoneId,
    });
  };

  const handleSwitchOpen = () => {
    switchModal.handlers.open({
      sessionId: session.id,
      clubId: session.clubId,
      currentDeviceId,
      currentZoneId,
    });
  };

  const handleExtendSave = async () => {
    setIsExtending(true);
    try {
      const updated = await extendModal.handlers.save();

      if (!updated) return;
      await apolloClient.refetchQueries({
        include: ['GetSessionsForTimeline'],
      });
      await apolloClient.query({
        query: GetSessionDocument,
        variables: { id: session.id },
        fetchPolicy: 'network-only',
      });
      extendModal.handlers.close();
    } finally {
      setIsExtending(false);
    }
  };

  const handleSwitchSave = async () => {
    setIsSwitching(true);
    try {
      const updated = await switchModal.handlers.save();

      if (!updated) return;
      await apolloClient.refetchQueries({
        include: ['GetSessionsForTimeline'],
      });
      await apolloClient.query({
        query: GetSessionDocument,
        variables: { id: session.id },
        fetchPolicy: 'network-only',
      });
      switchModal.handlers.close();
    } finally {
      setIsSwitching(false);
    }
  };

  const handleStart = async () => {
    await startAction.start(session.id);
    await apolloClient.refetchQueries({
      include: ['GetSessionsForTimeline'],
    });
    await apolloClient.query({
      query: GetSessionDocument,
      variables: { id: session.id },
      fetchPolicy: 'network-only',
    });
  };

  return (
    <>
      <SessionView
        session={session}
        currentTimeMs={currentTimeMs}
        onDeviceClick={handleDeviceClick}
        onPlayerTariffClick={handlePlayerTariffClick}
        onPlayerClick={handlePlayerClick}
      />

      {!isEnded && (
        <DialogFooter className="pt-4 border-t mt-6">
          <div className="flex items-center justify-end gap-3 w-full">
            {canStart && (
              <Button
                type="button"
                variant="brand"
                onClick={handleStart}
                disabled={startAction.loading}
                className="flex items-center gap-2"
              >
                <Play size={16} />
                {t('sessions.entity.actions.start.title')}
              </Button>
            )}
            {canEnd && (
              <Button
                type="button"
                variant="destructive"
                onClick={() => setIsEndConfirmOpen(true)}
                loading={isEnding || endAction.loading}
                className="flex items-center gap-2"
              >
                <Power size={16} />
                {t('sessions.entity.actions.end.title')}
              </Button>
            )}
            <Button
              type="button"
              variant="brand"
              onClick={handleSwitchOpen}
              className="flex items-center gap-2"
              disabled={!canEnd}
            >
              <ArrowRightLeft size={16} />
              {t('sessions.entity.actions.switch.title')}
            </Button>
            <Button
              type="button"
              variant="brand"
              onClick={handleExtendOpen}
              className="flex items-center gap-2"
              disabled={!canEnd}
            >
              <CalendarPlus size={16} />
              {t('sessions.entity.actions.extend.title')}
            </Button>
          </div>
        </DialogFooter>
      )}

      <ConfirmDialog
        isOpen={isEndConfirmOpen}
        onClose={() => setIsEndConfirmOpen(false)}
        onConfirm={async () => {
          if (isEnding || endAction.loading) return;
          setIsEnding(true);
          try {
            await endAction.end(session.id);
            await apolloClient.refetchQueries({
              include: ['GetSessionsForTimeline'],
            });
            await apolloClient.query({
              query: GetSessionDocument,
              variables: { id: session.id },
              fetchPolicy: 'network-only',
            });
            pop();
          } finally {
            setIsEnding(false);
          }
        }}
        mode="confirm"
        confirmVariant="destructive"
        title={t('sessions.entity.actions.end.confirmTitle')}
        description={t('sessions.entity.actions.end.confirmDescription')}
        isLoading={isEnding || endAction.loading}
      />

      <ExtendSessionModalView
        isOpen={extendModal.meta.open}
        isSaving={isExtending || extendModal.meta.loading}
        isTariffsLoading={extendModal.options.tariffsLoading}
        values={extendModal.values}
        errors={extendModal.errors}
        tariffOptions={extendModal.options.tariffOptions}
        context={extendModal.context}
        handlers={{
          onClose: extendModal.handlers.close,
          setField: extendModal.handlers.setField,
          onSave: handleExtendSave,
        }}
        validate={extendModal.validate}
      />
      <SwitchDeviceModalView
        isOpen={switchModal.meta.open}
        isSaving={isSwitching || switchModal.meta.loading}
        values={switchModal.values}
        errors={switchModal.errors}
        excludeDeviceIds={switchModal.options.excludeDeviceIds}
        clubId={switchModal.options.clubId}
        handlers={{
          onClose: switchModal.handlers.close,
          setField: switchModal.handlers.setField,
          onSave: handleSwitchSave,
        }}
        validate={switchModal.validate}
      />
    </>
  );
};
