import React from 'react';
import type { FC } from 'react';
import { cn } from '@/src/components';

export interface SidebarSectionProps {
  title: string;
  isCollapsed?: boolean;
  hidden?: boolean;
  className?: string;
}
export const SidebarSection: FC<SidebarSectionProps> = ({
  title,
  isCollapsed = false,
  hidden = false,
  className,
}) => {
  if (isCollapsed || hidden) {
    return null;
  }

  return (
    <div className={cn('px-4 py-2', className)}>
      <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
        {title}
      </span>
    </div>
  );
};
