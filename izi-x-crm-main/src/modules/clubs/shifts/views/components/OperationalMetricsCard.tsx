import React from 'react';
import { Tooltip } from 'antd';
import { Monitor, MonitorOff, Calendar, Gauge, ArrowRightLeft, ArrowRight, Info, Clock, CheckCircle, UserPlus, Users, UserCheck, UserX, Hourglass } from 'lucide-react';
import type { ShiftOperationalMetrics, Shift } from '../../types';

interface OperationalMetricsCardProps {
  metrics: ShiftOperationalMetrics;
  shift: Shift | null;
  shiftEndTime?: string | null;
}

const formatDuration = (seconds: number): string => {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  if (hours > 0) {
    return `${hours}ч ${minutes}м`;
  }
  return `${minutes}м`;
};

const formatDurationAsTime = (seconds: number): string => {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  
  // Format as HH:MM:SS
  const pad = (n: number) => n.toString().padStart(2, '0');
  return `${pad(hours)}:${pad(minutes)}:${pad(secs)}`;
};

interface SimpleMetricProps {
  label: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  value: number | string;
  highlight?: boolean;
  infoTooltip?: string;
  iconClassName?: string;
  iconStrokeWidth?: number;
}

const SimpleMetric: React.FC<SimpleMetricProps> = ({ 
  label, 
  icon: Icon, 
  value, 
  highlight, 
  infoTooltip,
  iconClassName,
  iconStrokeWidth,
}) => {
  const iconClass = iconClassName || (highlight ? 'text-primary' : 'text-muted-foreground');
  
  return (
    <div
      className={`flex items-center gap-3 p-3 rounded-lg border overflow-hidden ${
        highlight ? 'bg-primary/5 border-primary/20' : 'bg-muted/50 border-border'
      }`}
    >
      <div className={`p-2 rounded-lg flex-shrink-0 ${highlight ? 'bg-primary/10' : 'bg-muted'}`}>
        <Icon 
          className={`h-5 w-5 ${iconClass}`}
          strokeWidth={iconStrokeWidth}
        />
      </div>
      <div className="flex-1 min-w-0 overflow-hidden">
        <div className="flex items-center gap-1 text-xs text-muted-foreground mb-1 min-w-0">
          <span className="truncate">{label}</span>
          {infoTooltip && (
            <Tooltip title={<span className="text-xs leading-tight">{infoTooltip}</span>}>
              <Info className="h-3 w-3 text-muted-foreground/60 cursor-help flex-shrink-0" />
            </Tooltip>
          )}
        </div>
        <div className={`text-lg font-semibold truncate ${highlight ? 'text-primary' : ''}`}>
          {value}
        </div>
      </div>
    </div>
  );
};

const OccupancySparkline: React.FC<{
  history: ShiftOperationalMetrics['hallOccupancyHistory'];
  shiftStartTime: string | null;
  shiftEndTime?: string | null;
  shiftStatus: 'open' | 'closed' | 'pending' | null;
}> = ({ history, shiftStartTime, shiftEndTime, shiftStatus }) => {
  const scrollContainerRef = React.useRef<HTMLDivElement>(null);
  const isShiftOpen = shiftStatus === 'open';

  React.useEffect(() => {
    // Auto-scroll to the right when new data arrives
    if (scrollContainerRef.current && isShiftOpen) {
      scrollContainerRef.current.scrollLeft = scrollContainerRef.current.scrollWidth;
    }
  }, [history, isShiftOpen]);

  if (!history || history.length === 0) return null;
  
  // For open shifts, shiftStartTime is required
  if (isShiftOpen && !shiftStartTime) return null;

  const now = new Date();

  // For closed shifts, use time labels from history directly (they are already in :00 format)
  // For open shifts, calculate hours from shift start time
  const processedData = history.map((point, index) => {
    let hourStart: Date;
    let hourEnd: Date;
    let hourLabel: string;

    if (isShiftOpen && shiftStartTime) {
      // For open shifts, calculate from actual start time
      const startTime = new Date(shiftStartTime);
      hourStart = new Date(startTime);
      hourStart.setHours(startTime.getHours() + index);
      hourStart.setMinutes(startTime.getMinutes());
      hourStart.setSeconds(startTime.getSeconds());
      
      hourEnd = new Date(hourStart);
      hourEnd.setHours(hourEnd.getHours() + 1);

      hourLabel = hourStart.toLocaleTimeString('ru-RU', {
        hour: '2-digit',
        minute: '2-digit',
      });
    } else {
      // For closed shifts, calculate actual hour boundaries
      // First hour: from shift start to next :00 (e.g., 1:27 to 2:00)
      // Last hour: from previous :00 to shift end (e.g., 1:00 to 1:11)
      // Middle hours: full hours from :00 to :00
      const [hours, minutes] = point.time.split(':').map(Number);
      
      if (index === 0 && shiftStartTime) {
        // First hour: from actual start time to next :00
        hourStart = new Date(shiftStartTime);
        hourEnd = new Date(shiftStartTime);
        hourEnd.setMinutes(0, 0, 0);
        if (hourEnd.getTime() <= hourStart.getTime()) {
          hourEnd.setHours(hourEnd.getHours() + 1);
        }
        hourLabel = hourStart.toLocaleTimeString('ru-RU', {
          hour: '2-digit',
          minute: '2-digit',
        });
      } else if (index === history.length - 1 && shiftEndTime) {
        // Last hour: from previous :00 to actual end time
        hourStart = new Date();
        hourStart.setHours(hours, 0, 0, 0);
        hourEnd = new Date(shiftEndTime);
        hourLabel = hourStart.toLocaleTimeString('ru-RU', {
          hour: '2-digit',
          minute: '2-digit',
        });
      } else {
        // Middle hours: full hours from :00 to :00
        hourStart = new Date();
        hourStart.setHours(hours, 0, 0, 0);
        hourEnd = new Date(hourStart);
        hourEnd.setHours(hourEnd.getHours() + 1);
        hourLabel = point.time;
      }
    }

    // Determine if this hour is completed
    const isCompleted = !isShiftOpen || now >= hourEnd;

    // Calculate minutes from percentage (assuming 20 devices * 60 min = 1200 max minutes per hour)
    // This is a simplified calculation - in real app this should come from backend
    const totalMinutes = Math.round((point.value / 100) * 1200);

    return {
      ...point,
      hourLabel,
      hourStart,
      hourEnd,
      isCompleted,
      totalMinutes,
      index,
    };
  });

  // Show all hours, but mark current incomplete hour as semi-transparent
  const displayData = processedData;

  const chartHeight = 160;
  const yAxisSteps = [0, 25, 50, 75, 100];
  const barWidth = 48;
  const barGap = 8;

  return (
    <div className="w-full">
      <div className="flex gap-4">
        {/* Y-axis labels */}
        <div className="flex flex-col justify-between text-[11px] text-muted-foreground font-semibold py-1" style={{ height: `${chartHeight}px` }}>
          {yAxisSteps.reverse().map((step) => (
            <span key={step} className="leading-none">{step}%</span>
          ))}
        </div>

        {/* Chart container */}
        <div className="flex-1 min-w-0 relative">
          {/* Grid lines */}
          <div className="absolute inset-0 flex flex-col justify-between pointer-events-none" style={{ height: `${chartHeight}px` }}>
            {yAxisSteps.map((step) => (
              <div
                key={step}
                className="border-t border-border/20"
                style={{ marginTop: step === 100 ? 0 : 'auto' }}
              />
            ))}
          </div>

          {/* Scrollable chart area */}
          <div
            ref={scrollContainerRef}
            className="overflow-x-auto overflow-y-visible pb-3 custom-chart-scrollbar"
            style={{ 
              height: `${chartHeight + 30}px`,
            }}
          >
            <div className="flex items-end gap-2 h-full px-1" style={{ minWidth: 'max-content' }}>
              {displayData.map((item) => {
                // Fixed scale 0-100%, height represents percentage directly
                const height = Math.max(2, (item.value / 100) * chartHeight);
                const isCurrentIncomplete = isShiftOpen && !item.isCompleted;

                const hourEndLabel = item.hourEnd.toLocaleTimeString('ru-RU', {
                  hour: '2-digit',
                  minute: '2-digit',
                });

                // Show actual time range for this hour period
                const tooltipText = `${item.hourLabel}–${hourEndLabel}\nЗагрузка: ${item.value.toFixed(1)}%`;

                return (
                  <div
                    key={`${item.hourLabel}-${item.index}`}
                    className="flex flex-col items-center gap-2 flex-shrink-0"
                    style={{ width: `${barWidth}px` }}
                  >
                    {/* Bar container */}
                    <div 
                      className="relative w-full flex items-end justify-center"
                      style={{ height: `${chartHeight}px` }}
                    >
                      <Tooltip title={<span className="text-xs leading-tight">{tooltipText}</span>}>
                        <div
                          className={`w-full rounded-t transition-all cursor-pointer ${
                            isCurrentIncomplete
                              ? 'bg-primary/25 opacity-50'
                              : 'bg-primary/70 hover:bg-primary/90'
                          }`}
                          style={{ 
                            height: `${height}px`, 
                            minHeight: '2px',
                            boxShadow: isCurrentIncomplete ? 'none' : '0 1px 3px rgba(0,0,0,0.1)',
                          }}
                        />
                      </Tooltip>
                    </div>
                    
                    {/* Time label - directly under the bar */}
                    <span className="text-[11px] font-semibold text-foreground whitespace-nowrap leading-none">
                      {item.hourLabel}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export const OperationalMetricsCard: React.FC<OperationalMetricsCardProps> = ({
  metrics,
  shift,
  shiftEndTime,
}) => {
  const isShiftClosed = shift?.status === 'closed';
  const occupancyLabel = isShiftClosed ? 'Средняя занятость' : 'Текущая занятость';

  return (
    <div className="space-y-6">
        {/* Операционные метрики в 2 строки */}
        <div className="space-y-4">
          {/* Первая строка */}
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
            <SimpleMetric
              label="Активные сессии"
              icon={Monitor}
              value={metrics.activeSessions}
            />
            <SimpleMetric label="Свободные устройства" icon={MonitorOff} value={metrics.freePCs} />
            <SimpleMetric
              label="Запланированы брони"
              icon={Calendar}
              value={metrics.bookings}
              infoTooltip="Брони на ближайшие 12 часов"
            />
            <SimpleMetric 
              label="Продления" 
              icon={ArrowRight} 
              value={metrics.extensions}
              infoTooltip="Продления сессий, включая выполненные вне смены"
            />
            <SimpleMetric
              label="Пересадки"
              icon={ArrowRightLeft}
              value={metrics.transfers}
              infoTooltip="Пересадки между устройствами, включая выполненные вне смены"
            />
          </div>

          {/* Вторая строка */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-4">
            <SimpleMetric
              label="Отыграно сессий"
              icon={CheckCircle}
              value={metrics.completedSessions}
              infoTooltip="Завершенные сессии, включая активированные и завершенные вне смены"
            />
            <SimpleMetric
              label="Среднее время сессий"
              icon={Hourglass}
              value={formatDurationAsTime(metrics.averageSessionDuration)}
              infoTooltip="Среднее время сессий, включая активированные и завершенные в межсменный период"
            />
            {/* Новые гости - группа из 3 блоков */}
            <SimpleMetric
              label="Новые гости"
              icon={UserPlus}
              value={metrics.newClientsKnown + metrics.newClientsUnknown}
            />
            <SimpleMetric
              label="Зарегистрированные"
              icon={UserCheck}
              value={metrics.newClientsKnown}
            />
            <SimpleMetric
              label="Неизвестные"
              icon={UserX}
              value={metrics.newClientsUnknown}
            />
            <SimpleMetric
              label="Повторные гости"
              icon={Users}
              value={metrics.returningGuests}
              infoTooltip="Зарегистрированные гости, включая взявшие сессию вне смены (учитываются как повторные)"
            />
          </div>
        </div>

        {/* График загрузки зала по времени смены - ключевой элемент дашборда */}
        <div className="space-y-4 p-5 bg-gradient-to-br from-muted/40 to-muted/20 rounded-lg border-2 border-primary/20 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-base font-bold text-foreground mb-1.5">
                Загрузка зала по времени смены
              </div>
              <div className="text-xs text-muted-foreground">
                Средний процент загрузки всех устройств за каждый час. Каждый столбец — один реальный час времени.
              </div>
            </div>
            <SimpleMetric
              label={occupancyLabel}
              icon={Gauge}
              value={`${metrics.hallOccupancy}%`}
              highlight
            />
          </div>
          <div className="mt-5">
            <OccupancySparkline
              history={metrics.hallOccupancyHistory}
              shiftStartTime={shift?.startTime || null}
              shiftEndTime={shiftEndTime || shift?.endTime || null}
              shiftStatus={shift?.status || null}
            />
          </div>
        </div>
    </div>
  );
};
