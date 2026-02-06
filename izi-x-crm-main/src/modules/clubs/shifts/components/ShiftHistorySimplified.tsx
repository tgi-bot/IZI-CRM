import React from 'react';
import { ShiftDashboardModeProvider } from '../context/ShiftDashboardModeContext';
import { ShiftHistory } from './ShiftHistory';

export const ShiftHistorySimplified: React.FC = () => (
  <ShiftDashboardModeProvider simplified>
    <ShiftHistory />
  </ShiftDashboardModeProvider>
);
