import React, { createContext, useContext } from 'react';
import type { FC, ReactNode } from 'react';
import type { PageConfig, SectionItemConfig } from '../config/types';

interface PageConfigContextType {
  page: PageConfig;
  section?: SectionItemConfig;
}

const PageConfigContext = createContext<PageConfigContextType | undefined>(undefined);

export const PageConfigProvider: FC<{
  page: PageConfig;
  section?: SectionItemConfig;
  children: ReactNode;
}> = ({ page, section, children }) => (
  <PageConfigContext.Provider value={{ page, section }}>{children}</PageConfigContext.Provider>
);

export const usePageConfig = (): PageConfigContextType => {
  const context = useContext(PageConfigContext);

  if (!context) {
    throw new Error('usePageConfig must be used within PageConfigProvider');
  }

  return context;
};
