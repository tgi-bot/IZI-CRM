import React from 'react';
import type { FC, HTMLAttributes, ReactNode } from 'react';
import { LucideIcon } from 'lucide-react';
import { Card, CardContent } from '@/src/components';
import { cn } from '@/src/components';

interface EntityInfoCardProps extends HTMLAttributes<HTMLDivElement> {
  icon: LucideIcon;
  label: string;
  value: ReactNode;
  iconSize?: number;
  warning?: boolean;
}

export const EntityInfoCard: FC<EntityInfoCardProps> = ({
  icon: Icon,
  label,
  value,
  iconSize = 16,
  warning = false,
  className,
  ...props
}) => {
  return (
    <Card className={cn('bg-muted/30', warning && 'border-amber-500/50', className)} {...props}>
      <CardContent className="p-4">
        <div className="flex items-center gap-2 mb-2">
          <Icon size={iconSize} className="text-muted-foreground" />
          <label className="text-xs text-muted-foreground">{label}</label>
        </div>
        <div className={cn('text-lg font-semibold', warning && 'text-amber-500')}>{value}</div>
      </CardContent>
    </Card>
  );
};
