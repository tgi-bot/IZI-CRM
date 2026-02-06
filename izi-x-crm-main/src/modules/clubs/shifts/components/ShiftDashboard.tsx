import React from 'react';
import { PageContent } from '@/src/pages/crm/components/PageContent';
import { useCurrentClub } from '@/src/pages/crm/hooks';
import { useShiftDashboard } from '../hooks/useShiftDashboard';
import { ShiftDashboardView } from '../views/ShiftDashboardView';
import { ShiftActions } from '../views/components/ShiftActions';

export const ShiftDashboard: React.FC = () => {
  const { clubId } = useCurrentClub();
  const {
    shift,
    metrics,
    loading,
    error,
    shiftDuration,
    canManageShift,
    handleOperation,
  } = useShiftDashboard();

  return (
    <PageContent
      scrollable={true}
      actions={
        <ShiftActions
          shiftStatus={shift?.status ?? null}
          shiftDuration={shiftDuration}
          shiftStartTime={shift?.startTime ?? null}
          canManageShift={canManageShift}
          onOperation={handleOperation}
          cashbox={metrics?.cashbox}
          financialMetrics={metrics?.financial}
        />
      }
    >
      <ShiftDashboardView
        shift={shift}
        metrics={metrics}
        loading={loading}
        error={error}
      />
    </PageContent>
  );
};
