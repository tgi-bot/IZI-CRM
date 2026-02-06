import React from 'react';
import type { FC } from 'react';
import { useIntl } from 'react-intl';
import { EntityField, EntityMetadata, EntityListItem, EntitySection } from '@/src/components';
import { Clock, Monitor, Calendar } from 'lucide-react';
import type { MessageKey } from '@/src/generated/messages';
import type { SessionFieldsFragment } from '@graphql/generated/graphql';
import {
  SessionDeviceFieldsFragmentDoc,
  SessionPlayerFieldsFragmentDoc,
  SessionPlayerTariffFieldsFragmentDoc,
  SessionStatus,
} from '@graphql/generated/graphql';
import { useFragment as getFragmentData } from '@graphql/generated/fragment-masking';
import { getSessionDurationSeconds } from '../utils/getSessionDuration';
import {
  FormattedDate,
  FormattedDateTime,
  FormattedDuration,
  FormattedDurationWithSeconds,
  FormattedEnum,
  FormattedPhone,
  FormattedTime,
} from '@/src/components';

interface SessionViewProps {
  session: SessionFieldsFragment;
  currentTimeMs: number;
  onDeviceClick: (deviceId: string) => void;
  onPlayerTariffClick: (playerTariffId: string) => void;
  onPlayerClick: () => void;
}

export const SessionView: FC<SessionViewProps> = ({
  session,
  currentTimeMs,
  onDeviceClick,
  onPlayerTariffClick,
  onPlayerClick,
}) => {
  const intl = useIntl();
  const t = (id: MessageKey, values?: Record<string, string | number>) =>
    intl.formatMessage({ id }, values);

  const getDuration = () => {
    const seconds =
      getSessionDurationSeconds({
        status: session.status,
        plannedStartAt: session.plannedStartAt,
        plannedEndAt: session.plannedEndAt,
        actualEndAt: session.actualEndAt,
        nowMs: currentTimeMs,
      }) ?? null;

    if (seconds === null) {
      return '—';
    }

    if (session.status === SessionStatus.Active || session.status === SessionStatus.Started) {
      return (
        <span className="font-mono text-emerald-500">
          <FormattedDurationWithSeconds value={seconds} />
        </span>
      );
    }

    return <FormattedDuration value={seconds} />;
  };

  const getTimeRangeDuration = (fromTime: string, toTime: string) => {
    const fromMs = new Date(fromTime).getTime();
    const toMs = new Date(toTime).getTime();

    if (Number.isNaN(fromMs) || Number.isNaN(toMs)) return '—';

    const seconds = Math.max(0, Math.floor((toMs - fromMs) / 1000));

    return <FormattedDuration value={seconds} />;
  };

  const playerData = session.player
    ? getFragmentData(SessionPlayerFieldsFragmentDoc, session.player)
    : null;

  const devices = session.sessionDevices.map((raw) =>
    getFragmentData(SessionDeviceFieldsFragmentDoc, raw)
  );

  const tariffs = session.sessionPlayerTariffs.map((raw) =>
    getFragmentData(SessionPlayerTariffFieldsFragmentDoc, raw)
  );

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4">
        <div className="grid grid-cols-2 gap-4">
          <EntityField
            label={t('sessions.table.columns.scheduledStartAt')}
            icon={Calendar}
            value={
              <>
                <p className="text-sm font-medium">
                  <FormattedTime value={new Date(session.plannedStartAt).getTime()} />
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  <FormattedDate
                    value={new Date(session.plannedStartAt).getTime()}
                    format="short"
                  />
                </p>
              </>
            }
          />
          {session.actualEndAt ? (
            <EntityField
              label={t('sessions.view.endedAt')}
              icon={Calendar}
              value={
                <>
                  <p className="text-sm font-medium">
                    <FormattedTime value={new Date(session.actualEndAt).getTime()} />
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    <FormattedDate value={new Date(session.actualEndAt).getTime()} format="short" />
                  </p>
                </>
              }
            />
          ) : (
            <EntityField
              label={t('sessions.view.endedAt')}
              icon={Calendar}
              value={<span className="text-muted-foreground text-sm">—</span>}
            />
          )}
        </div>

        <div className="grid grid-cols-2 gap-4">
          <EntityField
            label={t('sessions.table.columns.status')}
            value={<FormattedEnum enum={SessionStatus} value={session.status} />}
          />
          <EntityField
            label={t('sessions.table.columns.duration')}
            icon={Clock}
            value={<span className="text-sm font-medium">{getDuration()}</span>}
          />
        </div>
      </div>

      {playerData && (
        <EntitySection title={t('sessions.table.columns.client')}>
          <EntityListItem
            primaryText={
              [playerData.name, playerData.surname].filter(Boolean).join(' ') || playerData.id
            }
            secondaryText={<FormattedPhone value={playerData.phone} fallback={undefined} />}
            onClick={onPlayerClick}
          />
        </EntitySection>
      )}

      {devices.length > 0 ? (
        <EntitySection title={t('sessions.table.columns.devices')}>
          <div className="space-y-2">
            {devices.map((device, idx) => (
              <EntityListItem
                key={device.id || `device-${idx}`}
                primaryText={
                  <div className="flex items-center gap-2">
                    <Monitor size={16} className="text-muted-foreground" />
                    <span>{device.device?.name || device.deviceId}</span>
                  </div>
                }
                secondaryText={
                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Clock size={12} />
                      <FormattedTime value={new Date(device.plannedStartAt).getTime()} /> -{' '}
                      <FormattedTime value={new Date(device.plannedEndAt).getTime()} />
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {getTimeRangeDuration(device.plannedStartAt, device.plannedEndAt)}
                    </div>
                  </div>
                }
                onClick={() => onDeviceClick(device.deviceId)}
              />
            ))}
          </div>
        </EntitySection>
      ) : (
        <EntitySection title={t('sessions.table.columns.devices')}>
          <div className="text-sm text-muted-foreground">—</div>
        </EntitySection>
      )}

      {tariffs.length > 0 ? (
        <EntitySection title={t('sessions.table.columns.tariffs')}>
          <div className="space-y-2">
            {tariffs.map((tariff, idx) => (
              <EntityListItem
                key={tariff.id || `tariff-${idx}`}
                primaryText={tariff.playerTariff?.tariff?.name || tariff.playerTariffId}
                secondaryText={
                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Clock size={12} />
                      <FormattedTime value={new Date(tariff.plannedStartAt).getTime()} /> -{' '}
                      <FormattedTime value={new Date(tariff.plannedEndAt).getTime()} />
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {getTimeRangeDuration(tariff.plannedStartAt, tariff.plannedEndAt)}
                    </div>
                  </div>
                }
                onClick={() => onPlayerTariffClick(tariff.playerTariffId)}
              />
            ))}
          </div>
        </EntitySection>
      ) : (
        <EntitySection title={t('sessions.table.columns.tariffs')}>
          <div className="text-sm text-muted-foreground">—</div>
        </EntitySection>
      )}

      <EntityMetadata
        items={[
          { label: 'ID:', value: session.id },
          {
            label: t('sessions.view.createdAt'),
            value: <FormattedDateTime value={session.createdAt} />,
          },
        ]}
      />
    </div>
  );
};
