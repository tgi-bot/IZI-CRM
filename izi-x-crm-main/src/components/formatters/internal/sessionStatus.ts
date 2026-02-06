import { Calendar, PlayCircle, CheckCircle, Timer, LucideIcon } from 'lucide-react';
import type { IntlShape } from 'react-intl';
import { SessionStatus } from '@graphql/generated/graphql';
import type { MessageKey } from '@/src/generated/messages';
import { mapEnumStrict } from './mapEnumStrict';

export const SESSION_STATUS_LABEL_IDS: Record<SessionStatus, MessageKey> = {
  [SessionStatus.Pending]: 'formatters.sessionStatus.pending',
  [SessionStatus.Active]: 'formatters.sessionStatus.active',
  [SessionStatus.Started]: 'formatters.sessionStatus.started',
  [SessionStatus.Ended]: 'formatters.sessionStatus.ended',
} satisfies Record<SessionStatus, MessageKey>;
export const SESSION_STATUS_TIMELINE_LABEL_IDS: Record<SessionStatus, MessageKey> = {
  [SessionStatus.Pending]: 'formatters.sessionStatus.timeline.pending',
  [SessionStatus.Active]: 'formatters.sessionStatus.timeline.active',
  [SessionStatus.Started]: 'formatters.sessionStatus.timeline.started',
  [SessionStatus.Ended]: 'formatters.sessionStatus.timeline.ended',
} satisfies Record<SessionStatus, MessageKey>;
export interface SessionStatusMeta {
  icon: LucideIcon;
  className: string;
  labelKey: MessageKey;
}
export const SESSION_STATUS_META: Record<SessionStatus, SessionStatusMeta> = {
  [SessionStatus.Pending]: {
    icon: Calendar,
    className: 'bg-amber-500/10 text-amber-500 border-amber-500/20',
    labelKey: SESSION_STATUS_LABEL_IDS[SessionStatus.Pending],
  },
  [SessionStatus.Active]: {
    icon: PlayCircle,
    className: 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20',
    labelKey: SESSION_STATUS_LABEL_IDS[SessionStatus.Active],
  },
  [SessionStatus.Started]: {
    icon: Timer,
    className: 'bg-blue-500/10 text-blue-500 border-blue-500/20',
    labelKey: SESSION_STATUS_LABEL_IDS[SessionStatus.Started],
  },
  [SessionStatus.Ended]: {
    icon: CheckCircle,
    className: 'bg-slate-500/10 text-slate-500 border-slate-500/20',
    labelKey: SESSION_STATUS_LABEL_IDS[SessionStatus.Ended],
  },
};
export function getSessionStatusMessageKey(status: SessionStatus): MessageKey {
  return mapEnumStrict(SESSION_STATUS_LABEL_IDS, status);
}

export function formatSessionStatusLabel(intl: IntlShape, status: SessionStatus): string {
  const id = getSessionStatusMessageKey(status);

  return intl.formatMessage({ id });
}

export function getSessionColor(status: SessionStatus): string {
  switch (status) {
    case SessionStatus.Pending:
      return 'bg-amber-500/20 border-amber-500/60 text-amber-700 dark:text-amber-600';
    case SessionStatus.Active:
    case SessionStatus.Started:
      return 'bg-emerald-500/20 border-emerald-500/60 text-emerald-700 dark:text-emerald-600';
    case SessionStatus.Ended:
      return 'bg-slate-500/20 border-slate-500/60 text-slate-700 dark:text-slate-600';
    default:
      return 'bg-primary/20 border-primary/60 text-primary';
  }
}

export function getSessionStatusLabel(
  status: SessionStatus,
  intl: IntlShape,
  useTimelineKeys = false
): string {
  const labelIds = useTimelineKeys ? SESSION_STATUS_TIMELINE_LABEL_IDS : SESSION_STATUS_LABEL_IDS;
  const id = mapEnumStrict(labelIds, status);

  return intl.formatMessage({ id });
}
