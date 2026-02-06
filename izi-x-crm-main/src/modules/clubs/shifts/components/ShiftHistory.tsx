import React from 'react';
import { PageContent } from '@/src/pages/crm/components/PageContent';
import { ShiftHistoryView } from '../views/ShiftHistoryView';

export const ShiftHistory: React.FC = () => {
  return (
    <PageContent>
      <ShiftHistoryView />
    </PageContent>
  );
};
