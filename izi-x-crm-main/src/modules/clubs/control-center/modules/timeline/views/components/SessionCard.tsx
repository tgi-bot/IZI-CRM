import React from 'react';
import type { ReactNode } from 'react';
import { cn } from '@/src/components';

interface SessionCardProps {
  sessionId: string;
  sessionDeviceId: string;
  statusLabel: string;
  colorClass: string;
  clamped: { left: number; width: number };
  onClick: (sessionId: string) => void;
}

export function SessionCard({
  sessionId,
  sessionDeviceId,
  statusLabel,
  colorClass,
  clamped,
  onClick,
}: SessionCardProps): ReactNode {
  return (
    <button
      key={sessionDeviceId}
      onClick={() => onClick(sessionId)}
      className={cn(
        'absolute top-2 bottom-2 rounded-md border-2 cursor-pointer overflow-hidden',
        'shadow-sm hover:shadow-md',
        'transition-all duration-200 ease-in-out',
        'backdrop-blur-sm',
        colorClass
      )}
      style={{
        left: clamped.left,
        width: clamped.width,
      }}
      title={`${statusLabel} - ${sessionId}`}
    >
      <div className="px-2 py-1.5 text-xs font-semibold truncate h-full flex items-center overflow-hidden">
        {statusLabel}
      </div>
    </button>
  );
}
