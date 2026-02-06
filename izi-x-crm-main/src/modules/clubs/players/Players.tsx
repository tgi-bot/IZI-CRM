import React, { useMemo, useState } from 'react';
import type { FC } from 'react';
import { PageContent } from '@/src/pages/crm/components/PageContent';
import { useCurrentClub } from '@/src/pages/crm/hooks';
import { useUrlEntity } from '@/src/core';
import { EntityType } from '@/src/core';
import { usePlayerList } from './hooks/usePlayerList';
import { usePlayerGroupsAssignment } from './hooks/usePlayerGroupsAssignment';
import { usePlayerArchive } from './hooks/usePlayerArchive';
import { PlayersFiltersBarView } from './views/PlayersFiltersBarView';
import { PlayersListView } from './views/PlayersListView';
import { PlayersBulkGroupsDialogView } from './views/PlayersBulkGroupsDialogView';
import { Button, usePlayerGroupSelectLazyLoad } from '@/src/components';
import { Users, X, Archive, UserPlus } from 'lucide-react';
import { useIntl } from 'react-intl';
import type { MessageKey } from '@/src/generated/messages';
import { useCurrentOrganization } from '@/src/pages/crm/hooks';
import { CreateClientModal } from '@/src/components';
import { validateBulkGroupsForm } from './utils/validateBulkGroupsForm';

export const Players: FC = () => {
  const { clubId } = useCurrentClub();
  const { organizationId } = useCurrentOrganization();
  const intl = useIntl();
  const t = (id: MessageKey) => intl.formatMessage({ id });
  const [inventoryView, setInventoryView] = useState<'active' | 'archive'>('active');
  const useList = usePlayerList({ clubId, isDeleted: inventoryView === 'archive' });
  const [selectedPlayerIds, setSelectedPlayerIds] = useState<string[]>([]);
  const [isBulkActionDialogOpen, setIsBulkActionDialogOpen] = useState(false);
  const [bulkActionType, setBulkActionType] = useState<'add' | 'remove' | null>(null);
  const [selectedGroupIds, setSelectedGroupIds] = useState<string[]>([]);
  const [groupIdsError, setGroupIdsError] = useState<string | undefined>(undefined);
  const [isRegisterModalOpen, setIsRegisterModalOpen] = useState(false);
  const orgGroupsLazyLoad = usePlayerGroupSelectLazyLoad({
    organizationId,
    enabled: isBulkActionDialogOpen,
  });
  const groupsAssignment = usePlayerGroupsAssignment({
    clubId,
  });
  const useArchive = usePlayerArchive({
    isDeleted: inventoryView === 'archive',
  });
  const { openEntity } = useUrlEntity({
    entityType: EntityType.PLAYER,
  });
  const filterBarContent = (
    <PlayersFiltersBarView
      filters={useList.filters}
      loadGroupsPage={useList.loadGroupsPage}
      loadGroupOne={useList.loadGroupOne}
    />
  );
  const actions = (
    <>
      <Button
        variant="amber"
        size="icon"
        active={inventoryView === 'archive'}
        onClick={() => setInventoryView(inventoryView === 'active' ? 'archive' : 'active')}
        title={
          inventoryView === 'archive'
            ? intl.formatMessage({ id: 'pageHeader.showActive' })
            : intl.formatMessage({ id: 'pageHeader.showArchive' })
        }
      >
        <Archive size={18} />
      </Button>
      <Button size="sm" variant="brand" onClick={() => setIsRegisterModalOpen(true)}>
        <UserPlus className="h-4 w-4 mr-2" />
        {t('players.actions.register')}
      </Button>
    </>
  );
  const handleBulkAction = (type: 'add' | 'remove') => {
    setBulkActionType(type);
    setSelectedGroupIds([]);
    setGroupIdsError(undefined);
    setIsBulkActionDialogOpen(true);
  };

  const handleBulkActionConfirm = async () => {
    if (!bulkActionType || selectedPlayerIds.length === 0) return;
    const validationResult = validateBulkGroupsForm(selectedGroupIds, intl);

    if (validationResult.ok === false) {
      setGroupIdsError(validationResult.errors.groupIds);

      return;
    }

    await (
      bulkActionType === 'add' ? groupsAssignment.assignGroups : groupsAssignment.removeGroups
    )(selectedPlayerIds, selectedGroupIds);
    setIsBulkActionDialogOpen(false);
    setSelectedPlayerIds([]);
    setBulkActionType(null);
    setSelectedGroupIds([]);
    setGroupIdsError(undefined);
  };

  const handleGroupIdsChange = (ids: string[]) => {
    setSelectedGroupIds(ids);
    if (groupIdsError && ids.length > 0) {
      setGroupIdsError(undefined);
    }
  };

  const handleBulkDialogClose = () => {
    setIsBulkActionDialogOpen(false);
    setSelectedGroupIds([]);
    setBulkActionType(null);
    setGroupIdsError(undefined);
  };

  const handleClearSelection = () => {
    setSelectedPlayerIds([]);
  };

  const hasActiveFilters = useMemo(() => {
    const filters = useList.filters;

    return (
      filters.search.value.trim().length >= 2 ||
      filters.groupIds.value.length > 0 ||
      filters.registeredAtFrom.value !== null ||
      filters.registeredAtTo.value !== null ||
      filters.lastVisitAtFrom.value !== null ||
      filters.lastVisitAtTo.value !== null ||
      filters.gamingBalanceFrom.value !== null ||
      filters.gamingBalanceTo.value !== null ||
      filters.bonusBalanceFrom.value !== null ||
      filters.bonusBalanceTo.value !== null ||
      filters.totalPlayTimeMinutesFrom.value !== null ||
      filters.totalPlayTimeMinutesTo.value !== null ||
      filters.totalSpentFrom.value !== null ||
      filters.totalSpentTo.value !== null ||
      filters.playerIds.value.length > 0
    );
  }, [useList.filters]);
  const bulkActionsBar =
    selectedPlayerIds.length > 0 ? (
      <div className="flex-shrink-0 sticky top-0 z-10 border-b bg-background border-border py-3 px-8 -mx-8 mb-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <span className="text-sm text-muted-foreground">
              {t('players.bulkActions.selected')}: {selectedPlayerIds.length}
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleBulkAction('add')}
              className="gap-2"
            >
              <Users size={16} />
              {t('players.bulkActions.addGroup')}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleBulkAction('remove')}
              className="gap-2"
            >
              <Users size={16} />
              {t('players.bulkActions.removeGroup')}
            </Button>
          </div>
          <Button variant="ghost" size="icon" onClick={handleClearSelection}>
            <X size={16} />
          </Button>
        </div>
      </div>
    ) : null;

  return (
    <>
      <PageContent actions={actions} filters={filterBarContent} scrollable={false}>
        <div className="h-full flex flex-col min-h-0 overflow-hidden">
          {bulkActionsBar}
          <div className="flex-1 min-h-0">
            <PlayersListView
              players={useList.players}
              totalCount={useList.totalCount}
              loading={useList.loading}
              page={useList.page}
              pageSize={useList.pageSize}
              onPageChange={useList.onPageChange}
              onPageSizeChange={useList.onPageSizeChange}
              onRowClick={(player) =>
                openEntity({ playerId: player.playerId, clubId: player.clubId })
              }
              selectedPlayerIds={selectedPlayerIds}
              onSelectionChange={setSelectedPlayerIds}
              onToggleArchive={useArchive.toggleArchive}
              archivingPlayerId={useArchive.archivingPlayerId}
              inventoryView={inventoryView}
              hasActiveFilters={hasActiveFilters}
            />
          </div>
        </div>
      </PageContent>
      {bulkActionType && (
        <PlayersBulkGroupsDialogView
          isOpen={isBulkActionDialogOpen}
          type={bulkActionType}
          selectedCount={selectedPlayerIds.length}
          selectedGroupIds={selectedGroupIds}
          groupIdsError={groupIdsError}
          loading={groupsAssignment.loading}
          loadGroupsPage={orgGroupsLazyLoad.loadPage}
          loadGroupOne={orgGroupsLazyLoad.loadOne}
          handlers={{
            onClose: handleBulkDialogClose,
            onGroupIdsChange: handleGroupIdsChange,
            onConfirm: handleBulkActionConfirm,
          }}
        />
      )}
      <CreateClientModal
        isOpen={isRegisterModalOpen}
        onClose={() => setIsRegisterModalOpen(false)}
        clubId={clubId}
        organizationId={organizationId}
      />
    </>
  );
};
