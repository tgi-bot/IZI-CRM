import React, { useMemo, useState } from 'react';
import type { FC } from 'react';
import { Button, DataTable, type DataTableColumn } from '@/src/components';
import { User as UserIcon, Building2, ExternalLink, ArrowUp, ArrowDown } from 'lucide-react';
import type { MockAuditLog } from '../mocks';

interface AuditLogTableProps {
  auditLogs: MockAuditLog[];
  loading?: boolean;
  error?: Error | null;
  totalCount: number;
  page: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
  onAuditLogClick: (auditLog: MockAuditLog) => void;
}

// Legacy interface for RolesHub compatibility
export interface LegacyAuditLogTableProps {
  data: Array<{
    id: number;
    createdAt: string;
    user: { name: string; email: string } | null;
    operationDisplayName: string;
    clubName: string | null;
    status: 'success' | 'error';
    hasDetails: boolean;
  }>;
  sort: { column: string; direction: 'asc' | 'desc' };
  onSort: (column: string) => void;
  onViewDetails: (log: { id: number }) => void;
  isLoading?: boolean;
}

type SortColumn =
  | keyof Pick<MockAuditLog, 'createdAt' | 'operationDisplayName' | 'clubName'>
  | 'user';
type SortDirection = 'asc' | 'desc';

interface SortState {
  column: SortColumn;
  direction: SortDirection;
}

const SortIcon: FC<{ column: SortColumn; sort: SortState }> = ({ column, sort }) => {
  if (sort.column !== column) {
    return (
      <div className="w-3 h-3 opacity-0 group-hover:opacity-40 transition-opacity text-muted-foreground">
        <ArrowUp size={11} />
      </div>
    );
  }

  return sort.direction === 'asc' ? (
    <ArrowUp size={11} className="text-primary" />
  ) : (
    <ArrowDown size={11} className="text-primary" />
  );
};

const SortableHeader: FC<{
  label: string;
  sortKey: SortColumn;
  sort: SortState;
  onSort: (column: SortColumn) => void;
}> = ({ label, sortKey, sort, onSort }) => (
  <button
    type="button"
    className="w-full flex items-center gap-1 cursor-pointer group transition-colors"
    onClick={() => onSort(sortKey)}
  >
    {label}
    <SortIcon column={sortKey} sort={sort} />
  </button>
);

export const AuditLogTableView: FC<AuditLogTableProps> = ({
  auditLogs,
  loading = false,
  error = null,
  totalCount,
  page,
  pageSize,
  onPageChange,
  onPageSizeChange,
  onAuditLogClick,
}) => {
  type AuditLogRow = MockAuditLog & Record<string, unknown>;

  const [sort, setSort] = useState<SortState>({
    column: 'createdAt',
    direction: 'desc',
  });

  const handleSort = (column: SortColumn) => {
    setSort((prev) => {
      if (prev.column === column) {
        return {
          ...prev,
          direction: prev.direction === 'asc' ? 'desc' : 'asc',
        };
      }

      return { column, direction: 'desc' };
    });
  };

  const sortedLogs = useMemo(() => {
    const sorted = [...auditLogs];

    sorted.sort((a, b) => {
      let aVal: string | number | undefined;
      let bVal: string | number | undefined;

      if (sort.column === 'user') {
        aVal = a.user?.name || '';
        bVal = b.user?.name || '';
      } else {
        aVal = a[sort.column];
        bVal = b[sort.column];
      }

      if (aVal < bVal) return sort.direction === 'asc' ? -1 : 1;
      if (aVal > bVal) return sort.direction === 'asc' ? 1 : -1;

      return 0;
    });

    return sorted;
  }, [auditLogs, sort]);

  const columns: DataTableColumn<AuditLogRow>[] = [
    {
      key: 'createdAt',
      label: (
        <SortableHeader label="Дата и время" sortKey="createdAt" sort={sort} onSort={handleSort} />
      ),
      width: '200px',
      render: (_value, log) => (
        <span
          className={`text-xs text-foreground pl-1 whitespace-nowrap relative ${
            log.status === 'success'
              ? 'before:absolute before:left-0 before:top-0 before:bottom-0 before:w-0.5 before:bg-green-500'
              : 'before:absolute before:left-0 before:top-0 before:bottom-0 before:w-0.5 before:bg-red-500'
          }`}
        >
          {log.createdAt}
        </span>
      ),
    },
    {
      key: 'user',
      label: <SortableHeader label="Пользователь" sortKey="user" sort={sort} onSort={handleSort} />,
      width: '240px',
      render: (_value, log) =>
        log.user ? (
          <div className="flex items-center gap-2">
            <UserIcon size={14} className="text-muted-foreground" />
            <div className="flex flex-col">
              <span className="text-xs font-medium text-foreground">{log.user.name}</span>
              <span className="text-[10px] text-muted-foreground">{log.user.email}</span>
            </div>
          </div>
        ) : (
          <span className="text-xs italic text-muted-foreground">Система</span>
        ),
    },
    {
      key: 'operationDisplayName',
      label: (
        <SortableHeader
          label="Операция"
          sortKey="operationDisplayName"
          sort={sort}
          onSort={handleSort}
        />
      ),
      render: (_value, log) => (
        <span className="text-xs text-foreground">{log.operationDisplayName}</span>
      ),
    },
    {
      key: 'clubName',
      label: <SortableHeader label="Клуб" sortKey="clubName" sort={sort} onSort={handleSort} />,
      width: '220px',
      render: (_value, log) =>
        log.clubName ? (
          <div className="flex items-center gap-1.5">
            <Building2 size={12} className="text-muted-foreground" />
            <span className="text-xs text-muted-foreground">{log.clubName}</span>
          </div>
        ) : (
          <span className="text-xs italic text-muted-foreground">—</span>
        ),
    },
    {
      key: 'actions',
      label: <span className="w-full block text-right">Действия</span>,
      width: '120px',
      align: 'right',
      render: (_value, log) =>
        log.hasDetails ? (
          <Button
            size="icon"
            variant="ghost"
            className="h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity"
            onClick={(e) => {
              e.stopPropagation();
              onAuditLogClick(log);
            }}
          >
            <ExternalLink size={14} />
          </Button>
        ) : null,
    },
  ];

  return (
    <DataTable
      columns={columns}
      data={sortedLogs as AuditLogRow[]}
      loading={loading}
      error={error}
      totalCount={totalCount}
      page={page}
      pageSize={pageSize}
      onPageChange={onPageChange}
      onPageSizeChange={onPageSizeChange}
      onRowClick={onAuditLogClick as (row: AuditLogRow) => void}
      errorMessage="Ошибка загрузки записей журнала"
      emptyMessage="Записи не найдены"
      containerClassName="max-h-[calc(100vh-300px)]"
    />
  );
};
