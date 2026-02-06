import { useRef, useCallback, useEffect } from 'react';
import type { RefObject, UIEvent } from 'react';
import { getTimePosition } from '../utils/timelineUtils';

export function useTimelineScroll(
  timelineRef: RefObject<HTMLDivElement>,
  headerRef: RefObject<HTMLDivElement>,
  currentTime: Date,
  baseDate: Date,
  hoursPerPixel: number,
  timelineWidth: number
) {
  const isUserScrollingRef = useRef(false);
  const userScrollTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (userScrollTimeoutRef.current) {
        clearTimeout(userScrollTimeoutRef.current);
      }
    };
  }, []);

  const handleScroll = useCallback(
    (e: UIEvent<HTMLDivElement>) => {
      const target = e.currentTarget;

      if (headerRef.current) {
        headerRef.current.scrollLeft = target.scrollLeft;
      }

      isUserScrollingRef.current = true;

      if (userScrollTimeoutRef.current) {
        clearTimeout(userScrollTimeoutRef.current);
      }

      userScrollTimeoutRef.current = setTimeout(() => {
        isUserScrollingRef.current = false;
      }, 500);
    },
    [headerRef]
  );

  const nowPosition = (() => {
    const position = getTimePosition(currentTime, baseDate, hoursPerPixel);

    return position < 0 || position > timelineWidth ? -1 : position;
  })();

  const scrollToNow = useCallback(() => {
    if (timelineRef.current && nowPosition > 0 && !isUserScrollingRef.current) {
      const scrollLeft = nowPosition - 240;

      timelineRef.current.scrollTo({ left: Math.max(0, scrollLeft), behavior: 'smooth' });
    }
  }, [timelineRef, nowPosition]);

  const scrollToDate = useCallback(
    (date: Date) => {
      if (timelineRef.current) {
        const position = getTimePosition(date, baseDate, hoursPerPixel);
        const scrollLeft = position - timelineRef.current.clientWidth / 2;

        timelineRef.current.scrollTo({ left: Math.max(0, scrollLeft), behavior: 'smooth' });
      }
    },
    [timelineRef, baseDate, hoursPerPixel]
  );

  return {
    handleScroll,
    scrollToNow,
    scrollToDate,
    nowPosition,
  };
}
