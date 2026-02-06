import React, { forwardRef, useImperativeHandle, useRef } from 'react';
import { useIntl } from 'react-intl';
import type { MessageKey } from '@/src/generated/messages';
import { useTimelineDrag } from './hooks/useTimelineDrag';
import { useTimelineScroll } from './hooks/useTimelineScroll';
import { useTimelineViewModel } from './hooks/useTimelineViewModel';
import { useTimelineDeviceActions } from './hooks/useTimelineDeviceActions';
import { TimelineView } from './views/TimelineView';
import type { TimelineProps, TimelineRef } from './types';
import { ToggleDiskProtectionConfirmDialog } from '../toggle-disk-protection';

export const Timeline = forwardRef<TimelineRef, TimelineProps>(
  (
    {
      devices,
      zones,
      sessions,
      holds,
      deviceStates,
      currentTime,
      baseDate,
      hoursPerPixel = 120,
      totalHours = 24,
      isLoading = false,
      onSessionClick,
      onHoldClick,
      onCreateHold,
      onDeviceClick,
      selectedDate,
      onPrevDay,
      onNextDay,
      onDateChange,
      onNowClick,
    },
    ref
  ) => {
    const intl = useIntl();
    const timelineRef = useRef<HTMLDivElement>(null);
    const headerRef = useRef<HTMLDivElement>(null);
    const t = (id: MessageKey) => intl.formatMessage({ id });

    const timelineWidth = totalHours * hoursPerPixel;
    const halfHourWidth = hoursPerPixel / 2;

    const { handleMouseDown } = useTimelineDrag(timelineRef);
    const { handleScroll, scrollToNow, scrollToDate, nowPosition } = useTimelineScroll(
      timelineRef,
      headerRef,
      currentTime,
      baseDate,
      hoursPerPixel,
      timelineWidth
    );

    const viewModel = useTimelineViewModel({
      intl,
      t,
      devices,
      zones,
      sessions,
      holds,
      currentTime,
      baseDate,
      totalHours,
      hoursPerPixel,
      timelineWidth,
      deviceStates,
    });

    const { handleStatusIconClick, toggleDiskProtection } = useTimelineDeviceActions();

    useImperativeHandle(ref, () => ({
      scrollToNow,
      scrollToDate,
    }));

    return (
      <>
        <TimelineView
          headerItems={viewModel.headerItems}
          sections={viewModel.sections}
          timelineRef={timelineRef}
          headerRef={headerRef}
          onScroll={handleScroll}
          onMouseDown={handleMouseDown}
          timelineWidth={timelineWidth}
          halfHourWidth={halfHourWidth}
          isLoading={isLoading}
          nowPosition={nowPosition}
          onSessionClick={onSessionClick}
          onHoldClick={onHoldClick}
          onCreateHold={onCreateHold}
          onDeviceClick={onDeviceClick}
          onStatusIconClick={handleStatusIconClick}
          onDiskProtectedIconClick={toggleDiskProtection.handlers.onDiskProtectedIconClick}
          currentTime={currentTime}
          t={t}
          selectedDate={selectedDate}
          onPrevDay={onPrevDay}
          onNextDay={onNextDay}
          onDateChange={onDateChange}
          onNowClick={onNowClick}
        />

        <ToggleDiskProtectionConfirmDialog
          confirm={toggleDiskProtection.confirm}
          isLoading={toggleDiskProtection.isConfirmLoading}
          onClose={toggleDiskProtection.handlers.close}
          onConfirm={toggleDiskProtection.handlers.confirm}
          t={t}
        />
      </>
    );
  }
);

Timeline.displayName = 'Timeline';
