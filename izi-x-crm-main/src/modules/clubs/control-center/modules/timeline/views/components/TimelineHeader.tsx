import React from 'react';
import type { ReactNode } from 'react';
import type { TimelineHeaderItemVm } from '../timelineViewModelTypes';

interface TimelineHeaderProps {
  items: TimelineHeaderItemVm[];
}

export function TimelineHeader({ items }: TimelineHeaderProps): ReactNode {
  return (
    <div className="flex min-w-max relative">
      {items.map((item) => {
        return (
          <div
            key={item.key}
            className="w-[120px] border-r border-border h-14 flex flex-col items-center justify-center bg-card shrink-0"
          >
            {item.dayLabel && (
              <span className="text-[10px] font-bold text-muted-foreground uppercase">
                {item.dayLabel}
              </span>
            )}
            <span className="text-[11px] font-bold text-foreground">{item.display}</span>
          </div>
        );
      })}
    </div>
  );
}
