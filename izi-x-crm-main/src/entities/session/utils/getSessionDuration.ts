import { SessionStatus } from '@graphql/generated/graphql';

export interface SessionDurationParams {
  status: SessionStatus;
  plannedStartAt: string;
  plannedEndAt: string;
  actualEndAt?: string | null;
  nowMs?: number;
}

export function getSessionDurationSeconds(p: SessionDurationParams): number | null {
  const startMs = Date.parse(p.plannedStartAt);

  if (!Number.isFinite(startMs)) return null;

  // Prefer actual end if present
  const endMs = p.actualEndAt ? Date.parse(p.actualEndAt) : undefined;

  if (p.actualEndAt && !Number.isFinite(endMs)) return null;
  if (typeof endMs === 'number') return Math.max(0, Math.floor((endMs - startMs) / 1000));

  // For active sessions allow "now"
  if (
    (p.status === SessionStatus.Active || p.status === SessionStatus.Started) &&
    typeof p.nowMs === 'number'
  ) {
    return Math.max(0, Math.floor((p.nowMs - startMs) / 1000));
  }

  const plannedEndMs = Date.parse(p.plannedEndAt);

  if (!Number.isFinite(plannedEndMs)) return null;

  return Math.max(0, Math.floor((plannedEndMs - startMs) / 1000));
}
