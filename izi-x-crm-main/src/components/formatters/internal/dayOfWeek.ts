import { DayOfWeek } from '@graphql/generated/graphql';
import type { IntlShape } from 'react-intl';
import { mapEnumStrict } from './mapEnumStrict';
import type { MessageKey } from '@/src/generated/messages';

/**
 * Maps DayOfWeek enum to number (0 = Sunday, 6 = Saturday)
 */
export const DAY_OF_WEEK_TO_NUMBER: Record<DayOfWeek, number> = {
  [DayOfWeek.Sunday]: 0,
  [DayOfWeek.Monday]: 1,
  [DayOfWeek.Tuesday]: 2,
  [DayOfWeek.Wednesday]: 3,
  [DayOfWeek.Thursday]: 4,
  [DayOfWeek.Friday]: 5,
  [DayOfWeek.Saturday]: 6,
} as const;
/**
 * Maps number (0-6) to DayOfWeek enum
 */
export const NUMBER_TO_DAY_OF_WEEK: Record<number, DayOfWeek> = {
  0: DayOfWeek.Sunday,
  1: DayOfWeek.Monday,
  2: DayOfWeek.Tuesday,
  3: DayOfWeek.Wednesday,
  4: DayOfWeek.Thursday,
  5: DayOfWeek.Friday,
  6: DayOfWeek.Saturday,
} as const;
/**
 * Message keys for day of week labels
 */
export const DAY_OF_WEEK_LABEL_IDS: Record<DayOfWeek, MessageKey> = {
  [DayOfWeek.Sunday]: 'formatters.dayOfWeek.sunday',
  [DayOfWeek.Monday]: 'formatters.dayOfWeek.monday',
  [DayOfWeek.Tuesday]: 'formatters.dayOfWeek.tuesday',
  [DayOfWeek.Wednesday]: 'formatters.dayOfWeek.wednesday',
  [DayOfWeek.Thursday]: 'formatters.dayOfWeek.thursday',
  [DayOfWeek.Friday]: 'formatters.dayOfWeek.friday',
  [DayOfWeek.Saturday]: 'formatters.dayOfWeek.saturday',
} satisfies Record<DayOfWeek, MessageKey>;
/**
 * Short message keys for day of week labels
 */
export const DAY_OF_WEEK_SHORT_LABEL_IDS: Record<DayOfWeek, MessageKey> = {
  [DayOfWeek.Sunday]: 'formatters.dayOfWeek.sundayShort',
  [DayOfWeek.Monday]: 'formatters.dayOfWeek.mondayShort',
  [DayOfWeek.Tuesday]: 'formatters.dayOfWeek.tuesdayShort',
  [DayOfWeek.Wednesday]: 'formatters.dayOfWeek.wednesdayShort',
  [DayOfWeek.Thursday]: 'formatters.dayOfWeek.thursdayShort',
  [DayOfWeek.Friday]: 'formatters.dayOfWeek.fridayShort',
  [DayOfWeek.Saturday]: 'formatters.dayOfWeek.saturdayShort',
} satisfies Record<DayOfWeek, MessageKey>;
/**
 * Convert DayOfWeek enum to number (0-6)
 */
export function dayOfWeekToNumber(day: DayOfWeek): number {
  return mapEnumStrict(DAY_OF_WEEK_TO_NUMBER, day);
}

/**
 * Convert number (0-6) to DayOfWeek enum
 */
export function numberToDayOfWeek(num: number): DayOfWeek {
  const result = NUMBER_TO_DAY_OF_WEEK[num];

  if (result === undefined) {
    throw new Error(`Unexpected day of week number: ${num}`);
  }

  return result;
}

/**
 * Get localized short day of week label
 */
export function getDayOfWeekShortLabelKey(day: DayOfWeek): MessageKey {
  return mapEnumStrict(DAY_OF_WEEK_SHORT_LABEL_IDS, day);
}

/**
 * Format days of week array to localized string
 * For Russian locale, week starts with Monday (Sunday goes to the end)
 * For other locales, week starts with Sunday (default order)
 */
export function formatDaysOfWeek(
  days: DayOfWeek[],
  intl: IntlShape,
  short: boolean = false
): string {
  if (days.length === 0) return '—';

  const locale = intl.locale || 'en';
  const isRussian = locale === 'ru' || locale.startsWith('ru-');

  const sortedDays = [...days]
    .map((d) => dayOfWeekToNumber(d))
    .sort((a, b) => {
      // For Russian: Monday (1) first, Sunday (0) last
      // For others: Sunday (0) first
      if (isRussian) {
        // Move Sunday (0) to the end
        if (a === 0) return 1;
        if (b === 0) return -1;

        return a - b;
      }

      // Default: Sunday (0) first
      return a - b;
    })
    .map((n) => numberToDayOfWeek(n));

  const labelIds = short ? DAY_OF_WEEK_SHORT_LABEL_IDS : DAY_OF_WEEK_LABEL_IDS;

  return sortedDays.map((day) => intl.formatMessage({ id: labelIds[day] })).join(', ');
}
