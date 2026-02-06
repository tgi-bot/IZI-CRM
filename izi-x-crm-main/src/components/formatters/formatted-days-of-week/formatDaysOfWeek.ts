import type { IntlShape } from 'react-intl';
import { DayOfWeek } from '@graphql/generated/graphql';
import type { MessageKey } from '@/src/generated/messages';
import {
  dayOfWeekToNumber as dayOfWeekToNumberInternal,
  numberToDayOfWeek as numberToDayOfWeekInternal,
  getDayOfWeekShortLabelKey as getDayOfWeekShortLabelKeyInternal,
  formatDaysOfWeek as formatDaysOfWeekInternal,
} from '../internal/dayOfWeek';

export function dayOfWeekToNumber(day: DayOfWeek): number {
  return dayOfWeekToNumberInternal(day);
}

export function numberToDayOfWeek(num: number): DayOfWeek {
  return numberToDayOfWeekInternal(num);
}

export function getDayOfWeekShortLabelKey(day: DayOfWeek): MessageKey {
  return getDayOfWeekShortLabelKeyInternal(day);
}

export function formatDaysOfWeekText(
  days: DayOfWeek[],
  intl: IntlShape,
  short: boolean = false
): string {
  return formatDaysOfWeekInternal(days, intl, short);
}
