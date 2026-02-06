import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { FC } from 'react';
import {
  Button,
  EntitySection,
  EntityField,
  EntityInfoCard,
  DialogFooter,
  LazyLoadSelect,
} from '@/src/components';
import { Input, Tag } from 'antd';
import { Loader2 } from 'lucide-react';
import { Mail, Phone, Calendar, Wallet, Coins, Gift, Clock, Users, FileText } from 'lucide-react';
import type { ClubPlayerListFieldsFragment } from '@graphql/generated/graphql';
import { useFragment as getFragmentData } from '@graphql/generated/fragment-masking';
import {
  PlayerFieldsFragmentDoc,
  PlayerGroupFieldsForPlayersFragmentDoc,
} from '@graphql/generated/graphql';
import { useIntl } from 'react-intl';
import type { MessageKey } from '@/src/generated/messages';
import { usePlayerEdit } from '../hooks/usePlayerEdit';
import { usePlayerRecentData } from '../hooks/usePlayerRecentData';
import { usePlayerGroupsData } from '../hooks/usePlayerGroupsData';
import { useCurrencyConverters } from '@/src/pages/crm/hooks';
import { TransactionListItem } from '@/src/entities/transaction/views/TransactionListItem';
import { OrderListItem } from '@/src/entities/order/views/OrderListItem';
import { OrderTariffListItem } from '@/src/entities/order-tariff/views/OrderTariffListItem';
import { OrderProductListItem } from '@/src/entities/order-product/views/OrderProductListItem';
import { OrderComboListItem } from '@/src/entities/order-combo/views/OrderComboListItem';
import { ProductOrderListItem } from '@/src/entities/product-order/views/ProductOrderListItem';
import { SessionListItem } from '@/src/entities/session/views/SessionListItem';
import {
  FormattedDateTime,
  FormattedPhone,
  FormattedPlayerName,
  FormattedTimeMinutes,
} from '@/src/components';

const { TextArea } = Input;

interface PlayerViewProps {
  player: ClubPlayerListFieldsFragment;
}

export const PlayerView: FC<PlayerViewProps> = ({ player: initialPlayer }) => {
  const intl = useIntl();
  const { formatMinor, formatMajor } = useCurrencyConverters();
  const formatAmount = (value: Parameters<typeof formatMinor>[0] | number): string =>
    typeof value === 'number' ? formatMajor(value) : formatMinor(value);
  const t = (id: MessageKey) => intl.formatMessage({ id });
  const containerRef = useRef<HTMLDivElement>(null);

  const [player, setPlayer] = useState<ClubPlayerListFieldsFragment>(initialPlayer);

  useEffect(() => {
    setPlayer(initialPlayer);
  }, [initialPlayer]);

  const playerListData = player;
  const playerData = getFragmentData(PlayerFieldsFragmentDoc, playerListData.player);
  const editHook = usePlayerEdit(player);
  const recentDataHook = usePlayerRecentData(player);
  const groupsDataHook = usePlayerGroupsData(player);

  const [selectedGroupIds, setSelectedGroupIds] = useState<string[]>(() =>
    playerListData.groups.map((g) => {
      const groupData = getFragmentData(PlayerGroupFieldsForPlayersFragmentDoc, g);

      return groupData.id;
    })
  );

  useEffect(() => {
    const currentGroupIds = playerListData.groups.map((g) => {
      const groupData = getFragmentData(PlayerGroupFieldsForPlayersFragmentDoc, g);

      return groupData.id;
    });

    setSelectedGroupIds(currentGroupIds);
  }, [playerListData.groups]);

  // Обновляем локальный state после успешного сохранения
  const handleSave = useCallback(async () => {
    const updatedPlayer = await editHook.save(selectedGroupIds);

    if (updatedPlayer) {
      setPlayer(updatedPlayer);
    }
  }, [editHook, selectedGroupIds]);

  const handleCancel = useCallback(() => {
    editHook.cancelEdit();
    const currentGroupIds = playerListData.groups.map((g) => {
      const groupData = getFragmentData(PlayerGroupFieldsForPlayersFragmentDoc, g);

      return groupData.id;
    });

    setSelectedGroupIds(currentGroupIds);
  }, [editHook, playerListData.groups]);

  const handleStartEdit = useCallback(() => {
    editHook.startEdit();
    const currentGroupIds = playerListData.groups.map((g) => {
      const groupData = getFragmentData(PlayerGroupFieldsForPlayersFragmentDoc, g);

      return groupData.id;
    });

    setSelectedGroupIds(currentGroupIds);
  }, [editHook, playerListData.groups]);

  const totalPlayTimeMinutes = playerListData.totalPlayTimeMinutes;

  return (
    <div ref={containerRef} className="space-y-6">
      <div className="space-y-6">
        <div className="grid grid-cols-2 gap-4">
          <EntityField
            label={t('players.view.playerName')}
            value={
              <span className="text-sm font-medium">
                <FormattedPlayerName
                  name={playerData.name}
                  surname={playerData.surname}
                  fallback={playerData.id}
                />
              </span>
            }
          />
          <EntityField
            label={t('players.view.playerPhone')}
            icon={Phone}
            value={
              <span className="text-sm">
                <FormattedPhone value={playerData.phone} />
              </span>
            }
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <EntityField
            label={t('players.view.playerEmail')}
            icon={Mail}
            value={<span className="text-sm">{playerData.email || '—'}</span>}
          />
          <EntityField
            label={t('players.view.registeredAt')}
            icon={Calendar}
            value={
              <span className="text-sm">
                <FormattedDateTime value={playerListData.createdAt} />
              </span>
            }
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <EntityField
            label={t('players.view.groups')}
            icon={Users}
            value={
              editHook.isEditing ? (
                <LazyLoadSelect
                  mode="multiple"
                  value={selectedGroupIds}
                  onChange={setSelectedGroupIds}
                  placeholder={t('players.filters.groupsPlaceholder')}
                  options={groupsDataHook.groupOptions}
                  maxTagCount="responsive"
                  style={{ width: '100%' }}
                  loadPage={groupsDataHook.loadGroupsPage}
                  loadOne={groupsDataHook.loadGroupOne}
                  disabled={editHook.loading}
                />
              ) : playerListData.groups.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {playerListData.groups.map((group) => {
                    const groupData = getFragmentData(
                      PlayerGroupFieldsForPlayersFragmentDoc,
                      group
                    );

                    return (
                      <Tag key={groupData.id} variant="outlined">
                        {groupData.name}
                      </Tag>
                    );
                  })}
                </div>
              ) : (
                <span className="text-sm text-muted-foreground">
                  {t('players.view.selectGroups')}
                </span>
              )
            }
          />
          <EntityField
            label={t('players.view.lastVisitAt')}
            icon={Calendar}
            value={
              <span className="text-sm">
                {playerListData.lastVisitAt ? (
                  <FormattedDateTime value={playerListData.lastVisitAt} />
                ) : (
                  '—'
                )}
              </span>
            }
          />
        </div>

        <div className="grid grid-cols-1 gap-4">
          <EntityField
            label={t('players.view.notes')}
            icon={FileText}
            value={
              editHook.isEditing ? (
                <TextArea
                  value={editHook.notes}
                  onChange={(e) => editHook.setNotes(e.target.value)}
                  placeholder={t('players.view.notesPlaceholder')}
                  className="resize-none"
                  rows={3}
                  disabled={editHook.loading}
                />
              ) : playerListData.notes ? (
                <span className="text-sm whitespace-pre-wrap">{playerListData.notes}</span>
              ) : (
                <span className="text-sm text-muted-foreground">{t('players.view.noNotes')}</span>
              )
            }
          />
        </div>

        <EntitySection title={t('players.view.financialInfo')}>
          <div className="grid grid-cols-2 gap-4">
            <EntityInfoCard
              icon={Coins}
              label={t('players.table.columns.gamingBalance')}
              value={formatAmount(playerListData.gamingBalance)}
            />
            <EntityInfoCard
              icon={Gift}
              label={t('players.table.columns.bonusBalance')}
              value={formatAmount(playerListData.bonusBalance)}
            />
            <EntityInfoCard
              icon={Wallet}
              label={t('players.table.columns.totalSpent')}
              value={formatAmount(playerListData.totalSpent)}
            />
          </div>
        </EntitySection>

        <EntitySection title={t('players.view.statistics')}>
          <div className="grid grid-cols-2 gap-4">
            <EntityInfoCard
              icon={Clock}
              label={t('players.table.columns.totalPlayTime')}
              value={
                totalPlayTimeMinutes > 0 ? (
                  <FormattedTimeMinutes value={totalPlayTimeMinutes} />
                ) : (
                  '—'
                )
              }
            />
            <EntityInfoCard
              icon={Users}
              label={t('players.view.sessionsCount')}
              value={playerListData.sessionsCount}
            />
          </div>
        </EntitySection>
      </div>

      {recentDataHook.recentTransactions.length > 0 && (
        <div className="space-y-6">
          <EntitySection title={t('players.view.recentTransactions')}>
            <div className="space-y-2">
              {recentDataHook.recentTransactions.map((transaction) => (
                <TransactionListItem key={transaction.id} transaction={transaction} />
              ))}
            </div>
          </EntitySection>
        </div>
      )}

      {recentDataHook.recentOrders.length > 0 && (
        <div className="space-y-6">
          <EntitySection title={t('players.view.recentOrders')}>
            <div className="space-y-2">
              {recentDataHook.recentOrders.map((order) => (
                <OrderListItem key={order.id} order={order} />
              ))}
            </div>
          </EntitySection>
        </div>
      )}

      {recentDataHook.recentPlayerTariffs.length > 0 && (
        <div className="space-y-6">
          <EntitySection title={t('players.view.recentTariffs')}>
            <div className="space-y-2">
              {recentDataHook.recentPlayerTariffs.map((tariff) => (
                <OrderTariffListItem key={tariff.id} orderTariff={tariff} />
              ))}
            </div>
          </EntitySection>
        </div>
      )}

      {recentDataHook.recentPlayerProducts.length > 0 && (
        <div className="space-y-6">
          <EntitySection title={t('players.view.recentProducts')}>
            <div className="space-y-2">
              {recentDataHook.recentPlayerProducts.map((product) => (
                <OrderProductListItem key={product.id} orderProduct={product} />
              ))}
            </div>
          </EntitySection>
        </div>
      )}

      {recentDataHook.recentPlayerCombos.length > 0 && (
        <div className="space-y-6">
          <EntitySection title={t('players.view.recentCombos')}>
            <div className="space-y-2">
              {recentDataHook.recentPlayerCombos.map((combo) => (
                <OrderComboListItem key={combo.id} orderCombo={combo} />
              ))}
            </div>
          </EntitySection>
        </div>
      )}

      {recentDataHook.recentPlayerProductOrders.length > 0 && (
        <div className="space-y-6">
          <EntitySection title={t('players.view.recentProductOrders')}>
            <div className="space-y-2">
              {recentDataHook.recentPlayerProductOrders.map((order) => (
                <ProductOrderListItem key={order.id} barOrder={order} />
              ))}
            </div>
          </EntitySection>
        </div>
      )}

      {recentDataHook.recentSessions.length > 0 && (
        <div className="space-y-6">
          <EntitySection title={t('players.view.recentSessions')}>
            <div className="space-y-2">
              {recentDataHook.recentSessions.map((session) => (
                <SessionListItem key={session.id} session={session} />
              ))}
            </div>
          </EntitySection>
        </div>
      )}

      <DialogFooter className="pt-4 border-t mt-6">
        <div className="flex items-center justify-end w-full">
          <div className="flex items-center gap-3">
            {editHook.isEditing ? (
              <>
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleCancel}
                  disabled={editHook.loading}
                >
                  {t('players.view.cancel')}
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
                    t('players.view.save')
                  )}
                </Button>
              </>
            ) : (
              <>
                <Button type="button" variant="brand" onClick={handleStartEdit}>
                  {t('players.view.edit')}
                </Button>
              </>
            )}
          </div>
        </div>
      </DialogFooter>
    </div>
  );
};
