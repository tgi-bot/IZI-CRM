import React from 'react';
import type { FC, ReactNode } from 'react';

interface WarehouseOperationStickyLayoutProps {
  children: ReactNode;
  footer: ReactNode;
}

export const WarehouseOperationStickyLayout: FC<WarehouseOperationStickyLayoutProps> = ({
  children,
  footer,
}) => {
  return (
    <div className="-mx-8 -my-4 flex flex-1 flex-col min-h-0">
      <div className="flex-1 min-h-0 overflow-y-auto px-8 py-4">{children}</div>

      <div className="shrink-0 border-t bg-background border-border shadow-lg px-8 py-4 space-y-4">
        {footer}
      </div>
    </div>
  );
};
