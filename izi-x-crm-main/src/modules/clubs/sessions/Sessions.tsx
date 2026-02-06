import React from 'react';
import type { FC } from 'react';
import { useSessionList } from './hooks/useSessionList';
import { SessionsFiltersBarView } from './views/SessionsFiltersBarView';
import { SessionsTableView } from './views/SessionsTableView';
import { PageContent } from '@/src/pages/crm/components/PageContent';
import { useUrlEntity } from '@/src/core';
import { EntityType } from '@/src/core';
import { useNowTicker } from './hooks/useNowTicker';

export const Sessions: FC = () => {
  const useList = useSessionList();
  const currentTimeMs = useNowTicker();
  const { openEntity } = useUrlEntity({
    entityType: EntityType.SESSION,
  });
  const hasActiveFilters =
    useList.filters.status.value !== null ||
    useList.filters.dateFrom.value !== null ||
    useList.filters.dateTo.value !== null ||
    useList.filters.playerId.value !== null ||
    useList.filters.deviceIds.value.length > 0;

  return (
    <PageContent filters={<SessionsFiltersBarView filters={useList.filters} />} scrollable={false}>
      <div className="h-full flex flex-col min-h-0">
        <SessionsTableView
          sessions={useList.sessions}
          totalCount={useList.totalCount}
          loading={useList.loading}
          page={useList.pagination.page}
          pageSize={useList.pagination.limit}
          onPageChange={useList.onPageChange}
          onPageSizeChange={useList.onPageSizeChange}
          onSessionClick={openEntity}
          currentTimeMs={currentTimeMs}
          hasActiveFilters={hasActiveFilters}
        />
      </div>
    </PageContent>
  );
};
