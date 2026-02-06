import { getTimezoneOptions as getTimezoneOptionsInternal } from '../internal/clubTimezone';

export function getTimezoneOptions(intl?: ReturnType<typeof import('react-intl').useIntl>) {
  return getTimezoneOptionsInternal(intl);
}
