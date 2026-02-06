import React from 'react';
import type { FC, HTMLAttributes, ReactNode } from 'react';
import { LucideIcon } from 'lucide-react';
import { cn } from '@/src/components';

interface EntityFieldProps extends HTMLAttributes<HTMLDivElement> {
  label: string;
  value: ReactNode;
  icon?: LucideIcon;
  iconSize?: number;
}

export const EntityField: FC<EntityFieldProps> = ({
  label,
  value,
  icon: Icon,
  iconSize = 14,
  className,
  ...props
}) => {
  return (
    <div className={cn('', className)} {...props}>
      <label className="text-xs text-muted-foreground mb-1 block flex items-center gap-1.5">
        {Icon && <Icon size={iconSize} />}
        {label}
      </label>
      <div className="text-sm">{value}</div>
    </div>
  );
};
