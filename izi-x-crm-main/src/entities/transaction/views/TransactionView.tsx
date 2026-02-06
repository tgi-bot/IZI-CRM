import { Tag, Input } from 'antd';
import {
  EntityField,
  EntityListItem,
  EntityMetadata,
  Button,
  DialogFooter,
  LazyLoadSelect,
} from '@/src/components';
import { Tag as TagIcon, CreditCard, User, Loader2 } from 'lucide-react';
import {
  TransactionDirection,
  AccountType,
  PaymentMethod,
  TransactionType,
  ChargeSubject,
  TransactionPlayerFieldsFragmentDoc,
  GetTransactionTagDocument,
  GetTransactionTagsDocument,
  TransactionTagFieldsFragmentDoc,
} from '@graphql/generated/graphql';
import { useFragment as getFragmentData } from '@graphql/generated/fragment-masking';
import { useIntl } from 'react-intl';
import type { MessageKey } from '@/src/generated/messages';
import { useCurrencyConverters } from '@/src/pages/crm/hooks';
import { useFormatters } from '@/src/components';
import { useTransactionEdit } from '../hooks/useTransactionEdit';
import type { TransactionFieldsFragment } from '@graphql/generated/graphql';
import { useNavStack } from '@/src/core';
import { EntityType } from '@/src/entities/types';
import { getPaymentTypeKind } from '@/src/modules/clubs/transactions/utils/getPaymentTypeKind';
import {
  getTransactionDisplayType,
  getTransactionDisplayTypeLabelKey,
} from '@/src/modules/clubs/transactions/utils/transactionDisplayType';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { FC } from 'react';
import { useApolloClient } from '@apollo/client/react';
import {
  FormattedDateTime,
  FormattedEnum,
  FormattedPhone,
  FormattedPlayerName,
} from '@/src/components';

const { TextArea } = Input;

interface TransactionViewProps {
  transaction: TransactionFieldsFragment;
}
export const TransactionView: FC<TransactionViewProps> = ({ transaction: initialTransaction }) => {
  const intl = useIntl();
  const { formatMinor, formatMajor } = useCurrencyConverters();
  const {
    formatTransactionAmount,
    getTransactionTypeIcon,
    getTransactionDirectionFromType,
    isPositiveTransaction,
  } = useFormatters();
  const formatAmount = (value: Parameters<typeof formatMinor>[0] | number): string =>
    typeof value === 'number' ? formatMajor(value) : formatMinor(value);
  const { push } = useNavStack();
  const [transaction, setTransaction] = useState<TransactionFieldsFragment>(initialTransaction);
  const organizationId = transaction.club?.organizationId;
  const t = (id: MessageKey) => intl.formatMessage({ id });
  const editHook = useTransactionEdit(transaction);
  const apolloClient = useApolloClient();
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setTransaction(initialTransaction);
  }, [initialTransaction]);
  const handleSave = useCallback(async () => {
    const updatedTransaction = await editHook.save();

    if (updatedTransaction) {
      setTransaction(updatedTransaction);
    }
  }, [editHook]);
  const IconComponent = getTransactionTypeIcon(transaction.type);
  // For Adjustment, direction is determined by accounts, not by type
  const directionValue =
    transaction.type === TransactionType.Adjustment
      ? transaction.creditAccount?.player
        ? TransactionDirection.Credit
        : transaction.debitAccount?.player
          ? TransactionDirection.Debit
          : undefined
      : getTransactionDirectionFromType(transaction.type);
  const direction: TransactionDirection | undefined = directionValue;
  const accountTypes = useMemo(() => {
    const types: AccountType[] = [];

    if (transaction.creditAccount?.type) {
      types.push(transaction.creditAccount.type);
    }

    if (transaction.debitAccount?.type) {
      types.push(transaction.debitAccount.type);
    }

    return Array.from(new Set(types));
  }, [transaction.creditAccount?.type, transaction.debitAccount?.type]);
  const loadTagsPage = useCallback(
    async ({ offset, search }: { offset: number; search?: string }) => {
      if (!organizationId) return { items: [], hasMore: false };

      const LIMIT = 100;
      const { data } = await apolloClient.query({
        query: GetTransactionTagsDocument,
        variables: {
          limit: LIMIT,
          offset,
          filters: {
            organizationId,
            isDeleted: false,
            applicableTypes: [transaction.type],
            applicableSubjects: transaction.subject ? [transaction.subject] : undefined,
            applicableAccountTypes: accountTypes.length > 0 ? accountTypes : undefined,
            applicableDirections: direction ? [direction] : undefined,
            search: search && search.trim().length >= 2 ? search.trim() : undefined,
          },
        },
      });

      const items = data?.transactionTags?.items ?? [];
      const totalCount = data?.transactionTags?.totalCount ?? 0;
      const mapped = items.map((t) => {
        const tag = getFragmentData(TransactionTagFieldsFragmentDoc, t);

        return { value: tag.id, label: tag.title };
      });

      return { items: mapped, hasMore: offset + mapped.length < totalCount };
    },
    [apolloClient, organizationId, transaction.type, transaction.subject, accountTypes, direction]
  );

  const loadTagOne = useCallback(
    async (id: string) => {
      const { data } = await apolloClient.query({
        query: GetTransactionTagDocument,
        variables: { id },
      });

      const tag = data?.transactionTag
        ? getFragmentData(TransactionTagFieldsFragmentDoc, data.transactionTag)
        : null;

      return tag ? { value: tag.id, label: tag.title } : { value: id, label: id };
    },
    [apolloClient]
  );

  const tagOptions = useMemo(() => {
    return (transaction.tags ?? []).map((tag) => ({ value: tag.id, label: tag.title }));
  }, [transaction.tags]);
  // For Adjustment, sign is determined by direction
  const isPositive =
    transaction.type === TransactionType.Adjustment
      ? direction === TransactionDirection.Credit
      : isPositiveTransaction(transaction.type);
  const player = transaction.creditAccount?.player || transaction.debitAccount?.player;
  const getPlayerDisplayText = (playerData: typeof player) => {
    if (!playerData) return null;
    const playerFragment = getFragmentData(TransactionPlayerFieldsFragmentDoc, playerData);

    return (
      <FormattedPlayerName
        name={playerFragment.name}
        surname={playerFragment.surname}
        fallback={
          <FormattedPhone
            value={playerFragment.phone}
            fallback={playerFragment.email || playerFragment.id}
          />
        }
      />
    );
  };

  return (
    <div ref={containerRef} className="space-y-6">
      <div className="grid grid-cols-2 gap-4">
        <EntityField
          label={t('transactions.view.type')}
          value={
            <div className="flex items-center gap-2">
              <IconComponent
                size={16}
                className={`w-4 h-4 flex-shrink-0 ${
                  transaction.type === TransactionType.Adjustment
                    ? direction === TransactionDirection.Credit
                      ? 'text-emerald-500'
                      : 'text-rose-500'
                    : isPositive
                      ? 'text-emerald-500'
                      : 'text-rose-500'
                }`}
              />
              <span className="font-medium text-sm">
                {t(getTransactionDisplayTypeLabelKey(getTransactionDisplayType(transaction)) as MessageKey)}
              </span>
            </div>
          }
        />
        <EntityField
          label={t('transactions.view.tags')}
          value={
            editHook.isEditing ? (
              <LazyLoadSelect
                mode="multiple"
                value={editHook.tagIds}
                onChange={editHook.setTagIds}
                placeholder={t('transactions.filters.tagsPlaceholder')}
                options={tagOptions}
                maxTagCount="responsive"
                style={{ width: '100%' }}
                loadPage={loadTagsPage}
                loadOne={loadTagOne}
                disabled={editHook.loading}
              />
            ) : transaction.tags && transaction.tags.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {transaction.tags.map((tag) => (
                  <Tag key={tag.id} variant="outlined" className="text-xs">
                    <TagIcon className="w-3 h-3 mr-1 inline" />
                    {tag.title}
                  </Tag>
                ))}
              </div>
            ) : (
              <span className="text-sm text-muted-foreground">{t('transactions.view.noTag')}</span>
            )
          }
        />
      </div>
      <div className="grid grid-cols-2 gap-4">
        {direction && (
          <EntityField
            label={t('transactions.view.direction')}
            value={
              <Tag variant="outlined" className="text-xs">
                <FormattedEnum enum={TransactionDirection} value={direction} />
              </Tag>
            }
          />
        )}
        <EntityField
          label={t('transactions.view.subject')}
          value={
            <Tag variant="outlined" className="text-xs">
              {transaction.subject ? (
                <FormattedEnum enum={ChargeSubject} value={transaction.subject} />
              ) : (
                '—'
              )}
            </Tag>
          }
        />
        {getPaymentTypeKind(transaction) && (
          <EntityField
            label={t('transactions.view.paymentType')}
            value={
              <span className="text-sm">
                {t(
                  `transactions.paymentType.${getPaymentTypeKind(transaction)}` as MessageKey
                )}
              </span>
            }
          />
        )}
      </div>
      <div className="grid grid-cols-1 gap-4">
        <EntityField
          label={t('transactions.view.amount')}
          value={
            <div className="flex flex-col gap-1">
              <span
                className={`text-lg font-bold ${isPositive ? 'text-emerald-500' : 'text-rose-500'}`}
              >
                {formatTransactionAmount(
                  transaction.amount,
                  transaction.type,
                  formatAmount,
                  direction
                )}
              </span>
              {(transaction.creditAccount?.type === AccountType.Bonus ||
                transaction.debitAccount?.type === AccountType.Bonus) && (
                <Tag
                  variant="outlined"
                  className="text-[10px] bg-amber-500/10 text-amber-500 border-amber-500/20 w-fit"
                >
                  {t('transactions.view.bonus')}
                </Tag>
              )}
            </div>
          }
        />
      </div>
      <EntityField
        label={t('transactions.view.client')}
        value={
          player ? (
            (() => {
              const playerFragment = getFragmentData(TransactionPlayerFieldsFragmentDoc, player);
              const playerId =
                transaction.creditAccount?.playerId ||
                transaction.debitAccount?.playerId ||
                transaction.order?.playerId ||
                playerFragment.id;

              return playerId ? (
                <EntityListItem
                  icon={User}
                  iconSize={14}
                  primaryText={getPlayerDisplayText(player) || playerFragment.id}
                  onClick={() => push(EntityType.PLAYER, { id: playerId })}
                />
              ) : (
                <div className="flex items-center gap-1.5">
                  <User size={14} className="text-muted-foreground" />
                  <span className="text-sm">{getPlayerDisplayText(player)}</span>
                </div>
              );
            })()
          ) : (
            <span className="text-sm text-muted-foreground">—</span>
          )
        }
      />
      {transaction.order && transaction.orderId && (
        <EntityField
          label={t('transactions.view.order')}
          value={
            <EntityListItem
              primaryText={`#${transaction.order.id.slice(-8)}`}
              secondaryText={
                transaction.order.player
                  ? getPlayerDisplayText(transaction.order.player) || undefined
                  : undefined
              }
              onClick={() => push(EntityType.ORDER, { id: transaction.orderId! })}
            />
          }
        />
      )}
      {transaction.type === TransactionType.Refund &&
        transaction.relatedTransaction &&
        transaction.relatedTransactionId && (
          <EntityField
            label={t('transactions.view.originalTransaction' as MessageKey)}
            value={
              <EntityListItem
                icon={IconComponent}
                iconSize={14}
                primaryText={`#${transaction.relatedTransaction.id.slice(-8)}`}
                secondaryText={
                  <div className="flex items-center gap-2">
                    <FormattedEnum
                      enum={TransactionType}
                      value={transaction.relatedTransaction.type}
                    />
                    <span className="text-muted-foreground">•</span>
                    <span className="text-sm">
                      {formatAmount(transaction.relatedTransaction.amount)}
                    </span>
                    <span className="text-muted-foreground">•</span>
                    <FormattedDateTime value={transaction.relatedTransaction.createdAt} />
                  </div>
                }
                onClick={() =>
                  push(EntityType.TRANSACTION, { id: transaction.relatedTransactionId! })
                }
              />
            }
          />
        )}
      {transaction.externalPayment && (
        <EntityField
          label={t('transactions.view.externalPayment')}
          value={
            <div className="flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-muted-foreground" />
              <span className="text-sm">
                {transaction.externalPayment.paymentSource?.organizationPaymentProvider?.name ||
                  t('transactions.view.unknownProvider')}
              </span>
              {transaction.externalPayment.method && (
                <>
                  <span className="text-muted-foreground">•</span>
                  <Tag variant="outlined" className="text-xs">
                    <FormattedEnum
                      enum={PaymentMethod}
                      value={transaction.externalPayment.method}
                    />
                  </Tag>
                </>
              )}
            </div>
          }
        />
      )}
      {(transaction.type === TransactionType.Refund ||
        transaction.type === TransactionType.Adjustment) && (
        <EntityField
          label={t('transactions.view.description')}
          value={
            editHook.isEditing ? (
              <TextArea
                value={editHook.reason}
                onChange={(e) => editHook.setReason(e.target.value)}
                placeholder={t('transactions.view.descriptionPlaceholder')}
                rows={4}
                disabled={editHook.loading}
              />
            ) : transaction.reason ? (
              <span className="text-sm whitespace-pre-wrap">{transaction.reason}</span>
            ) : (
              <span className="text-sm text-muted-foreground">—</span>
            )
          }
        />
      )}
      <EntityMetadata
        items={[
          { label: `${t('transactions.view.transactionId')}:`, value: transaction.id },
          ...(transaction.createdAt
            ? [
                {
                  label: `${t('transactions.view.created')}:`,
                  value: <FormattedDateTime value={transaction.createdAt} />,
                },
              ]
            : []),
        ]}
      />
      <DialogFooter className="pt-4 border-t mt-6">
        <div className="flex items-center justify-end gap-3 w-full">
          {editHook.isEditing ? (
            <>
              <Button
                type="button"
                variant="outline"
                onClick={editHook.cancelEdit}
                disabled={editHook.loading}
              >
                {t('transactions.view.cancel')}
              </Button>
              <Button
                type="button"
                variant="brand"
                onClick={handleSave}
                disabled={editHook.loading}
              >
                {editHook.loading ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    {t('common.loading')}
                  </>
                ) : (
                  t('transactions.view.save')
                )}
              </Button>
            </>
          ) : (
            <Button type="button" variant="brand" onClick={editHook.startEdit}>
              {t('transactions.view.edit')}
            </Button>
          )}
        </div>
      </DialogFooter>
    </div>
  );
};
