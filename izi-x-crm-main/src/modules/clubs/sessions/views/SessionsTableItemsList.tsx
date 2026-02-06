import React, { useState } from 'react';
import type { FC, ReactNode } from 'react';

interface ItemsListProps {
  items: Array<{ id?: string; name: string }>;
  maxVisible?: number;
  icon?: ReactNode;
  showMoreText: (remainingCount: number) => string;
  hideText: string;
}

export const ItemsList: FC<ItemsListProps> = ({
  items,
  maxVisible = 1,
  icon,
  showMoreText,
  hideText,
}) => {
  const [showAll, setShowAll] = useState(false);

  if (items.length === 0) {
    return <span className="text-muted-foreground text-sm">-</span>;
  }

  const visibleItems = showAll ? items : items.slice(0, maxVisible);
  const remainingCount = items.length - maxVisible;

  return (
    <div className="flex flex-col gap-1">
      {visibleItems.map((item, idx) => (
        <div key={item.id || idx} className="flex items-center gap-2">
          {icon && <div className="p-1.5 rounded-lg bg-muted text-muted-foreground">{icon}</div>}
          <span className="text-sm font-medium">{item.name}</span>
        </div>
      ))}
      {!showAll && remainingCount > 0 && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            setShowAll(true);
          }}
          className="text-xs text-primary hover:underline text-left"
        >
          {showMoreText(remainingCount)}
        </button>
      )}
      {showAll && remainingCount > 0 && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            setShowAll(false);
          }}
          className="text-xs text-muted-foreground hover:underline text-left"
        >
          {hideText}
        </button>
      )}
    </div>
  );
};
