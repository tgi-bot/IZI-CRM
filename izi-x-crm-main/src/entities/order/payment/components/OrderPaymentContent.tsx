import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { FC, ReactNode } from 'react';
import { AlertCircle, Coins, Gift, User, Loader2 } from 'lucide-react';
import { useIntl } from 'react-intl';
import { Table } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  Alert,
  Button,
  EntityListItem,
  Field,
  FieldContent,
  FieldLabel,
  NumberInput,
  formatPhoneText,
} from '@/src/components';
import type { ClubPlayerListFieldsFragment, OrderFieldsFragment } from '@graphql/generated/graphql';
import { OrderPlayerFieldsFragmentDoc, PlayerFieldsFragmentDoc } from '@graphql/generated/graphql';
import { useFragment as getFragmentData } from '@graphql/generated/fragment-masking';
import type { OrderItem } from '../types';
import { EntityType, useNavStack } from '@/src/core';
import type { MessageKey } from '@/src/generated/messages';
import { PaymentMethodKind } from '@/src/core';
import { useCurrencyConverters, useCurrentClub } from '@/src/pages/crm/hooks';

interface OrderPaymentContentProps {
  order: OrderFieldsFragment;
  items: OrderItem[];
  quantities: Record<string, number>;
  bonusAmounts: Record<string, number>;
  maxBonuses: Record<string, number>;
  maxTotalBonus: number;
  totalBonus: number;
  totalCash: number;
  totalAmount: number;
  isValid: boolean;
  exceedsMax: boolean;
  isUnknownGuest: boolean;
  client: ClubPlayerListFieldsFragment | null;
  clientGameBalance: number;
  clientBonusBalance: number;
  hasSufficientBalance: boolean;
  onItemBonusChange: (itemId: string, value: number) => void;
  onTotalBonusChange: (value: number) => void;
  onPay: (paymentMethod: PaymentMethodKind) => void;
  loading?: boolean;
  isShiftOpening?: boolean;
}

interface TableRowData extends OrderItem {
  key: string;
  bonus: number;
  maxBonus: number;
  cash: number;
  isComboItem: boolean;
  comboName?: string;
}

const BonusInputCell: FC<{
  value: number;
  maxBonus: number;
  itemId: string;
  onItemBonusChange: (itemId: string, value: number) => void;
  onBlur: () => void;
  formatAmount: (value: number) => string;
  t: (id: MessageKey) => string;
}> = ({ value, maxBonus, itemId, onItemBonusChange, onBlur, formatAmount, t }) => {
  const [inputValue, setInputValue] = useState<number | undefined>(value);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setInputValue(value);
  }, [value]);

  useEffect(() => {
    const input = containerRef.current?.querySelector<HTMLInputElement>('input');

    if (input) {
      input.focus();
      input.select();
    }
  }, []);

  const handleChange = (newValue: number | undefined) => {
    const clampedValue = Math.max(0, Math.min(newValue ?? 0, maxBonus));

    setInputValue(clampedValue);
    onItemBonusChange(itemId, clampedValue);
  };

  const handleBlur = () => {
    const finalValue = Math.max(0, Math.min(inputValue ?? 0, maxBonus));

    onItemBonusChange(itemId, finalValue);
    onBlur();
  };

  return (
    <div ref={containerRef}>
      <NumberInput
        min={0}
        max={maxBonus}
        value={inputValue}
        onChange={handleChange}
        onBlur={handleBlur}
        placeholder="0"
        controls={false}
        style={{ width: '100%' }}
      />
      <div className="text-xs text-muted-foreground mt-0.5">
        {t('orderPayment.table.max')} {formatAmount(maxBonus)}
      </div>
    </div>
  );
};

export const OrderPaymentContent: FC<OrderPaymentContentProps> = ({
  order,
  items,
  bonusAmounts,
  maxBonuses,
  maxTotalBonus,
  totalBonus,
  totalCash,
  totalAmount,
  isValid,
  exceedsMax,
  isUnknownGuest,
  client,
  clientGameBalance,
  clientBonusBalance,
  hasSufficientBalance,
  onItemBonusChange,
  onTotalBonusChange,
  onPay,
  loading = false,
  isShiftOpening = false,
}) => {
  const intl = useIntl();
  const t = (id: MessageKey, values?: Record<string, ReactNode>) =>
    intl.formatMessage({ id }, values as Record<string, string>);
  const [editingKey, setEditingKey] = useState<string>('');
  const { push } = useNavStack();
  const { formatMinor, formatMajor, convertMinorToMajor: toMajorNumber } = useCurrencyConverters();
  const { club } = useCurrentClub();
  const currencyMultiplier = club.currencyMultiplier;

  const formatAmount = (value: Parameters<typeof formatMinor>[0] | number): string =>
    typeof value === 'number' ? formatMajor(value) : formatMinor(value);

  const totalAmountMajor = toMajorNumber({ minor: totalAmount });
  const totalCashMajor = toMajorNumber({ minor: totalCash });
  const maxTotalBonusMajor = toMajorNumber({ minor: maxTotalBonus });
  const totalBonusMajor = toMajorNumber({ minor: totalBonus });

  const toMinor = useCallback(
    (major: number): number => (currencyMultiplier ? Math.round(major * currencyMultiplier) : 0),
    [currencyMultiplier]
  );

  const handleClientClick = useCallback(() => {
    if (order.playerId) {
      push(EntityType.PLAYER, { id: order.playerId });
    }
  }, [order.playerId, push]);

  const tableData: TableRowData[] = useMemo(
    () =>
      items.map((item) => ({
        ...item,
        key: item.id,
        bonus: bonusAmounts[item.id] || 0,
        maxBonus: maxBonuses[item.id] || 0,
        cash: item.price - (bonusAmounts[item.id] || 0),
        isComboItem: !!item.playerComboId,
      })),
    [items, bonusAmounts, maxBonuses]
  );

  const hasComboItems = tableData.some((item) => item.isComboItem);

  const columns: ColumnsType<TableRowData> = [
    {
      title: t('orderPayment.table.columns.type'),
      dataIndex: 'type',
      key: 'type',
      width: '10%',
      render: (_, record) => {
        const typeLabels = {
          product: t('placeOrder.catalog.badges.product'),
          tariff: t('placeOrder.catalog.badges.tariff'),
          combo: t('placeOrder.catalog.badges.combo'),
        };

        return (
          <span className="text-sm font-medium">{typeLabels[record.type] || record.type}</span>
        );
      },
    },
    {
      title: t('orderPayment.table.columns.name'),
      dataIndex: 'name',
      key: 'name',
      width: isUnknownGuest ? (hasComboItems ? '30%' : '45%') : hasComboItems ? '25%' : '35%',
      render: (_, record) => (
        <div className="min-w-0">
          <div className="font-medium text-sm">{record.name}</div>
          <div className="text-xs text-muted-foreground">
            {formatAmount(toMajorNumber({ minor: record.price }))}
          </div>
          {record.comment && (
            <div className="text-xs text-muted-foreground mt-1 italic min-w-0 break-words [overflow-wrap:anywhere]">
              {record.comment}
            </div>
          )}
        </div>
      ),
    },
    ...(hasComboItems
      ? [
          {
            title: t('orderPayment.table.columns.combo'),
            dataIndex: 'comboName',
            key: 'comboName',
            width: '15%',
            render: (_, record) => {
              if (record.isComboItem && record.comboName) {
                return (
                  <span className="text-sm text-muted-foreground font-medium">
                    {record.comboName}
                  </span>
                );
              }

              return <span className="text-muted-foreground">—</span>;
            },
          } as ColumnsType<TableRowData>[number],
        ]
      : []),
    ...(isUnknownGuest
      ? []
      : [
          {
            title: t('orderPayment.table.columns.bonuses'),
            dataIndex: 'bonus',
            key: 'bonus',
            width: hasComboItems ? '18%' : '20%',
            render: (_, record) => {
              if (record.isComboItem) {
                return (
                  <span className="text-muted-foreground">
                    {intl.formatMessage({ id: 'common.notAvailable' })}
                  </span>
                );
              }

              const isEditing = editingKey === record.key;
              const bonus = record.bonus || 0;

              return isEditing ? (
                <BonusInputCell
                  value={toMajorNumber({ minor: bonus })}
                  maxBonus={toMajorNumber({ minor: record.maxBonus })}
                  itemId={record.id}
                  onItemBonusChange={(itemId, majorValue) => {
                    onItemBonusChange(itemId, toMinor(majorValue));
                  }}
                  onBlur={() => setEditingKey('')}
                  formatAmount={formatAmount}
                  t={t}
                />
              ) : (
                <div
                  onClick={() => setEditingKey(record.key)}
                  className="cursor-pointer hover:bg-muted/50 rounded px-2 py-1 min-h-[32px]"
                >
                  <div className="flex items-center">
                    <span>{bonus > 0 ? formatAmount(toMajorNumber({ minor: bonus })) : '0'}</span>
                  </div>
                  <div className="text-xs text-muted-foreground mt-0.5">
                    {t('orderPayment.table.max')}{' '}
                    {formatAmount(toMajorNumber({ minor: record.maxBonus }))}
                  </div>
                </div>
              );
            },
          } as ColumnsType<TableRowData>[number],
        ]),
    {
      title: t('orderPayment.table.columns.cash'),
      dataIndex: 'cash',
      key: 'cash',
      width: isUnknownGuest ? (hasComboItems ? '20%' : '25%') : hasComboItems ? '18%' : '20%',
      render: (_, record) => {
        if (record.isComboItem) {
          return <span className="text-muted-foreground">—</span>;
        }

        return <span>{formatAmount(toMajorNumber({ minor: record.cash }))}</span>;
      },
    },
    {
      title: t('orderPayment.table.columns.total'),
      dataIndex: 'price',
      key: 'price',
      width: isUnknownGuest ? (hasComboItems ? '20%' : '25%') : hasComboItems ? '18%' : '20%',
      render: (_, record) => {
        if (record.isComboItem) {
          return <span className="text-muted-foreground">—</span>;
        }

        return (
          <span className="font-medium">
            {formatAmount(toMajorNumber({ minor: record.price }))}
          </span>
        );
      },
    },
  ];

  return (
    <div className="space-y-4">
      <div className="space-y-4">
        <div className="space-y-2">
          <div className={`grid gap-2 ${isUnknownGuest ? 'grid-cols-2' : 'grid-cols-3'}`}>
            <Field>
              <FieldLabel>{t('orderPayment.fields.total')}</FieldLabel>
              <FieldContent>
                <div className="text-sm font-medium py-1.5">{formatAmount(totalAmountMajor)}</div>
              </FieldContent>
            </Field>
            <Field>
              <FieldLabel>{t('orderPayment.fields.cash')}</FieldLabel>
              <FieldContent>
                <div className="text-sm font-medium py-1.5">{formatAmount(totalCashMajor)}</div>
              </FieldContent>
            </Field>
            {!isUnknownGuest && (
              <Field>
                <FieldLabel>{t('orderPayment.fields.bonuses')}</FieldLabel>
                <FieldContent>
                  <NumberInput
                    min={0}
                    max={maxTotalBonusMajor}
                    value={totalBonusMajor}
                    onChange={(value) => {
                      const numValue = value ?? 0;
                      const clampedValue = Math.max(0, Math.min(numValue, maxTotalBonusMajor));
                      const minorValue = toMinor(clampedValue);

                      onTotalBonusChange(minorValue);
                    }}
                    placeholder="0"
                    controls={false}
                    style={{ width: '100%' }}
                  />
                  <div className="text-xs text-muted-foreground mt-1">
                    {t('orderPayment.table.max')} {formatAmount(maxTotalBonusMajor)}
                  </div>
                </FieldContent>
              </Field>
            )}
          </div>

          {!isUnknownGuest && exceedsMax && (
            <Alert variant="destructive" className="mt-2">
              <AlertCircle size={16} />
              <div>
                {t('orderPayment.alerts.exceedsMax', {
                  amount: formatAmount(maxTotalBonusMajor),
                })}
              </div>
            </Alert>
          )}
        </div>

        {client
          ? (() => {
              const playerData = client.player
                ? getFragmentData(PlayerFieldsFragmentDoc, client.player)
                : undefined;

              const rightContent = (
                <div className="flex flex-col items-end gap-1 text-xs">
                  <div className="flex items-center gap-1.5 text-muted-foreground">
                    <Coins size={12} className="text-muted-foreground" />
                    <span className="font-medium">{formatAmount(client.gamingBalance)}</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-muted-foreground">
                    <Gift size={12} className="text-muted-foreground" />
                    <span className="font-medium">{formatAmount(client.bonusBalance)}</span>
                  </div>
                </div>
              );

              return (
                <div>
                  <EntityListItem
                    icon={User}
                    primaryText={
                      playerData ? (
                        <span className="truncate">
                          {playerData.name || playerData.surname
                            ? `${[playerData.name, playerData.surname].filter(Boolean).join(' ')}`
                            : client.playerId}
                        </span>
                      ) : (
                        client.playerId
                      )
                    }
                    secondaryText={
                      playerData ? (
                        <span className="truncate">
                          {playerData.phone
                            ? formatPhoneText(playerData.phone)
                            : playerData.email || undefined}
                        </span>
                      ) : undefined
                    }
                    rightContent={rightContent}
                    onClick={handleClientClick}
                  />
                </div>
              );
            })()
          : order.playerId && order.player
            ? (() => {
                const playerData = getFragmentData(OrderPlayerFieldsFragmentDoc, order.player);
                const hasName = !!playerData.name;
                const hasPhone = !!playerData.phone;

                return (
                  <div className="p-3 rounded-lg border bg-yellow-50 dark:bg-yellow-900/20 border-yellow-200 dark:border-yellow-800">
                    <p className="text-sm text-yellow-800 dark:text-yellow-200">
                      {hasName && hasPhone
                        ? t('orderPayment.alerts.clientNotFoundWithNameAndPhone', {
                            playerId: order.playerId,
                            name: playerData.name,
                            phone: formatPhoneText(playerData.phone),
                          })
                        : hasName
                          ? t('orderPayment.alerts.clientNotFoundWithName', {
                              playerId: order.playerId,
                              name: playerData.name,
                            })
                          : hasPhone
                            ? t('orderPayment.alerts.clientNotFoundWithPhone', {
                                playerId: order.playerId,
                                phone: formatPhoneText(playerData.phone),
                              })
                            : t('orderPayment.alerts.clientNotFound', {
                                playerId: order.playerId,
                              })}
                    </p>
                  </div>
                );
              })()
            : null}

        {!hasSufficientBalance &&
          !isUnknownGuest &&
          (() => {
            const bonusShortage = Math.max(0, totalBonus - clientBonusBalance);
            const requiredRealCash = totalCash + bonusShortage;
            const missingAmount = Math.max(0, requiredRealCash - clientGameBalance);

            return missingAmount > 0 ? (
              <Alert variant="warning">
                <AlertCircle size={16} />
                <span>
                  {t('orderPayment.alerts.insufficientBalance', {
                    amount: formatAmount(toMajorNumber({ minor: missingAmount })),
                  })}
                </span>
              </Alert>
            ) : null;
          })()}
      </div>

      <div className="flex items-center justify-end gap-2 pt-2">
        <Button
          variant="brand"
          onClick={() => onPay(PaymentMethodKind.Cash)}
          disabled={
            !isValid ||
            exceedsMax ||
            loading ||
            isShiftOpening ||
            (!isUnknownGuest && !hasSufficientBalance)
          }
          size="sm"
        >
          {isShiftOpening ? (
            <span className="flex items-center gap-2">
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Подключение к кассе...</span>
            </span>
          ) : loading ? (
            t('orderPayment.buttons.paying')
          ) : (
            t('orderPayment.buttons.pay')
          )}
        </Button>
      </div>

      <div className="border-t pt-4 space-y-4">
        <Table<TableRowData>
          size="small"
          pagination={false}
          dataSource={tableData}
          columns={columns}
          rowClassName={(record) => (record.isComboItem ? 'opacity-60' : '')}
        />
      </div>
    </div>
  );
};
