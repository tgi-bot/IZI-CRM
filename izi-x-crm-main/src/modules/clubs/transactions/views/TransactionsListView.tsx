import React, { Fragment } from 'react';
import type { ReactNode } from 'react';
import { useIntl } from 'react-intl';
import { User, Tag as TagIcon } from 'lucide-react';
import type { TransactionFieldsFragment } from '@graphql/generated/graphql';
import { AccountType, TransactionPlayerFieldsFragmentDoc } from '@graphql/generated/graphql';
import { useFragment as getFragmentData } from '@graphql/generated/fragment-masking';
import { DataTable, FormattedEnum, type DataTableColumn } from '@/src/components';
import { TransactionType, TransactionDirection } from '@graphql/generated/graphql';
import { getPaymentTypeKind } from '../utils/getPaymentTypeKind';
import { getTransactionDisplayType, getTransactionDisplayTypeLabelKey } from '../utils/transactionDisplayType';
import { useFormatters } from '@/src/components';
import type { MessageKey } from '@/src/generated/messages';
import { useCurrencyConverters } from '@/src/pages/crm/hooks';

export interface TransactionsListViewProps {
  transactions: TransactionFieldsFragment[];
  totalCount: number | undefined;
  loading: boolean;
  page: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
  onRowClick?: (transaction: TransactionFieldsFragment) => void;
  hasActiveFilters?: boolean;
}
export function TransactionsListView(props: TransactionsListViewProps): ReactNode {
  const intl = useIntl();
  const {
    formatDate,
    formatPlayerName,
    formatPhone,
    formatTransactionTypeLabel,
    formatTransactionSubjectLabel,
    TRANSACTION_TYPE_META,
    formatTransactionAmount,
    getTransactionDirectionFromType,
  } = useFormatters();
  const { formatMinor, formatMajor } = useCurrencyConverters();
  const formatAmount = (value: Parameters<typeof formatMinor>[0] | number): string =>
    typeof value === 'number' ? formatMajor(value) : formatMinor(value);
  const t = (id: MessageKey) => intl.formatMessage({ id });

  const getPlayer = (transaction: TransactionFieldsFragment) => {
    return (
      transaction.order?.player ||
      transaction.creditAccount?.player ||
      transaction.debitAccount?.player ||
      null
    );
  };

  const columns: DataTableColumn<TransactionFieldsFragment>[] = [
    {
      key: 'createdAt',
      label: t('transactions.table.columns.date'),
      type: 'datetime',
      width: '160px',
      render: (_value, row) => {
        const timestamp = new Date(row.createdAt).getTime();

        return <span className="text-sm">{formatDate(timestamp, 'datetime')}</span>;
      },
    },
    {
      key: 'player',
      label: t('transactions.table.columns.client'),
      width: '200px',
      render: (_value, row) => {
        const player = getPlayer(row);

        if (!player) {
          return <span className="text-sm text-muted-foreground">—</span>;
        }

        const playerData = getFragmentData(TransactionPlayerFieldsFragmentDoc, player);
        const fullName = formatPlayerName(playerData.name, playerData.surname);
        const formattedPhone = playerData.phone ? formatPhone(playerData.phone) : null;
        const displayText = fullName || formattedPhone || playerData.email || playerData.id;

        return (
          <div className="flex items-center gap-1.5">
            <User size={14} className="text-muted-foreground" />
            <span className="text-sm">{displayText}</span>
          </div>
        );
      },
    },
    {
      key: 'amount',
      label: t('transactions.table.columns.amount'),
      width: '150px',
      align: 'right',
      render: (_value, row) => {
        const meta = TRANSACTION_TYPE_META[row.type];

        // For Adjustment, direction is determined by accounts
        const direction =
          row.type === TransactionType.Adjustment
            ? row.creditAccount?.player
              ? TransactionDirection.Credit
              : row.debitAccount?.player
                ? TransactionDirection.Debit
                : undefined
            : getTransactionDirectionFromType(row.type);

        // For Adjustment, sign is determined by direction
        const isPositive =
          row.type === TransactionType.Adjustment
            ? direction === TransactionDirection.Credit
            : (meta?.positive ?? false);

        return (
          <span
            className={`text-sm font-bold ${isPositive ? 'text-emerald-500' : 'text-rose-500'}`}
          >
            {formatTransactionAmount(row.amount, row.type, formatAmount, direction)}
          </span>
        );
      },
    },
    {
      key: 'type',
      label: t('transactions.table.columns.type'),
      width: '180px',
      render: (_value, row) => {
        const displayType = getTransactionDisplayType(row);
        const typeLabel = t(getTransactionDisplayTypeLabelKey(displayType) as MessageKey);
        const meta = TRANSACTION_TYPE_META[row.type];
        const TypeIcon = meta?.icon;

        if (!meta || !TypeIcon) {
          return <span className="text-sm">{typeLabel}</span>;
        }

        // For Adjustment, direction is determined by accounts
        const direction =
          row.type === TransactionType.Adjustment
            ? row.creditAccount?.player
              ? TransactionDirection.Credit
              : row.debitAccount?.player
                ? TransactionDirection.Debit
                : undefined
            : getTransactionDirectionFromType(row.type);

        // For Adjustment, icon color is determined by direction
        const iconColor =
          row.type === TransactionType.Adjustment
            ? direction === TransactionDirection.Credit
              ? 'text-emerald-500'
              : 'text-rose-500'
            : meta.positive
              ? 'text-emerald-500'
              : 'text-rose-500';

        return (
          <div className="flex items-center gap-2">
            <TypeIcon size={18} className={`w-[18px] h-[18px] flex-shrink-0 ${iconColor}`} />
            <span className="font-medium text-sm">{typeLabel}</span>
          </div>
        );
      },
    },
    {
      key: 'paymentType',
      label: t('transactions.table.columns.paymentType'),
      width: '140px',
      render: (_value, row) => {
        const kind = getPaymentTypeKind(row);
        if (!kind) return <span className="text-sm text-muted-foreground">—</span>;
        return (
          <span className="text-sm">{t(`transactions.paymentType.${kind}` as MessageKey)}</span>
        );
      },
    },
    {
      key: 'accountType',
      label: t('transactions.table.columns.accountType'),
      width: '180px',
      render: (_value, row) => {
        const types = new Set<AccountType>();
        if (row.creditAccount?.type) types.add(row.creditAccount.type);
        if (row.debitAccount?.type) types.add(row.debitAccount.type);
        const displayTypes = Array.from(types).filter(
          (typeItem) =>
            typeItem === AccountType.Gaming || typeItem === AccountType.Bonus
        );
        if (displayTypes.length === 0) {
          return <span className="text-sm text-muted-foreground">—</span>;
        }
        return (
          <div className="flex flex-wrap gap-1">
            {displayTypes.map((type) => (
              <span key={type} className="text-sm">
                <FormattedEnum enum={AccountType} value={type} />
              </span>
            ))}
          </div>
        );
      },
    },
    {
      key: 'subject',
      label: t('transactions.table.columns.subject'),
      width: '200px',
      render: (_value, row) => {
        if (!row.subject) {
          return <span className="text-sm text-muted-foreground">—</span>;
        }

        const subjectLabel = formatTransactionSubjectLabel(intl, row.subject);

        return <span className="text-sm">{subjectLabel}</span>;
      },
    },
    {
      key: 'tags',
      label: t('transactions.table.columns.tags'),
      width: '200px',
      render: (_value, row) => {
        if (!row.tags || row.tags.length === 0) {
          return <span className="text-sm text-muted-foreground">—</span>;
        }

        return (
          <div className="flex items-center gap-1.5 flex-wrap">
            <TagIcon className="w-3 h-3 text-muted-foreground flex-shrink-0" />
            <span className="text-sm">
              {row.tags.map((tag, index) => (
                <Fragment key={tag.id}>
                  {index > 0 && <span className="text-muted-foreground">, </span>}
                  <span>{tag.title}</span>
                </Fragment>
              ))}
            </span>
          </div>
        );
      },
    },
  ];

  return (
    <DataTable
      columns={columns}
      data={props.transactions}
      loading={props.loading}
      totalCount={props.totalCount}
      page={props.page}
      pageSize={props.pageSize}
      onPageChange={props.onPageChange}
      onPageSizeChange={props.onPageSizeChange}
      onRowClick={props.onRowClick}
      emptyTitle={t('transactions.table.emptyTitle')}
      emptyDescription={
        props.hasActiveFilters
          ? t('transactions.table.emptyDescriptionWithFilters')
          : t('transactions.table.emptyDescription')
      }
      pageSizeOptions={[20, 50, 100]}
      containerClassName="flex-1 min-h-0"
    />
  );
}
