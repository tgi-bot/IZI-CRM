import React from 'react';
import type { ReactNode } from 'react';
import { SessionCard } from './SessionCard';
import { HoldCard } from './HoldCard';
import type { TimelineCardVm } from '../timelineViewModelTypes';

interface TimelineRowProps {
  timelineWidth: number;
  halfHourWidth: number;
  cards: TimelineCardVm[];
  onSessionClick?: (sessionId: string) => void;
  onHoldClick?: (holdId: string) => void;
}

export function TimelineRow({
  timelineWidth,
  halfHourWidth,
  cards,
  onSessionClick,
  onHoldClick,
}: TimelineRowProps): ReactNode {
  return (
    <div className="h-[56px] border-b border-border flex relative group/row">
      <div
        className="h-full shrink-0 pointer-events-none"
        style={{
          width: timelineWidth,
          backgroundImage: `repeating-linear-gradient(to right, hsl(var(--border)) 0px, hsl(var(--border)) 1px, transparent 1px, transparent ${halfHourWidth}px)`,
        }}
      />

      {cards.map((card) => {
        if (card.kind === 'session') {
          return (
            <SessionCard
              key={card.key}
              sessionId={card.sessionId}
              sessionDeviceId={card.sessionDeviceId}
              statusLabel={card.statusLabel}
              colorClass={card.colorClass}
              clamped={card.clamped}
              onClick={onSessionClick || (() => {})}
            />
          );
        }

        return (
          <HoldCard
            key={card.key}
            holdId={card.holdId}
            reason={card.reason}
            clamped={card.clamped}
            onClick={onHoldClick || (() => {})}
          />
        );
      })}
    </div>
  );
}
