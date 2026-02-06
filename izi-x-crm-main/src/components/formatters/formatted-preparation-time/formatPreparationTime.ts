import type { IntlShape } from 'react-intl';

export function formatPreparationTimeText(
  intl: IntlShape,
  milliseconds: number | null | undefined
): string {
  if (milliseconds === null || milliseconds === undefined) return '—';
  if (typeof milliseconds !== 'number' || !isFinite(milliseconds) || milliseconds < 0) {
    return String(milliseconds);
  }

  try {
    const totalSeconds = Math.floor(milliseconds / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;

    if (minutes > 0) {
      return `${minutes} ${intl.formatMessage({ id: 'formatters.time.minutesShort' })} ${seconds} ${intl.formatMessage({ id: 'formatters.time.secondsShort' })}`;
    }

    return `${seconds} ${intl.formatMessage({ id: 'formatters.time.secondsShort' })}`;
  } catch {
    return String(milliseconds);
  }
}
