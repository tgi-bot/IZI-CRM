import type { IntlShape } from 'react-intl';
import { TimeUnit } from '@graphql/generated/graphql';
import type { MessageKey } from '@/src/generated/messages';
import { mapEnumStrict } from './mapEnumStrict';

export const TIME_UNIT_LABEL_IDS = {
  [TimeUnit.Minutes]: 'formatters.timeUnit.minutes',
  [TimeUnit.Hours]: 'formatters.timeUnit.hours',
  [TimeUnit.Days]: 'formatters.timeUnit.days',
} satisfies Record<TimeUnit, MessageKey>;
export function getTimeUnitMessageKey(unit: TimeUnit): MessageKey {
  return mapEnumStrict(TIME_UNIT_LABEL_IDS, unit);
}

export function formatTimeUnitLabel(intl: IntlShape, unit: TimeUnit): string {
  const id = getTimeUnitMessageKey(unit);

  return intl.formatMessage({ id });
}

export function getTimeUnitOptions(intl: IntlShape): Array<{
  value: TimeUnit;
  label: string;
}> {
  return [TimeUnit.Minutes, TimeUnit.Hours, TimeUnit.Days].map((unit) => ({
    value: unit,
    label: intl.formatMessage({ id: getTimeUnitMessageKey(unit) }, { count: 5 }),
  }));
}
