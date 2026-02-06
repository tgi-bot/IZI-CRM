import * as React from 'react';
import type { ReactNode } from 'react';
import { useIntl } from 'react-intl';
import { Loader2, RotateCcw, Trash2 } from 'lucide-react';
import type { OrganizationUserStatus, UserFieldsFragment } from '@graphql/generated/graphql';
import { OrganizationUserStatus as OrganizationUserStatusEnum } from '@graphql/generated/graphql';
import { Button, DataTable, type DataTableColumn } from '@/src/components';
import { Tag } from 'antd';
import type { MessageKey } from '@/src/generated/messages';

export interface UsersTableViewProps {
  users: UserFieldsFragment[];
  totalCount: number | undefined;
  loading: boolean;
  page: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
  onRowClick?: (user: UserFieldsFragment) => void;
  onEdit: (user: UserFieldsFragment) => void;
  onDelete: (user: UserFieldsFragment) => void;
  onResendInvitation?: (user: UserFieldsFragment) => void;
  resendingUserId?: string | null;
}
export function UsersTableView(props: UsersTableViewProps): ReactNode {
  const intl = useIntl();
  const t = (id: MessageKey) => intl.formatMessage({ id });

  const getStatus = (user: UserFieldsFragment): OrganizationUserStatus => {
    const isPending = (user.roles ?? []).some((r) => !r.confirmedAt);

    return isPending ? OrganizationUserStatusEnum.Pending : OrganizationUserStatusEnum.Confirmed;
  };

  const getStatusLabel = (status: OrganizationUserStatus): string => {
    return status === OrganizationUserStatusEnum.Pending
      ? t('users.table.status.pending')
      : t('users.table.status.confirmed');
  };

  const columns: DataTableColumn<UserFieldsFragment>[] = [
    {
      key: 'user.email',
      label: t('users.table.columns.email'),
      width: '260px',
      render: (_value, row) => row.user.email,
    },
    {
      key: 'user.name',
      label: t('users.table.columns.name'),
      width: '220px',
      render: (_value, row) => row.user.name || '—',
    },
    {
      key: 'status',
      label: t('users.table.columns.status'),
      width: '140px',
      render: (_value, row) => {
        const status = getStatus(row);
        const isPending = status === OrganizationUserStatusEnum.Pending;

        return (
          <Tag
            variant={isPending ? undefined : 'outlined'}
            color={isPending ? undefined : 'success'}
            className="text-xs"
          >
            {getStatusLabel(status)}
          </Tag>
        );
      },
    },
    {
      key: 'rolesCount',
      label: t('users.table.columns.rolesCount'),
      type: 'number',
      width: '90px',
      render: (_value, row) => row.roles?.length ?? 0,
    },
    {
      key: 'clubsCount',
      label: t('users.table.columns.clubsCount'),
      type: 'number',
      width: '90px',
      render: (_value, row) => {
        const clubIds = new Set<string>();

        (row.roles ?? []).forEach((r) => (r.clubIds ?? []).forEach((id) => clubIds.add(id)));

        return clubIds.size;
      },
    },
    {
      key: 'actions',
      label: '',
      width: '120px',
      align: 'right',
      render: (_value, row) => {
        const status = getStatus(row);
        const isPending = status === OrganizationUserStatusEnum.Pending;
        const showResend = isPending && props.onResendInvitation;

        const isResending = props.resendingUserId === row.userId;

        return (
          <div className="flex items-center justify-end gap-1">
            {showResend && (
              <Button
                variant="ghost"
                size="icon"
                onClick={(e) => {
                  e.stopPropagation();
                  props.onResendInvitation?.(row);
                }}
                className="h-8 w-8"
                title={t('users.table.actions.resendInvite')}
                disabled={isResending}
              >
                {isResending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <RotateCcw className="h-4 w-4" />
                )}
              </Button>
            )}
            <Button
              variant="ghost"
              size="icon"
              onClick={(e) => {
                e.stopPropagation();
                props.onDelete(row);
              }}
              className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10"
              title={t('users.table.actions.delete')}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        );
      },
    },
  ];

  return (
    <DataTable
      columns={columns}
      data={props.users}
      loading={props.loading}
      totalCount={props.totalCount}
      page={props.page}
      pageSize={props.pageSize}
      onPageChange={props.onPageChange}
      onPageSizeChange={props.onPageSizeChange}
      onRowClick={props.onRowClick}
      emptyTitle={t('users.table.emptyTitle')}
      emptyDescription={t('users.table.emptyDescription')}
      pageSizeOptions={[20, 50, 100]}
      containerClassName="flex-1 min-h-0"
    />
  );
}
