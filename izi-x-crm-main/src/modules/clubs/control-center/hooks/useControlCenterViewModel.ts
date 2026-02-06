import { useEffect, useRef } from 'react';
import type { Dayjs } from 'dayjs';
import dayjs from 'dayjs';
import { useIntl } from 'react-intl';
import type { MessageKey } from '@/src/generated/messages';
import { useUrlEntity } from '@/src/core';
import { EntityType } from '@/src/core';
import type { TimelineRef } from '../modules/timeline';

export interface UseControlCenterViewModelParams {
  selectedDate: Date;
  dateNavigation: {
    shiftDate: (days: number) => void;
    setDateToToday: () => void;
    setSelectedDate: (date: Date) => void;
  };
}

export function useControlCenterViewModel(params: UseControlCenterViewModelParams) {
  const intl = useIntl();
  const t = (id: MessageKey) => intl.formatMessage({ id });

  const timelineRef = useRef<TimelineRef>(null);

  const { openEntity: openHoldEntity } = useUrlEntity({ entityType: EntityType.HOLD });
  const { openEntity: openSessionEntity } = useUrlEntity({ entityType: EntityType.SESSION });
  const { openEntity: openOrderEntity } = useUrlEntity({ entityType: EntityType.ORDER });

  const handleDateChange = (date: Dayjs | null) => {
    if (!date) return;
    const newDate = date.toDate();

    newDate.setHours(0, 0, 0, 0);
    params.dateNavigation.setSelectedDate(newDate);
  };

  const handleSessionClick = (sessionId: string) => {
    openSessionEntity({ id: sessionId });
  };

  const handleHoldClick = (holdId: string) => {
    openHoldEntity({ id: holdId });
  };

  const handleNowClick = () => {
    const today = dayjs().startOf('day');
    const selected = dayjs(params.selectedDate).startOf('day');
    const isToday = today.isSame(selected, 'day');

    if (isToday) {
      timelineRef.current?.scrollToNow();

      return;
    }

    // WHY: avoid scrolling on the old baseDate; the "selectedDate is today" effect
    // will scroll after the timeline rerenders with today's baseDate.
    params.dateNavigation.setDateToToday();
  };

  const hasInitializedRef = useRef(false);

  useEffect(() => {
    if (hasInitializedRef.current) return;

    hasInitializedRef.current = true;
    const timeoutId = setTimeout(() => {
      // Selected date is already "today" by default, but keep this for safety.
      params.dateNavigation.setDateToToday();
      timelineRef.current?.scrollToNow();
    }, 100);

    return () => clearTimeout(timeoutId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Only run once on mount

  // Auto-scroll to "now" when selected date is today
  useEffect(() => {
    if (!hasInitializedRef.current) return;

    const today = dayjs().startOf('day');
    const selected = dayjs(params.selectedDate).startOf('day');
    const isToday = today.isSame(selected, 'day');

    if (!isToday) return;

    const timeoutId = setTimeout(() => {
      timelineRef.current?.scrollToNow();
    }, 100);

    return () => clearTimeout(timeoutId);
  }, [params.selectedDate]);

  return {
    t,
    timelineRef,
    handlers: {
      onPrevDay: () => params.dateNavigation.shiftDate(-1),
      onNextDay: () => params.dateNavigation.shiftDate(1),
      onDateChange: handleDateChange,
      onNowClick: handleNowClick,
      onOrderCreated: (orderId: string) => {
        openOrderEntity({ id: orderId });
      },
      onSessionClick: handleSessionClick,
      onHoldClick: handleHoldClick,
    },
  };
}
