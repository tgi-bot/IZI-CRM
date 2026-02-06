export interface ClampResult {
  left: number;
  width: number;
}

export function clampToRange(
  segments: { left: number; width: number },
  timelineWidth: number
): ClampResult | null {
  const start = segments.left;
  const end = segments.left + segments.width;

  const clampedStart = Math.max(0, Math.min(timelineWidth, start));
  const clampedEnd = Math.max(0, Math.min(timelineWidth, end));
  const width = clampedEnd - clampedStart;

  if (width <= 0) return null;

  return {
    left: clampedStart,
    width: Math.max(width, 4),
  };
}

export interface HourItem {
  hour: number;
  hourOfDay: number;
  display: string;
  fullDate: Date;
}

export function buildHoursArray(totalHours: number, baseDate: Date): HourItem[] {
  return Array.from({ length: totalHours }, (_, i) => {
    const dayOffset = Math.floor(i / 24);
    const hourOfDay = i % 24;

    const d = new Date(baseDate);

    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() + dayOffset);
    d.setHours(hourOfDay, 0, 0, 0);

    return {
      hour: i,
      hourOfDay,
      display: `${String(hourOfDay).padStart(2, '0')}:00`,
      fullDate: d,
    };
  });
}
