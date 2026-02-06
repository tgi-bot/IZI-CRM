import React, { useMemo, useState } from 'react';
import type { FC } from 'react';
import { Button, DataTable, type DataTableColumn } from '@/src/components';
import { Tag } from 'antd';
import { Archive, RotateCcw, Edit2, ArrowUp, ArrowDown } from 'lucide-react';
import type { PromoCode } from '../types';
import { FormattedDate, FormattedDateTime } from '@/src/components';

export interface PromoCodesTableProps {
  promoCodes: PromoCode[];
  inventoryView: 'active' | 'archive';
  onToggleArchive: (promoCodeId: string) => void;
  onEdit: (promoCode: PromoCode) => void;
  onRowClick?: (promoCode: PromoCode) => void;
}

type SortColumn = 'createdAt' | 'bonusAmount' | 'code' | 'usedCount';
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
  align?: 'left' | 'center' | 'right';
}> = ({ label, sortKey, sort, onSort, align }) => (
  <button
    type="button"
    className={`w-full flex items-center gap-1 cursor-pointer group transition-colors ${
      align === 'right' ? 'justify-end' : align === 'center' ? 'justify-center' : ''
    }`}
    onClick={() => onSort(sortKey)}
  >
    {label}
    <SortIcon column={sortKey} sort={sort} />
  </button>
);

/**
 * PromoCodesTable component
 * Displays promo codes in a table format
 */
export const PromoCodesTable: FC<PromoCodesTableProps> = ({
  promoCodes,
  inventoryView,
  onToggleArchive,
  onEdit,
  onRowClick,
}) => {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [sort, setSort] = useState<SortState>({
    column: 'createdAt',
    direction: 'desc',
  });

  const formatDateRange = (
    validFrom: number | null,
    validUntil: number | null
  ): React.ReactNode => {
    if (!validFrom && !validUntil) {
      return 'Без ограничений';
    }

    if (validFrom && validUntil) {
      return (
        <>
          <FormattedDate value={validFrom} format="short" /> —{' '}
          <FormattedDate value={validUntil} format="short" />
        </>
      );
    }

    if (validFrom) {
      return (
        <>
          С <FormattedDate value={validFrom} format="short" />
        </>
      );
    }

    if (validUntil) {
      return (
        <>
          До <FormattedDate value={validUntil} format="short" />
        </>
      );
    }

    return '—';
  };

  const formatClubs = (clubIds: string[] | null): string => {
    if (!clubIds) {
      return 'Во всех клубах';
    }

    if (clubIds.length === 0) {
      return '—';
    }

    if (clubIds.length === 1) {
      return `Клуб ${clubIds[0]}`;
    }

    return `${clubIds.length} клубов`;
  };

  const formatUsage = (usedCount: number, maxUses: number | null): string => {
    if (maxUses === null) {
      return `${usedCount} / ∞`;
    }

    return `${usedCount} / ${maxUses}`;
  };

  // Computed поле: активен если не архив и даты подходят
  const computeIsActive = (promoCode: PromoCode): boolean => {
    if (promoCode.isArchived) {
      return false;
    }

    const now = Date.now();
    const validFrom = promoCode.validFrom ?? null;
    const validUntil = promoCode.validUntil ?? null;

    if (validFrom && now < validFrom) {
      return false; // Еще не начался
    }

    if (validUntil && now > validUntil) {
      return false; // Уже закончился
    }

    return true;
  };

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

  const sortedPromoCodes = useMemo(() => {
    const sorted = [...promoCodes];

    sorted.sort((a, b) => {
      let aVal: string | number;
      let bVal: string | number;

      if (sort.column === 'createdAt') {
        aVal = a.createdAt;
        bVal = b.createdAt;
      } else if (sort.column === 'bonusAmount') {
        aVal = a.bonusAmount;
        bVal = b.bonusAmount;
      } else if (sort.column === 'usedCount') {
        aVal = a.usedCount;
        bVal = b.usedCount;
      } else {
        // code
        aVal = a.code.toLowerCase();
        bVal = b.code.toLowerCase();
      }

      if (aVal < bVal) return sort.direction === 'asc' ? -1 : 1;
      if (aVal > bVal) return sort.direction === 'asc' ? 1 : -1;

      return 0;
    });

    return sorted;
  }, [promoCodes, sort]);

  const paginatedData = sortedPromoCodes.slice((page - 1) * pageSize, page * pageSize);

  const columns: DataTableColumn<PromoCode>[] = [
    {
      key: 'createdAt',
      label: (
        <SortableHeader label="Дата создания" sortKey="createdAt" sort={sort} onSort={handleSort} />
      ),
      width: '160px',
      render: (_value, promoCode) => <FormattedDateTime value={promoCode.createdAt} />,
    },
    {
      key: 'isActive',
      label: 'Активен',
      width: '100px',
      render: (_value, promoCode) => {
        const isActive = computeIsActive(promoCode);

        return (
          <Tag variant={isActive ? undefined : 'outlined'} className="text-xs">
            {isActive ? 'Да' : 'Нет'}
          </Tag>
        );
      },
    },
    {
      key: 'code',
      label: <SortableHeader label="Код" sortKey="code" sort={sort} onSort={handleSort} />,
      width: '150px',
      render: (_value, promoCode) => (
        <span className="font-mono font-semibold">{promoCode.code}</span>
      ),
    },
    {
      key: 'bonusAmount',
      label: (
        <SortableHeader
          label="Размер бонусов"
          sortKey="bonusAmount"
          sort={sort}
          onSort={handleSort}
          align="right"
        />
      ),
      width: '140px',
      align: 'right',
      render: (_value, promoCode) => `${promoCode.bonusAmount.toLocaleString('ru-RU')} ₽`,
    },
    {
      key: 'clubs',
      label: 'Доступно в клубах',
      width: '180px',
      render: (_value, promoCode) => formatClubs(promoCode.clubIds),
    },
    {
      key: 'validity',
      label: 'Доступно в рамках дат',
      width: '220px',
      render: (_value, promoCode) => formatDateRange(promoCode.validFrom, promoCode.validUntil),
    },
    {
      key: 'usage',
      label: (
        <SortableHeader
          label="Использовано / Максимум"
          sortKey="usedCount"
          sort={sort}
          onSort={handleSort}
          align="right"
        />
      ),
      width: '180px',
      align: 'right',
      render: (_value, promoCode) => formatUsage(promoCode.usedCount, promoCode.maxUses),
    },
    {
      key: 'actions',
      label: '',
      width: '140px',
      align: 'right',
      render: (_value, promoCode) => (
        <div className="flex items-center justify-end gap-1">
          <Button
            variant="ghost"
            size="icon"
            onClick={(e) => {
              e.stopPropagation();
              onEdit(promoCode);
            }}
            className="h-8 w-8"
            title="Редактировать"
          >
            <Edit2 size={14} />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={(e) => {
              e.stopPropagation();
              onToggleArchive(promoCode.id);
            }}
            className="h-8 w-8"
            title={inventoryView === 'active' ? 'Архивировать' : 'Разархивировать'}
          >
            {inventoryView === 'active' ? <Archive size={14} /> : <RotateCcw size={14} />}
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="flex flex-col min-h-0 flex-1">
      <DataTable<PromoCode>
        columns={columns}
        data={paginatedData}
        loading={false}
        totalCount={sortedPromoCodes.length}
        page={page}
        pageSize={pageSize}
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
        hidePagination={sortedPromoCodes.length <= 20}
        onRowClick={onRowClick}
        emptyTitle="Нет промокодов"
        emptyDescription="Создайте первый промокод, чтобы начать работу"
        pageSizeOptions={[20, 50, 100]}
        containerClassName="flex-1 min-h-0"
      />
    </div>
  );
};
