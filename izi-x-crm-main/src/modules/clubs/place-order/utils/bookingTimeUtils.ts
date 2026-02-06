import dayjs, { type Dayjs } from 'dayjs';

export function buildTimeRange(params: {
  mode: 'playNow' | 'chooseTime';
  startAt: Dayjs | null;
  durationMinutes: number;
}): { from: string; to: string } {
  const durationMinutes = Math.max(1, Math.floor(params.durationMinutes));

  const from = params.mode === 'playNow' ? dayjs() : params.startAt ? params.startAt : dayjs();

  const to = from.add(durationMinutes, 'minute');

  return {
    from: from.toISOString(),
    to: to.toISOString(),
  };
}
