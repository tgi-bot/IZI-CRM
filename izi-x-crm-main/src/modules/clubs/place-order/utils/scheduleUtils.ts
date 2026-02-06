import { DayOfWeek, type ScheduleFieldsFragment } from '@graphql/generated/graphql';

export function isScheduleActive(schedule: ScheduleFieldsFragment | null | undefined): boolean {
  if (!schedule) {
    return true;
  }

  const hasFullData =
    schedule &&
    typeof schedule === 'object' &&
    'daysOfWeek' in schedule &&
    'timeIntervals' in schedule &&
    'includedDates' in schedule &&
    'excludedDates' in schedule;

  if (!hasFullData) {
    return true;
  }

  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const todayDateString = today.toISOString().split('T')[0];
  const currentDayOfWeek = now.getDay();
  const currentTime = now.getHours() * 60 + now.getMinutes();

  const daysOfWeek = schedule.daysOfWeek ?? [];
  const timeIntervals = schedule.timeIntervals ?? [];
  const includedDates = schedule.includedDates ?? [];
  const excludedDates = schedule.excludedDates ?? [];

  if (schedule.validFrom) {
    const validFromDate = new Date(schedule.validFrom);

    if (today < validFromDate) {
      return false;
    }
  }

  if (schedule.validUntil) {
    const validUntilDate = new Date(schedule.validUntil);

    if (today > validUntilDate) {
      return false;
    }
  }

  if (excludedDates.includes(todayDateString)) {
    return false;
  }

  if (includedDates.includes(todayDateString)) {
    if (timeIntervals.length === 0) {
      return true;
    }

    return timeIntervals.some((interval) => {
      const [startHours, startMinutes] = interval.startTime.split(':').map(Number);
      const [endHours, endMinutes] = interval.endTime.split(':').map(Number);
      const startTime = startHours * 60 + startMinutes;
      const endTime = endHours * 60 + endMinutes;

      return currentTime >= startTime && currentTime <= endTime;
    });
  }

  if (daysOfWeek.length === 0) {
    return false;
  }

  const dayOfWeekMap: Record<number, DayOfWeek> = {
    0: DayOfWeek.Sunday,
    1: DayOfWeek.Monday,
    2: DayOfWeek.Tuesday,
    3: DayOfWeek.Wednesday,
    4: DayOfWeek.Thursday,
    5: DayOfWeek.Friday,
    6: DayOfWeek.Saturday,
  };

  const currentDayOfWeekEnum = dayOfWeekMap[currentDayOfWeek];

  if (!daysOfWeek.includes(currentDayOfWeekEnum)) {
    return false;
  }

  if (timeIntervals.length === 0) {
    return true;
  }

  return timeIntervals.some((interval) => {
    const [startHours, startMinutes] = interval.startTime.split(':').map(Number);
    const [endHours, endMinutes] = interval.endTime.split(':').map(Number);
    const startTime = startHours * 60 + startMinutes;
    const endTime = endHours * 60 + endMinutes;

    return currentTime >= startTime && currentTime <= endTime;
  });
}
