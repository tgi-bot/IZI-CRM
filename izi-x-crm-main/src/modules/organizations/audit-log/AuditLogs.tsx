import React, { Suspense, useState } from 'react';
import type { FC } from 'react';
import { PageContent } from '@/src/pages/crm/components/PageContent';
import { useAuditLog } from './hooks/useAuditLog';
import { AuditLogFiltersBarView } from './views/AuditLogFiltersBarView';
import { AuditLogTableView } from './views/AuditLogTableView';
import { EntityLoading } from '@/src/components';
import { ClubProvider } from '@/src/pages/crm/hooks';
import { EntityOverlay } from '@/src/core';
import { AuditLogDetailsModal } from './components/AuditLogDetailsModal';
import { useClubWithConfigs } from './hooks/useClubWithConfigs';
import type { MockAuditLog } from './mocks';

/**
 * Component that loads club and renders EntityOverlay with ClubProvider
 * Uses Suspense for club loading
 */
const AuditLogsEntityOverlayWithClub: FC<{ clubId: string; orgId: string }> = ({
  clubId,
  orgId: _orgId,
}) => {
  const { club, cashbox } = useClubWithConfigs(clubId);

  return (
    <ClubProvider
      club={club}
      clubs={[{ id: club.id, name: club.name }]}
      cashboxConfig={{
        adapter: cashbox.adapter,
        countryCode: cashbox.countryCode,
        cashier: { value: cashbox.cashierName },
      }}
    >
      <EntityOverlay />
    </ClubProvider>
  );
};

/**
 * Component that renders EntityOverlay without club (for audit logs without clubId)
 */
const AuditLogsEntityOverlayWithoutClub: FC = () => {
  return <EntityOverlay />;
};

/**
 * Component that determines if club is needed and renders appropriate overlay
 * Uses Suspense via useCurrentEntity
 */
const AuditLogsEntityOverlay: FC<{ selected: MockAuditLog | null }> = ({ selected }) => {
  const clubId = selected?.clubId ?? null;
  const orgId = selected?.orgId ?? null;

  if (!clubId || !orgId) {
    return <AuditLogsEntityOverlayWithoutClub />;
  }

  return (
    <Suspense fallback={<EntityLoading />}>
      <AuditLogsEntityOverlayWithClub clubId={clubId} orgId={orgId} />
    </Suspense>
  );
};

/**
 * AuditLogs module
 * Displays audit log for organizations
 * Uses PageContent for page layout
 */
export const AuditLogs: FC = () => {
  const {
    items: auditLogs,
    filters,
    patchFilters,
    resetFilters,
    hasActiveFilters,
    loading,
    error,
    pagination,
    setPage,
    setLimit,
  } = useAuditLog();
  const [selectedAuditLog, setSelectedAuditLog] = useState<MockAuditLog | null>(null);

  return (
    <>
      <PageContent
        filters={
          <AuditLogFiltersBarView
            filters={filters}
            onFiltersChange={patchFilters}
            onReset={resetFilters}
            hasActiveFilters={hasActiveFilters}
          />
        }
      >
        <AuditLogTableView
          auditLogs={auditLogs}
          loading={loading}
          error={error}
          totalCount={pagination.total}
          page={pagination.page}
          pageSize={pagination.limit}
          onPageChange={setPage}
          onPageSizeChange={setLimit}
          onAuditLogClick={setSelectedAuditLog}
        />
      </PageContent>

      <AuditLogDetailsModal
        isOpen={selectedAuditLog !== null}
        auditLog={selectedAuditLog}
        onClose={() => setSelectedAuditLog(null)}
      />

      {/* Keep EntityOverlay mounted to allow opening related entity cards from the details modal */}
      <Suspense fallback={null}>
        <AuditLogsEntityOverlay selected={selectedAuditLog} />
      </Suspense>
    </>
  );
};
