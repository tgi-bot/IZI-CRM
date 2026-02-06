import React from 'react';
import type { ReactNode } from 'react';
import { useIntl } from 'react-intl';
import {
  User,
  Calendar,
  Coins,
  Gift,
  Clock,
  Wallet,
  Archive,
  RotateCcw,
  Loader2,
} from 'lucide-react';
import { Tag, Checkbox } from 'antd';
import type { ClubPlayerListFieldsFragment } from '@graphql/generated/graphql';
import { useFragment as getFragmentData } from '@graphql/generated/fragment-masking';
import {
  DataTable,
  type DataTableColumn,
  Button,
  FormattedDate,
  FormattedPhone,
  FormattedPlayerName,
  FormattedTimeMinutes,
} from '@/src/components';
import type { MessageKey } from '@/src/generated/messages';
import { useCurrencyConverters } from '@/src/pages/crm/hooks';
import {
  PlayerFieldsFragmentDoc,
  PlayerGroupFieldsForPlayersFragmentDoc,
} from '@graphql/generated/graphql';

export interface PlayersListViewProps {
  players: ClubPlayerListFieldsFragment[];
  totalCount: number | undefined;
  loading: boolean;
  page: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
  onRowClick?: (player: ClubPlayerListFieldsFragment) => void;
  selectedPlayerIds?: string[];
  onSelectionChange?: (playerIds: string[]) => void;
  onToggleArchive?: (player: ClubPlayerListFieldsFragment) => void;
  archivingPlayerId?: string | null;
  inventoryView?: 'active' | 'archive';
  hasActiveFilters?: boolean;
}
export function PlayersListView(props: PlayersListViewProps): ReactNode {
  const intl = useIntl();
  const { formatMinor, formatMajor } = useCurrencyConverters();
  const formatAmount = (value: Parameters<typeof formatMinor>[0] | number): string =>
    typeof value === 'number' ? formatMajor(value) : formatMinor(value);
  const t = (id: MessageKey) => intl.formatMessage({ id });
  const selectedPlayerIds = props.selectedPlayerIds || [];
  const onSelectionChange = props.onSelectionChange;
  const handleSelectAll = (checked: boolean) => {
    if (!onSelectionChange) return;
    if (checked) {
      onSelectionChange(props.players.map((p) => p.playerId));
    } else {
      onSelectionChange([]);
    }
  };

  const handleSelectRow = (playerId: string, checked: boolean) => {
    if (!onSelectionChange) return;
    if (checked) {
      onSelectionChange([...selectedPlayerIds, playerId]);
    } else {
      onSelectionChange(selectedPlayerIds.filter((id) => id !== playerId));
    }
  };

  const allSelected = props.players.length > 0 && selectedPlayerIds.length === props.players.length;
  const someSelected =
    selectedPlayerIds.length > 0 && selectedPlayerIds.length < props.players.length;
  const columns: DataTableColumn<ClubPlayerListFieldsFragment>[] = [
    ...(onSelectionChange
      ? [
          {
            key: 'select',
            label: (
              <Checkbox
                checked={allSelected}
                indeterminate={someSelected}
                onChange={(e) => handleSelectAll(e.target.checked)}
                onClick={(e) => e.stopPropagation()}
              />
            ),
            width: '50px',
            render: (_value: unknown, row: ClubPlayerListFieldsFragment) => (
              <Checkbox
                checked={selectedPlayerIds.includes(row.playerId)}
                onChange={(e) => {
                  e.stopPropagation();
                  handleSelectRow(row.playerId, e.target.checked);
                }}
                onClick={(e) => e.stopPropagation()}
              />
            ),
          },
        ]
      : []),
    {
      key: 'player',
      label: t('players.table.columns.player'),
      width: '220px',
      render: (_value: unknown, row: ClubPlayerListFieldsFragment) => {
        const playerData = getFragmentData(PlayerFieldsFragmentDoc, row.player);

        return (
          <div className="flex items-center gap-1.5">
            <User size={14} className="text-muted-foreground" />
            <span className="text-sm">
              <FormattedPlayerName
                name={playerData.name}
                surname={playerData.surname}
                fallback={
                  <FormattedPhone
                    value={playerData.phone ?? undefined}
                    fallback={playerData.email || playerData.id}
                  />
                }
              />
            </span>
          </div>
        );
      },
    },
    {
      key: 'contacts',
      label: t('players.table.columns.contacts'),
      width: '200px',
      render: (_value: unknown, row: ClubPlayerListFieldsFragment) => {
        const playerData = getFragmentData(PlayerFieldsFragmentDoc, row.player);
        const hasPhone = Boolean(playerData.phone);
        const email = playerData.email || null;

        if (!hasPhone && !email) {
          return <span className="text-sm text-muted-foreground">—</span>;
        }

        return (
          <div className="flex flex-col gap-0.5">
            {hasPhone && (
              <span className="text-sm">
                <FormattedPhone value={playerData.phone ?? undefined} />
              </span>
            )}
            {email && <span className="text-xs text-muted-foreground">{email}</span>}
          </div>
        );
      },
    },
    {
      key: 'groups',
      label: t('players.table.columns.groups'),
      width: '200px',
      render: (_value: unknown, row: ClubPlayerListFieldsFragment) => {
        if (!row.groups || row.groups.length === 0) {
          return <span className="text-sm text-muted-foreground">—</span>;
        }

        return (
          <div className="flex flex-wrap gap-1">
            {row.groups.map((group) => {
              const groupData = getFragmentData(PlayerGroupFieldsForPlayersFragmentDoc, group);

              return (
                <Tag key={groupData.id} variant="outlined" className="text-xs">
                  {groupData.name}
                </Tag>
              );
            })}
          </div>
        );
      },
    },
    {
      key: 'createdAt',
      label: t('players.table.columns.registeredAt'),
      type: 'datetime',
      width: '180px',
      render: (_value: unknown, row: ClubPlayerListFieldsFragment) => {
        const timestamp = new Date(row.createdAt).getTime();

        return (
          <div className="flex items-center gap-1.5 text-muted-foreground">
            <Calendar size={14} />
            <span className="text-sm">
              <FormattedDate value={timestamp} format="short" />
            </span>
          </div>
        );
      },
    },
    {
      key: 'gamingBalance',
      label: t('players.table.columns.gamingBalance'),
      width: '180px',
      render: (_value: unknown, row: ClubPlayerListFieldsFragment) => {
        return (
          <div className="flex items-center gap-1.5 font-medium">
            <Coins size={14} className="text-muted-foreground" />
            <span className="text-sm">{formatAmount(row.gamingBalance)}</span>
          </div>
        );
      },
    },
    {
      key: 'bonusBalance',
      label: t('players.table.columns.bonusBalance'),
      width: '180px',
      render: (_value: unknown, row: ClubPlayerListFieldsFragment) => {
        return (
          <div className="flex items-center gap-1.5 font-medium">
            <Gift size={14} className="text-muted-foreground" />
            <span className="text-sm">{formatAmount(row.bonusBalance)}</span>
          </div>
        );
      },
    },
    {
      key: 'totalPlayTimeMinutes',
      label: t('players.table.columns.totalPlayTime'),
      width: '180px',
      render: (_value: unknown, row: ClubPlayerListFieldsFragment) => {
        const minutes = row.totalPlayTimeMinutes;

        if (minutes === 0) {
          return <span className="text-sm text-muted-foreground">—</span>;
        }

        return (
          <div className="flex items-center gap-1.5 text-muted-foreground">
            <Clock size={14} />
            <span className="text-sm">
              <FormattedTimeMinutes value={minutes} />
            </span>
          </div>
        );
      },
    },
    {
      key: 'totalSpent',
      label: t('players.table.columns.totalSpent'),
      width: '150px',
      render: (_value: unknown, row: ClubPlayerListFieldsFragment) => {
        return (
          <div className="flex items-center gap-1.5 font-medium">
            <Wallet size={14} className="text-muted-foreground" />
            <span className="text-sm">{formatAmount(row.totalSpent)}</span>
          </div>
        );
      },
    },
    {
      key: 'lastVisitAt',
      label: t('players.table.columns.lastVisitAt'),
      type: 'datetime',
      width: '180px',
      render: (_value: unknown, row: ClubPlayerListFieldsFragment) => {
        if (!row.lastVisitAt) {
          return <span className="text-sm text-muted-foreground">—</span>;
        }

        const timestamp = new Date(row.lastVisitAt).getTime();

        return (
          <div className="flex items-center gap-1.5 text-muted-foreground">
            <Calendar size={14} />
            <span className="text-sm">
              <FormattedDate value={timestamp} format="short" />
            </span>
          </div>
        );
      },
    },
    ...(props.onToggleArchive
      ? [
          {
            key: 'actions',
            label: '',
            width: '80px',
            align: 'right' as const,
            render: (_value: unknown, row: ClubPlayerListFieldsFragment) => {
              const isArchiving = props.archivingPlayerId === row.playerId;
              const isArchived = props.inventoryView === 'archive';

              return (
                <div className="flex items-center justify-end gap-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={(e) => {
                      e.stopPropagation();
                      props.onToggleArchive?.(row);
                    }}
                    disabled={isArchiving}
                    className="h-8 w-8"
                    title={
                      isArchived
                        ? t('players.table.actions.restore')
                        : t('players.table.actions.archive')
                    }
                  >
                    {isArchiving ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : isArchived ? (
                      <RotateCcw className="h-4 w-4" />
                    ) : (
                      <Archive className="h-4 w-4" />
                    )}
                  </Button>
                </div>
              );
            },
          },
        ]
      : []),
  ];

  return (
    <DataTable
      columns={columns}
      data={props.players}
      loading={props.loading}
      totalCount={props.totalCount}
      page={props.page}
      pageSize={props.pageSize}
      onPageChange={props.onPageChange}
      onPageSizeChange={props.onPageSizeChange}
      onRowClick={props.onRowClick}
      emptyTitle={t('players.table.emptyTitle')}
      emptyDescription={
        props.hasActiveFilters
          ? t('players.table.emptyDescriptionWithFilters')
          : t('players.table.emptyDescription')
      }
      pageSizeOptions={[20, 50, 100]}
      containerClassName="flex-1 min-h-0"
    />
  );
}
