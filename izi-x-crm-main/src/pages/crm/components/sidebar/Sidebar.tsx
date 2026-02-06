import React, { Fragment } from 'react';
import type { FC, ReactNode } from 'react';
import { useParams, useLocation } from 'react-router-dom';
import { cn } from '@/src/components';
import { useSidebar } from './SidebarContext';
import { SidebarItem } from './SidebarItem';
import { SidebarSection } from './SidebarSection';
import type { SectionConfig, ShiftStatusPayload } from '../../config/types';
import { formatShiftDuration } from '@/src/modules/clubs/shifts/hooks/useCurrentShiftStatus';

export interface SidebarProps {
  sections: SectionConfig[];
  switcher?: ReactNode;
  shiftStatus?: ShiftStatusPayload;
}
export const Sidebar: FC<SidebarProps> = ({ sections, switcher, shiftStatus }) => {
  const { sidebarCollapsed } = useSidebar();
  const { organizationId, clubId } = useParams<{
    organizationId?: string;
    clubId?: string;
  }>();
  const location = useLocation();

  const entityId = organizationId || clubId;
  const pathSegments = location.pathname.split('/').filter(Boolean);
  const defaultPageId = sections[0]?.items[0]?.pages[0]?.id;
  const currentPageId = pathSegments[2] ?? defaultPageId;

  return (
    <aside
      className={cn(
        'h-full bg-white dark:bg-dark-card border-r border-gray-200 dark:border-dark-border flex flex-col transition-all duration-300 shrink-0',
        sidebarCollapsed ? 'w-20' : 'w-72'
      )}
    >
      {switcher}

      {sections.length > 0 && (
        <nav className="flex-1 overflow-y-auto px-4 mt-8 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] pb-10">
          <ul className="space-y-1.5">
            {sections.map((section, sectionIndex) => (
              <Fragment key={section.title}>
                <SidebarSection
                  title={section.title}
                  isCollapsed={sidebarCollapsed}
                  hidden={sections.length <= 1}
                  className={sectionIndex > 0 ? 'mt-4' : undefined}
                />
                {section.items.map((item) => {
                  const firstPage = item.pages[0];
                  const to = entityId
                    ? `/${organizationId ? 'orgs' : 'clubs'}/${entityId}/${firstPage.id}`
                    : '#';
                  const isActive = currentPageId
                    ? item.pages.some((p) => p.id === currentPageId)
                    : false;

                  const badge =
                    shiftStatus && (item.title === 'Смена' || item.title === 'Смена v2')
                      ? shiftStatus.isShiftOpen && shiftStatus.shiftDurationSeconds != null
                        ? (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-md border border-green-500/25 bg-green-500/10 text-xs font-medium font-mono tabular-nums text-green-700 dark:text-green-400 dark:border-green-400/25 dark:bg-green-400/10">
                              {formatShiftDuration(shiftStatus.shiftDurationSeconds)}
                            </span>
                          )
                        : (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-md border border-red-400/30 bg-red-400/10 text-xs font-medium text-red-700/90 dark:text-red-400/90 dark:border-red-500/25 dark:bg-red-500/10">
                              Закрыта
                            </span>
                          )
                      : undefined;

                  return (
                    <li key={item.title}>
                      <SidebarItem
                        id={firstPage.id}
                        icon={item.icon}
                        label={item.title}
                        isActive={isActive}
                        to={to}
                        isCollapsed={sidebarCollapsed}
                        badge={badge}
                      />
                    </li>
                  );
                })}
              </Fragment>
            ))}
          </ul>
        </nav>
      )}
    </aside>
  );
};
