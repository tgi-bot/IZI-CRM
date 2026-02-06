import React from 'react';
import type { FC, ReactNode } from 'react';
import { Empty } from 'antd';
import { LucideIcon } from 'lucide-react';

export interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description?: string;
  action?: ReactNode;
}
export const EmptyState: FC<EmptyStateProps> = ({ icon: Icon, title, description, action }) => {
  return (
    <Empty
      image={<Icon size={64} className="text-muted-foreground opacity-40" />}
      description={
        <div>
          <p className="text-sm font-medium mb-1 text-muted-foreground">{title}</p>
          {description && <p className="text-xs text-muted-foreground">{description}</p>}
        </div>
      }
    >
      {action}
    </Empty>
  );
};
