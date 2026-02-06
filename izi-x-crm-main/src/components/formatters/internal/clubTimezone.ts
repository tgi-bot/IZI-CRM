import type { MessageKey } from '@/src/generated/messages';

type TimezoneRegion = 'Europe' | 'Asia' | 'Americas' | 'Africa' | 'Oceania';

const TIMEZONE_REGION_LABEL_IDS: Record<TimezoneRegion, MessageKey> = {
  Europe: 'clubs.form.timezoneRegions.Europe',
  Asia: 'clubs.form.timezoneRegions.Asia',
  Americas: 'clubs.form.timezoneRegions.Americas',
  Africa: 'clubs.form.timezoneRegions.Africa',
  Oceania: 'clubs.form.timezoneRegions.Oceania',
} satisfies Record<TimezoneRegion, MessageKey>;

/**
 * Popular IANA timezone identifiers
 * Sorted by region for better UX
 * Duplicates (same UTC offset) are removed, keeping the first occurrence
 */
const TIMEZONE_OPTIONS_BY_REGION: Record<
  TimezoneRegion,
  Array<{ value: string; label: string }>
> = {
  Europe: [
    { value: 'Europe/Moscow', label: 'MSK UTC +3' },
    { value: 'Europe/Kiev', label: 'EET UTC +2' },
    { value: 'Europe/Warsaw', label: 'CET UTC +1' },
    { value: 'Europe/London', label: 'GMT UTC +0' },
    { value: 'Europe/Istanbul', label: 'TRT UTC +3' },
    { value: 'Europe/Samara', label: 'SAMT UTC +4' },
    { value: 'Europe/Yekaterinburg', label: 'YEKT UTC +5' },
  ],
  Asia: [
    { value: 'Asia/Dubai', label: 'GST UTC +4' },
    { value: 'Asia/Riyadh', label: 'AST UTC +3' },
    { value: 'Asia/Tehran', label: 'IRST UTC +3:30' },
    { value: 'Asia/Karachi', label: 'PKT UTC +5' },
    { value: 'Asia/Dhaka', label: 'BDT UTC +6' },
    { value: 'Asia/Kolkata', label: 'IST UTC +5:30' },
    { value: 'Asia/Kathmandu', label: 'NPT UTC +5:45' },
    { value: 'Asia/Yangon', label: 'MMT UTC +6:30' },
    { value: 'Asia/Bangkok', label: 'ICT UTC +7' },
    { value: 'Asia/Makassar', label: 'WITA UTC +8' },
    { value: 'Asia/Jayapura', label: 'WIT UTC +9' },
    { value: 'Asia/Seoul', label: 'KST UTC +9' },
  ],
  Americas: [
    { value: 'America/New_York', label: 'EST UTC -5' },
    { value: 'America/Chicago', label: 'CST UTC -6' },
    { value: 'America/Denver', label: 'MST UTC -7' },
    { value: 'America/Los_Angeles', label: 'PST UTC -8' },
    { value: 'America/Anchorage', label: 'AKST UTC -9' },
    { value: 'America/Sao_Paulo', label: 'BRT UTC -3' },
    { value: 'America/Caracas', label: 'VET UTC -4' },
  ],
  Africa: [
    { value: 'Africa/Johannesburg', label: 'SAST UTC +2' },
    { value: 'Africa/Lagos', label: 'WAT UTC +1' },
    { value: 'Africa/Casablanca', label: 'WET UTC +0' },
    { value: 'Africa/Nairobi', label: 'EAT UTC +3' },
  ],
  Oceania: [
    { value: 'Australia/Sydney', label: 'AEDT UTC +11' },
    { value: 'Australia/Brisbane', label: 'AEST UTC +10' },
    { value: 'Pacific/Auckland', label: 'NZDT UTC +13' },
  ],
};

/**
 * Get list of timezone options grouped by region
 * Returns format compatible with Ant Design Select component
 */
export function getTimezoneOptions(intl?: ReturnType<typeof import('react-intl').useIntl>): Array<{
  label: string;
  options: Array<{ value: string; label: string }>;
}> {
  return (
    Object.entries(TIMEZONE_OPTIONS_BY_REGION) as Array<
      [TimezoneRegion, Array<{ value: string; label: string }>]
    >
  ).map(([region, options]) => {
    const regionLabel = intl
      ? intl.formatMessage({ id: TIMEZONE_REGION_LABEL_IDS[region] })
      : region;

    return {
      label: regionLabel,
      options,
    };
  });
}
