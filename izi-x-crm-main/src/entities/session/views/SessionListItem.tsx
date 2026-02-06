import React, { useEffect, useState } from 'react';
import type { FC } from 'react';
import { EntityType } from '@/src/entities/types';
import { useUrlEntity } from '@/src/core';
import { EntityListItem } from '@/src/components';
import { SessionStatus, type SessionFieldsFragment } from '@graphql/generated/graphql';
import { getSessionDurationSeconds } from '../utils/getSessionDuration';
import { FormattedDateTime, FormattedDurationWithSeconds, FormattedEnum } from '@/src/components';

interface SessionListItemProps {
  session: SessionFieldsFragment;
}

export const SessionListItem: FC<SessionListItemProps> = ({ session }) => {
  const { openEntity } = useUrlEntity({
    entityType: EntityType.SESSION,
  });

  const [currentTimeMs, setCurrentTimeMs] = useState(() => Date.now());

  useEffect(() => {
    if (session.status !== SessionStatus.Active && session.status !== SessionStatus.Started) {
      return;
    }

    const interval = setInterval(() => {
      setCurrentTimeMs(Date.now());
    }, 1000);

    return () => clearInterval(interval);
  }, [session.status]);

  const handleClick = () => {
    openEntity({ id: session.id });
  };

  const isActive =
    session.status === SessionStatus.Active || session.status === SessionStatus.Started;

  const activeSeconds =
    getSessionDurationSeconds({
      status: session.status,
      plannedStartAt: session.plannedStartAt,
      plannedEndAt: session.plannedEndAt,
      actualEndAt: session.actualEndAt,
      nowMs: currentTimeMs,
    }) ?? 0;

  return (
    <EntityListItem
      primaryText={<FormattedDateTime value={session.plannedStartAt} />}
      rightContent={
        isActive ? (
          <div className="font-mono text-sm text-emerald-500">
            <FormattedDurationWithSeconds value={activeSeconds} />
          </div>
        ) : (
          <FormattedEnum enum={SessionStatus} value={session.status} />
        )
      }
      onClick={handleClick}
    />
  );
};
