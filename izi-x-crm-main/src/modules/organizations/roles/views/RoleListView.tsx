import type { ReactNode } from 'react';
import { useIntl } from 'react-intl';
import { ShieldCheck } from 'lucide-react';
import { SystemUserRole, type RoleFieldsFragment } from '@graphql/generated/graphql';
import type { MessageKey } from '@/src/generated/messages';
import {
  DataTable,
  type DataTableColumn,
  type DataTableAction,
  formatEnumLabel,
} from '@/src/components';
import { Tag } from 'antd';
import { usePermissions } from '@/src/pages/crm/hooks';

export interface RoleListViewProps {
  roles: RoleFieldsFragment[];
  totalCount: number | undefined;
  loading: boolean;
  page: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
  onRowClick?: (role: RoleFieldsFragment) => void;
  onRowView: (role: RoleFieldsFragment) => void;
  onRowEdit: (role: RoleFieldsFragment) => void;
  onRowDelete: (role: RoleFieldsFragment) => void;
}
export function RoleListView(props: RoleListViewProps): ReactNode {
  const intl = useIntl();
  const t = (id: MessageKey) => intl.formatMessage({ id });
  const { fullAccess: canDelete } = usePermissions();

  const columns: DataTableColumn<RoleFieldsFragment>[] = [
    {
      key: 'name',
      label: t('table.columns.role'),
      width: '240px',
      render: (_value, row) => {
        const roleName =
          row.name || formatEnumLabel(intl, SystemUserRole, row.code, t('roles.system.unnamed'));

        return (
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-muted-foreground" />
            <span className="font-medium">{roleName}</span>
          </div>
        );
      },
    },
    {
      key: 'type',
      label: t('table.columns.type'),
      width: '140px',
      render: (_value, row) => {
        const isSystem = !!row.code;

        return (
          <Tag variant={isSystem ? 'outlined' : undefined} className="text-xs">
            {isSystem ? t('table.badges.system') : t('table.badges.organization')}
          </Tag>
        );
      },
    },
    {
      key: 'fullAccess',
      label: t('table.columns.fullAccess'),
      type: 'boolean',
      width: '140px',
    },
    {
      key: 'permissionsCount',
      label: t('table.columns.permissions'),
      type: 'number',
      width: '140px',
      render: (_value, row) =>
        (row.orgPermissions?.length ?? 0) + (row.clubPermissions?.length ?? 0),
    },
    {
      key: 'updatedAt',
      label: t('table.columns.updatedAt'),
      type: 'datetime',
      width: '220px',
    },
  ];

  const actions: DataTableAction<RoleFieldsFragment>[] = [
    {
      type: 'delete',
      onClick: props.onRowDelete,
      label: t('dataTable.actions.delete'),
      visible: (row) => !row.code && canDelete,
    },
  ];

  return (
    <DataTable
      columns={columns}
      data={props.roles}
      loading={props.loading}
      totalCount={props.totalCount}
      page={props.page}
      pageSize={props.pageSize}
      onPageChange={props.onPageChange}
      onPageSizeChange={props.onPageSizeChange}
      onRowClick={props.onRowClick}
      actions={actions}
      actionsMode="dropdown"
      emptyTitle={t('table.emptyTitle')}
      emptyDescription={t('table.emptyDescription')}
      pageSizeOptions={[20, 50, 100]}
      containerClassName="flex-1 min-h-0"
    />
  );
}
