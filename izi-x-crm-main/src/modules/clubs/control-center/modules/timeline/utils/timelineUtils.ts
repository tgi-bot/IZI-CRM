export function getTimePosition(time: Date, baseDate: Date, hoursPerPixel: number): number {
  const diffMs = time.getTime() - baseDate.getTime();
  const diffHours = diffMs / (1000 * 60 * 60);

  return diffHours * hoursPerPixel;
}

export function checkTimeOverlap(
  range1: { from: Date; to: Date },
  range2: { from: Date; to: Date }
): boolean {
  return range1.from < range2.to && range1.to > range2.from;
}

export function getPcStatusForFilter(
  isLocked: boolean,
  isProtected: boolean,
  isOccupied: boolean,
  isOnline: boolean
): string {
  if (!isOnline) return 'offline';
  if (isLocked) return 'locked';
  if (isOccupied) return 'occupied';

  return 'available';
}

export function getCardSegments(
  startTime: Date,
  endTime: Date,
  baseDate: Date,
  hoursPerPixel: number
): { left: number; width: number } {
  const left = getTimePosition(startTime, baseDate, hoursPerPixel);
  const right = getTimePosition(endTime, baseDate, hoursPerPixel);

  return {
    left,
    width: right - left,
  };
}
