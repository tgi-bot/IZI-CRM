import React from 'react';
import type { FC } from 'react';
import { Link } from 'react-router-dom';
import { LucideIcon } from 'lucide-react';
import { cn } from '@/src/components';
import { useTheme } from '@/src/core';

export interface SidebarItemProps {
  id: string;
  icon: LucideIcon;
  label: string;
  isActive: boolean;
  to: string;
  isCollapsed?: boolean;
  /** Rendered next to label (e.g. "Закрыта смена" or timer for shift) */
  badge?: React.ReactNode;
}
export const SidebarItem: FC<SidebarItemProps> = ({
  icon: Icon,
  label,
  isActive,
  to,
  isCollapsed = false,
  badge,
}) => {
  const { isLightTheme } = useTheme();

  const baseClassName =
    'w-full flex items-center gap-3 px-3 py-3 rounded-xl transition-all group relative';
  const activeClassName = isLightTheme
    ? 'bg-brand ring-1 ring-brand/30'
    : 'bg-brand/10 text-brand ring-1 ring-brand/20';
  const inactiveClassName =
    'text-gray-500 dark:text-dark-muted hover:bg-gray-50 dark:hover:bg-white/5 hover:text-gray-900 dark:hover:text-white';

  const className = cn(
    baseClassName,
    isCollapsed && 'justify-center',
    isActive ? activeClassName : inactiveClassName
  );

  const iconClassName = cn(
    'transition-all duration-300 flex-shrink-0',
    isActive
      ? isLightTheme
        ? 'text-gray-900'
        : 'text-brand'
      : isLightTheme
        ? 'text-gray-500 group-hover:text-gray-900 group-hover:scale-110'
        : 'dark:text-dark-muted dark:group-hover:text-white group-hover:scale-110'
  );

  const labelClassName = cn(
    'text-sm font-semibold tracking-wide',
    isActive && (isLightTheme ? 'text-gray-900' : 'text-white')
  );

  return (
    <Link to={to} className={className} title={isCollapsed ? label : undefined}>
      <span className={iconClassName}>
        <Icon size={18} />
      </span>

      {!isCollapsed && (
        <>
          <span className={labelClassName}>{label}</span>
          {badge != null && <span className="ml-auto flex-shrink-0">{badge}</span>}
        </>
      )}

      {isActive && isCollapsed && (
        <div className="absolute left-0 w-1 h-6 bg-brand rounded-r-full shadow-[2px_0_8px_rgba(199,247,66,0.6)]" />
      )}
    </Link>
  );
};
