import React, { useMemo, useState } from 'react';
import type { FC } from 'react';
import { DataTable, type DataTableColumn } from '@/src/components';
import { ArrowUp, ArrowDown } from 'lucide-react';
import type { PromoCodeActivation } from '../types';
import { useNavStack } from '@/src/core';
import { EntityType } from '@/src/core';
import { FormattedDateTime } from '@/src/components';

export interface PromoCodeActivationsTableProps {
  activations: PromoCodeActivation[];
}

type SortColumn = 'activatedAt';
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
 * PromoCodeActivationsTable component
 * Displays promo code activations log in a table format with totals
 */
export const PromoCodeActivationsTable: FC<PromoCodeActivationsTableProps> = ({ activations }) => {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(200);
  const [sort, setSort] = useState<SortState>({
    column: 'activatedAt',
    direction: 'desc',
  });
  const { push } = useNavStack();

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

  const sortedActivations = useMemo(() => {
    const sorted = [...activations];

    sorted.sort((a, b) => {
      const aVal = a.activatedAt;
      const bVal = b.activatedAt;

      if (aVal < bVal) return sort.direction === 'asc' ? -1 : 1;
      if (aVal > bVal) return sort.direction === 'asc' ? 1 : -1;

      return 0;
    });

    return sorted;
  }, [activations, sort]);

  // Вычисляем totals для всех данных
  const totals = useMemo(() => {
    const count = sortedActivations.length;
    const sumAmount = sortedActivations.reduce(
      (sum, activation) => sum + activation.bonusAmount,
      0
    );

    return { count, sumAmount };
  }, [sortedActivations]);

  const paginatedData = sortedActivations.slice((page - 1) * pageSize, page * pageSize);

  const columns: DataTableColumn<PromoCodeActivation>[] = [
    {
      key: 'activatedAt',
      label: (
        <SortableHeader
          label="Дата активации"
          sortKey="activatedAt"
          sort={sort}
          onSort={handleSort}
        />
      ),
      width: '180px',
      render: (_value, activation) => <FormattedDateTime value={activation.activatedAt} />,
    },
    {
      key: 'clientName',
      label: 'Клиент',
      width: '200px',
      render: (_value, activation) => activation.clientName,
    },
    {
      key: 'promoCode',
      label: 'Промокод',
      width: '150px',
      render: (_value, activation) => (
        <span className="font-mono font-semibold">{activation.promoCode}</span>
      ),
    },
    {
      key: 'bonusAmount',
      label: <span className="w-full block text-right">Бонус</span>,
      width: '120px',
      align: 'right',
      render: (_value, activation) => `${activation.bonusAmount.toLocaleString('ru-RU')} ₽`,
    },
  ];

  return (
    <div className="flex flex-col min-h-0 flex-1">
      <DataTable<PromoCodeActivation>
        columns={columns}
        data={paginatedData}
        loading={false}
        totalCount={sortedActivations.length}
        page={page}
        pageSize={pageSize}
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
        onRowClick={(row) => push(EntityType.PROMO_CODE_ACTIVATION, { id: row.id })}
        emptyTitle="Нет активаций"
        emptyDescription="Активации промокодов будут отображаться здесь"
        pageSizeOptions={[50, 100, 200]}
        containerClassName="flex-1 min-h-0"
        footerRows={[
          {
            rowClassName: 'font-semibold',
            cells: [
              { content: totals.count },
              { content: null },
              { content: null },
              { content: `${totals.sumAmount.toLocaleString('ru-RU')} ₽`, className: 'text-right' },
            ],
          },
        ]}
      />
    </div>
  );
};
