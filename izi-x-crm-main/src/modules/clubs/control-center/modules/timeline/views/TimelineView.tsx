import React from 'react';
import type { ReactNode, RefObject, UIEvent } from 'react';
import { Button as AntButton } from 'antd';
import { ChevronLeft, ChevronRight, Calendar } from 'lucide-react';
import dayjs from 'dayjs';
import type { Dayjs } from 'dayjs';
import type { DeviceActionsContext } from '../../../types';
import type { TimelineHeaderItemVm, TimelineZoneSectionVm } from './timelineViewModelTypes';
import type { MessageKey } from '@/src/generated/messages';
import { DatePicker, Button } from '@/src/components';
import { TimelineHeader } from './components/TimelineHeader';
import { DeviceRow } from './components/DeviceRow';
import { TimelineRow } from './components/TimelineRow';

export interface TimelineViewProps {
  headerItems: TimelineHeaderItemVm[];
  sections: TimelineZoneSectionVm[];

  timelineRef: RefObject<HTMLDivElement>;
  headerRef: RefObject<HTMLDivElement>;
  onScroll: (e: UIEvent<HTMLDivElement>) => void;
  onMouseDown: (e: React.MouseEvent<HTMLDivElement>) => void;

  timelineWidth: number;
  halfHourWidth: number;
  isLoading: boolean;
  nowPosition: number;

  onSessionClick?: (sessionId: string) => void;
  onHoldClick?: (holdId: string) => void;
  onCreateHold?: (deviceId: string) => void;
  onDeviceClick?: (deviceId: string) => void;

  onStatusIconClick: (ctx: DeviceActionsContext) => void;
  onDiskProtectedIconClick: (ctx: DeviceActionsContext) => void;

  currentTime: Date;
  t: (id: MessageKey) => string;

  selectedDate: Date;
  onPrevDay: () => void;
  onNextDay: () => void;
  onDateChange: (date: Dayjs | null) => void;
  onNowClick: () => void;
}

export function TimelineView(props: TimelineViewProps): ReactNode {
  const selectedDateDayjs = dayjs(props.selectedDate);

  return (
    <div className="flex-1 min-h-0 flex flex-col">
      <div className="flex shrink-0 border-b border-border bg-card">
        <div className="w-[300px] border-r border-border bg-card shrink-0 flex items-center justify-center p-2">
          <div className="flex items-center gap-2">
            <AntButton
              type="text"
              icon={<ChevronLeft size={16} />}
              onClick={props.onPrevDay}
              size="small"
            />
            <DatePicker
              value={selectedDateDayjs}
              onChange={props.onDateChange}
              format="YYYY-MM-DD"
              size="small"
              suffixIcon={<Calendar size={16} />}
              allowClear={false}
            />
            <AntButton
              type="text"
              icon={<ChevronRight size={16} />}
              onClick={props.onNextDay}
              size="small"
            />
            <Button variant="outline" size="sm" onClick={props.onNowClick}>
              {props.t('controlCenter.timeline.now')}
            </Button>
          </div>
        </div>
        <div className="flex-1 overflow-hidden" ref={props.headerRef}>
          <TimelineHeader items={props.headerItems} />
        </div>
      </div>

      <div
        className="flex-1 min-h-0 overflow-auto"
        ref={props.timelineRef}
        onScroll={props.onScroll}
        onMouseDown={props.onMouseDown}
      >
        <div className="min-w-max flex relative">
          {props.isLoading && (
            <div className="absolute top-0 bottom-0 left-[300px] right-0 z-[40] bg-card/60 backdrop-blur-[1px] pointer-events-none" />
          )}

          <div
            className="w-[300px] sticky left-0 z-[50] bg-card border-r border-border shadow-[6px_0_12px_-6px_rgba(0,0,0,0.1)] flex flex-col"
            data-zones-panel
          >
            {props.sections.map((section) => (
              <div key={section.key}>
                <div className="h-10 bg-muted border-b border-border flex items-center px-4 justify-between">
                  <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">
                    {section.headerLabel}
                  </span>
                  <span className="text-[10px] text-muted-foreground font-bold">
                    {section.count}
                  </span>
                </div>
                {section.devices.map((row) => (
                  <DeviceRow
                    key={row.device.id}
                    device={row.device}
                    actions={row.actions}
                    statusIcon={row.statusIcon}
                    diskProtectedIcon={row.diskProtectedIcon}
                    sessions={row.sessions}
                    holds={row.holds}
                    currentTime={props.currentTime}
                    t={props.t}
                    onStatusIconClick={props.onStatusIconClick}
                    onDiskProtectedIconClick={props.onDiskProtectedIconClick}
                    onCreateHold={props.onCreateHold}
                    onDeviceClick={props.onDeviceClick}
                  />
                ))}
              </div>
            ))}
          </div>

          <div className="flex-1 relative flex flex-col" style={{ cursor: 'grab' }}>
            {props.nowPosition >= 0 && (
              <div
                className="absolute top-0 bottom-0 w-[1px] bg-red-500/60 z-[35] pointer-events-none"
                style={{ left: `${props.nowPosition}px` }}
              >
                <div className="w-2.5 h-2.5 bg-red-500/70 rounded-full -ml-[4px] -mt-1 shadow-md border border-card" />
              </div>
            )}

            {props.sections.map((section) => (
              <div key={section.key}>
                <div className="h-10 border-b border-border bg-muted/30 flex" />
                {section.rows.map((row) => (
                  <TimelineRow
                    key={row.deviceId}
                    timelineWidth={props.timelineWidth}
                    halfHourWidth={props.halfHourWidth}
                    cards={row.cards}
                    onSessionClick={props.onSessionClick}
                    onHoldClick={props.onHoldClick}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
