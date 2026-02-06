import React from 'react';
import type { FC, ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft } from 'lucide-react';
import { useAppRouter } from '@/src/core';
import { useSidebar } from '../sidebar';
import { Sidebar } from '../sidebar';
import { Button, LanguageSwitcher, ThemeSwitcher, ViewSwitcher } from '@/src/components';
import { UserProfile } from '../user-profile';
import { useIntl } from 'react-intl';
import type { SectionConfig, ShiftStatusPayload } from '../../config/types';
import logoFull from '@/src/assets/icons/logo-full.svg';

export interface CrmLayoutProps {
  activeTab: 'clubs' | 'organizations';
  sections?: SectionConfig[];
  switcher?: ReactNode;
  hasClubs?: boolean;
  shiftStatus?: ShiftStatusPayload;
  children: ReactNode;
}
export const CrmLayout: FC<CrmLayoutProps> = ({
  activeTab,
  sections = [],
  switcher,
  hasClubs = true,
  shiftStatus,
  children,
}) => {
  const router = useAppRouter();
  const intl = useIntl();
  const { sidebarCollapsed, setSidebarCollapsed } = useSidebar();

  const disabledViews: Array<'clubs' | 'organizations'> = hasClubs ? [] : ['clubs'];

  const handleViewChange = (view: 'clubs' | 'organizations') => {
    if (view === 'organizations') {
      router.navigate.crmOrgs();
    } else {
      router.navigate.crmClubs();
    }
  };

  const handleToggleSidebar = (): void => {
    setSidebarCollapsed(!sidebarCollapsed);
  };

  return (
    <>
      <div className="flex flex-col h-screen overflow-hidden font-sans bg-gray-50 dark:bg-dark-bg text-foreground">
        <nav className="w-full border-b relative bg-white dark:bg-dark-card transition-all duration-200 ease-in-out border-border">
          <div className="w-full px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-3 h-16 items-center min-w-0">
              <div className="flex items-center gap-4 shrink-0">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={handleToggleSidebar}
                  aria-label={sidebarCollapsed ? 'Открыть меню' : 'Закрыть меню'}
                >
                  <ChevronLeft
                    size={20}
                    className={`transition-transform duration-200 ${
                      sidebarCollapsed ? 'rotate-180' : ''
                    }`}
                  />
                </Button>

                <Link to="/" className="flex items-center">
                  <img src={logoFull} alt="IZI.IS" className="h-6" />
                </Link>
              </div>

              <div className="flex justify-center min-w-0 overflow-hidden">
                <div className="hidden md:inline-flex">
                  <ViewSwitcher
                    value={activeTab}
                    onChange={handleViewChange}
                    disabled={disabledViews}
                    disabledTooltips={
                      hasClubs
                        ? undefined
                        : { clubs: intl.formatMessage({ id: 'common.viewSwitcher.clubsDisabled' }) }
                    }
                  />
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0 justify-end">
                <LanguageSwitcher />
                <ThemeSwitcher />
                <UserProfile />
              </div>
            </div>
          </div>
        </nav>

        <div className="flex flex-1 overflow-hidden min-w-0">
          <Sidebar sections={sections} switcher={switcher} shiftStatus={shiftStatus} />

          <main className="flex-1 relative flex flex-col bg-gray-50 dark:bg-dark-bg min-w-0">
            <div className="flex-1 flex flex-col min-h-0">
              <div className="flex-1 min-h-0 overflow-y-auto">{children}</div>
            </div>
          </main>
        </div>
      </div>
    </>
  );
};
