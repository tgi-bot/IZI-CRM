import React from 'react';
import type { FC, HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/src/components';

interface EntitySectionProps extends HTMLAttributes<HTMLDivElement> {
  title?: string;
  children: ReactNode;
}

export const EntitySection: FC<EntitySectionProps> = ({ title, children, className, ...props }) => {
  return (
    <div className={cn('space-y-4', className)} {...props}>
      {title && <h3 className="text-sm font-semibold text-foreground">{title}</h3>}
      {children}
    </div>
  );
};
