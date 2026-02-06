import React, { ReactNode, createContext, useContext } from 'react';
import type { FC } from 'react';
import { useStorageState } from '@/src/core';

const SIDEBAR_COLLAPSED_KEY = 'sidebarCollapsed';

interface SidebarContextValue {
  sidebarCollapsed: boolean;
  setSidebarCollapsed: (collapsed: boolean) => void;
}
const SidebarContext = createContext<SidebarContextValue | undefined>(undefined);

export const useSidebar = (): SidebarContextValue => {
  const context = useContext(SidebarContext);

  if (!context) {
    throw new Error('useSidebar must be used within SidebarProvider');
  }

  return context;
};

interface SidebarProviderProps {
  children: ReactNode;
}
export const SidebarProvider: FC<SidebarProviderProps> = ({ children }) => {
  const [sidebarCollapsed, setSidebarCollapsed] = useStorageState<boolean>(
    SIDEBAR_COLLAPSED_KEY,
    false
  );

  return (
    <SidebarContext.Provider value={{ sidebarCollapsed, setSidebarCollapsed }}>
      {children}
    </SidebarContext.Provider>
  );
};
