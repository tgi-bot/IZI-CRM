import React from 'react';
import { ShiftDashboardModeProvider } from '../context/ShiftDashboardModeContext';
import { ShiftDashboard } from './ShiftDashboard';

export const ShiftDashboardSimplified: React.FC = () => (
  <ShiftDashboardModeProvider simplified>
    <ShiftDashboard />
  </ShiftDashboardModeProvider>
);
