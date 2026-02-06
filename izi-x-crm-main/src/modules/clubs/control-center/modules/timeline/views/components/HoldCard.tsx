import React from 'react';
import type { ReactNode } from 'react';

interface HoldCardProps {
  holdId: string;
  reason: string;
  clamped: { left: number; width: number };
  onClick: (holdId: string) => void;
}

export function HoldCard({ holdId, reason, clamped, onClick }: HoldCardProps): ReactNode {
  return (
    <button
      key={holdId}
      onClick={() => onClick(holdId)}
      className="absolute top-2 bottom-2 bg-amber-500/20 border-2 border-amber-500/60 rounded-md cursor-pointer overflow-hidden shadow-sm hover:shadow-md transition-all duration-200 ease-in-out backdrop-blur-sm"
      style={{
        left: clamped.left,
        width: clamped.width,
      }}
      title={reason}
    >
      <div className="px-2 py-1.5 text-xs text-amber-700 dark:text-amber-600 font-semibold truncate h-full flex items-center overflow-hidden">
        {reason}
      </div>
    </button>
  );
}
