import React from 'react';
import type { FC } from 'react';
import { useUrlEntity } from '@/src/core';
import { EntityType } from '@/src/entities/types';
import { EntityListItem } from '@/src/components';
import { Tag } from 'antd';
import { useIntl } from 'react-intl';
import type { MessageKey } from '@/src/generated/messages';
import type { TransactionFieldsFragment } from '@graphql/generated/graphql';
import {
  AccountType,
  PaymentMethod,
  TransactionDirection,
  TransactionType,
} from '@graphql/generated/graphql';
import { useCurrencyConverters } from '@/src/pages/crm/hooks';
import { FormattedDateTime } from '@/src/components';
import { useFormatters } from '@/src/components';
import {
  getTransactionDisplayType,
  getTransactionDisplayTypeLabelKey,
} from '@/src/modules/clubs/transactions/utils/transactionDisplayType';

interface TransactionListItemProps {
  transaction: TransactionFieldsFragment;
}

export const TransactionListItem: FC<TransactionListItemProps> = ({ transaction }) => {
  const intl = useIntl();
  const { formatMinor, formatMajor } = useCurrencyConverters();
  const { formatTransactionAmount, TRANSACTION_TYPE_META, getTransactionDirectionFromType } =
    useFormatters();
  const formatAmount = (value: Parameters<typeof formatMinor>[0] | number): string =>
    typeof value === 'number' ? formatMajor(value) : formatMinor(value);
  const { openEntity } = useUrlEntity({
    entityType: EntityType.TRANSACTION,
  });
  const t = (id: MessageKey) => intl.formatMessage({ id });

  const meta = TRANSACTION_TYPE_META[transaction.type];
  const isBonus =
    transaction.creditAccount?.type === AccountType.Bonus ||
    transaction.debitAccount?.type === AccountType.Bonus;

  // For Adjustment, direction is determined by accounts
  const direction =
    transaction.type === TransactionType.Adjustment
      ? transaction.creditAccount?.player
        ? TransactionDirection.Credit
        : transaction.debitAccount?.player
          ? TransactionDirection.Debit
          : undefined
      : getTransactionDirectionFromType(transaction.type);

  // For Adjustment, sign is determined by direction
  const isPositive =
    transaction.type === TransactionType.Adjustment
      ? direction === TransactionDirection.Credit
      : meta.positive;

  const handleClick = () => {
    openEntity({ id: transaction.id });
  };

  let secondaryText: string | undefined;

  if (transaction.type === TransactionType.TopUp && transaction.externalPayment) {
    const providerName =
      transaction.externalPayment.paymentSource?.organizationPaymentProvider?.name;
    const method = transaction.externalPayment.method ?? null;

    if (providerName && method) {
      secondaryText = undefined;
    } else if (providerName) {
      secondaryText = providerName;
    }
  }

  if (!secondaryText && transaction.orderId) {
    secondaryText = `${t('transactions.listItem.order')} #${transaction.orderId.slice(-8)}`;
  }

  return (
    <EntityListItem
      primaryText={<FormattedDateTime value={transaction.createdAt} />}
      secondaryText={
        transaction.type === TransactionType.TopUp && transaction.externalPayment ? (
          <span className="text-xs text-muted-foreground">
            {transaction.externalPayment.paymentSource?.organizationPaymentProvider?.name ? (
              <>{transaction.externalPayment.paymentSource.organizationPaymentProvider?.name}</>
            ) : null}
            {transaction.externalPayment.paymentSource?.organizationPaymentProvider?.name &&
            transaction.externalPayment.method ? (
              <span className="mx-1">•</span>
            ) : null}
            {transaction.externalPayment.method ? (
              <FormattedEnum enum={PaymentMethod} value={transaction.externalPayment.method} />
            ) : null}
          </span>
        ) : (
          secondaryText
        )
      }
      rightContent={
        <div className="flex items-center gap-2">
          {isBonus && (
            <Tag
              variant="outlined"
              className="text-[10px] bg-amber-500/10 text-amber-500 border-amber-500/20"
            >
              {t('transactions.view.bonus')}
            </Tag>
          )}
          <Tag
            variant="outlined"
            className={`text-[10px] ${
              isPositive
                ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20'
                : 'bg-rose-500/10 text-rose-500 border-rose-500/20'
            }`}
          >
            {t(getTransactionDisplayTypeLabelKey(getTransactionDisplayType(transaction)) as MessageKey)}
          </Tag>
          <div className="font-semibold text-sm">
            {formatTransactionAmount(transaction.amount, transaction.type, formatAmount, direction)}
          </div>
        </div>
      }
      onClick={handleClick}
    />
  );
};
