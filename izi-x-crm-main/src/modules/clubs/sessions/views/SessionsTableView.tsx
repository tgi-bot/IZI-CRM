import React, { useMemo } from 'react';
import type { FC, ReactNode } from 'react';
import { useIntl } from 'react-intl';
import { Tag } from 'antd';
import { DataTable, type DataTableColumn } from '@/src/components';
import { Clock, Ticket, User } from 'lucide-react';
import type { SessionFieldsFragment } from '@graphql/generated/graphql';
import {
  SessionDeviceFieldsFragmentDoc,
  SessionPlayerFieldsFragmentDoc,
  SessionPlayerTariffFieldsFragmentDoc,
  SessionStatus,
  DeviceType,
} from '@graphql/generated/graphql';
import type { MessageKey } from '@/src/generated/messages';
import { getSessionDurationSeconds } from '../utils/getSessionDuration';
import { useFragment as getFragmentData } from '@graphql/generated/fragment-masking';
import { ItemsList } from './SessionsTableItemsList';
import { DevicesList } from './SessionsTableDevicesList';
import {
  FormattedDate,
  FormattedDuration,
  FormattedDurationWithSeconds,
  FormattedPhone,
  FormattedPlayerName,
  FormattedTime,
  SESSION_STATUS_META,
} from '@/src/components';

interface SessionsTableProps {
  sessions: SessionFieldsFragment[];
  totalCount: number | undefined;
  loading: boolean;
  page: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
  onSessionClick: (session: SessionFieldsFragment) => void;
  currentTimeMs?: number;
  hasActiveFilters?: boolean;
}

export const SessionsTableView: FC<SessionsTableProps> = ({
  sessions,
  totalCount,
  loading,
  page,
  pageSize,
  onPageChange,
  onPageSizeChange,
  onSessionClick,
  currentTimeMs,
  hasActiveFilters = false,
}) => {
  const intl = useIntl();
  const t = (id: MessageKey, values?: Record<string, string | number>) =>
    intl.formatMessage({ id }, values);

  const columns: DataTableColumn<SessionFieldsFragment>[] = useMemo(() => {
    const formatSessionDuration = (session: SessionFieldsFragment): string | ReactNode => {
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

      if (
        (session.status === SessionStatus.Active || session.status === SessionStatus.Started) &&
        currentTimeMs
      ) {
        return (
          <span className="font-mono text-emerald-500">
            <FormattedDurationWithSeconds value={seconds} />
          </span>
        );
      }

      return <FormattedDuration value={seconds} />;
    };

    return [
      {
        key: 'scheduledStartAt',
        label: t('sessions.table.columns.scheduledStartAt'),
        width: '200px',
        render: (_value, session) => (
          <div className="flex flex-col">
            <div className="flex items-center gap-1.5 font-medium">
              <Clock size={14} className="text-muted-foreground" />
              <FormattedTime value={session.plannedStartAt} />
            </div>
            <div className="text-xs text-muted-foreground mt-0.5">
              <FormattedDate value={session.plannedStartAt} format="short" />
            </div>
          </div>
        ),
      },
      {
        key: 'client',
        label: t('sessions.table.columns.client'),
        width: '220px',
        render: (_value, session) => {
          const playerData = session.player
            ? getFragmentData(SessionPlayerFieldsFragmentDoc, session.player)
            : null;

          if (!playerData) {
            return (
              <span className="text-muted-foreground text-sm">{t('sessions.table.guest')}</span>
            );
          }

          const hasName = Boolean(playerData.name || playerData.surname);
          const hasPhone = Boolean(playerData.phone);

          if (!hasName && !hasPhone) {
            return (
              <span className="text-muted-foreground text-sm">{t('sessions.table.guest')}</span>
            );
          }

          return (
            <div className="flex items-center gap-1.5">
              <User size={14} className="text-muted-foreground" />
              <div className="flex flex-col">
                <span className="font-medium text-sm">
                  <FormattedPlayerName
                    name={playerData.name}
                    surname={playerData.surname}
                    fallback={
                      <FormattedPhone
                        value={playerData.phone ?? undefined}
                        fallback={t('sessions.table.guest')}
                      />
                    }
                  />
                </span>
                {hasName && hasPhone && (
                  <span className="text-xs text-muted-foreground">
                    <FormattedPhone value={playerData.phone ?? undefined} />
                  </span>
                )}
              </div>
            </div>
          );
        },
      },
      {
        key: 'devices',
        label: t('sessions.table.columns.devices'),
        width: '300px',
        render: (_value, session) => {
          const devices = session.sessionDevices.map((raw) => {
            const d = getFragmentData(SessionDeviceFieldsFragmentDoc, raw);

            return {
              id: d.id,
              deviceId: d.deviceId,
              device: d.device
                ? {
                    id: d.device.id,
                    name: d.device.name,
                    type: d.device.type as DeviceType | null,
                  }
                : null,
            };
          });

          return (
            <DevicesList
              devices={devices}
              showMoreText={(count) => t('sessions.actions.showMore', { count })}
              hideText={t('sessions.actions.hide')}
            />
          );
        },
      },
      {
        key: 'tariffs',
        label: t('sessions.table.columns.tariffs'),
        width: '200px',
        render: (_value, session) => {
          const tariffs = session.sessionPlayerTariffs.map((raw) => {
            const t = getFragmentData(SessionPlayerTariffFieldsFragmentDoc, raw);

            return {
              id: t.id,
              name: t.playerTariff?.tariff?.name || t.playerTariffId,
            };
          });

          return (
            <ItemsList
              items={tariffs}
              maxVisible={1}
              icon={<Ticket size={12} />}
              showMoreText={(count) => t('sessions.actions.showMore', { count })}
              hideText={t('sessions.actions.hide')}
            />
          );
        },
      },
      {
        key: 'duration',
        label: t('sessions.table.columns.duration'),
        width: '150px',
        render: (_value, session) => (
          <div className="flex items-center gap-1.5 text-sm font-medium">
            <Clock size={12} className="text-muted-foreground" />
            {formatSessionDuration(session)}
          </div>
        ),
      },
      {
        key: 'status',
        label: t('sessions.table.columns.status'),
        width: '150px',
        render: (_value, session) => {
          const statusMeta = SESSION_STATUS_META[session.status];
          const StatusIcon = statusMeta.icon;

          return (
            <Tag variant="outlined" className={statusMeta.className}>
              <StatusIcon size={12} className="mr-1" />
              {t(statusMeta.labelKey)}
            </Tag>
          );
        },
      },
    ];
  }, [t, currentTimeMs, intl]);

  return (
    <DataTable
      columns={columns}
      data={sessions}
      loading={loading}
      totalCount={totalCount}
      page={page}
      pageSize={pageSize}
      onPageChange={onPageChange}
      onPageSizeChange={onPageSizeChange}
      onRowClick={onSessionClick}
      emptyTitle={t('sessions.table.emptyTitle')}
      emptyDescription={
        hasActiveFilters
          ? t('sessions.table.emptyDescriptionWithFilters')
          : t('sessions.table.emptyDescription')
      }
      pageSizeOptions={[20, 50, 100]}
      containerClassName="flex-1 min-h-0"
    />
  );
};
