import React, { createContext, useContext } from 'react';

export interface ShiftDashboardModeContextValue {
  simplified: boolean;
}

const defaultValue: ShiftDashboardModeContextValue = { simplified: false };

const ShiftDashboardModeContext = createContext<ShiftDashboardModeContextValue>(defaultValue);

export function useShiftDashboardMode(): ShiftDashboardModeContextValue {
  return useContext(ShiftDashboardModeContext);
}

export const ShiftDashboardModeProvider: React.FC<{
  simplified: boolean;
  children: React.ReactNode;
}> = ({ simplified, children }) => {
  const value = React.useMemo(() => ({ simplified }), [simplified]);
  return (
    <ShiftDashboardModeContext.Provider value={value}>
      {children}
    </ShiftDashboardModeContext.Provider>
  );
};
