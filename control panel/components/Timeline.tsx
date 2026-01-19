import React, { useState, useRef, useEffect, useCallback, useMemo, useImperativeHandle, forwardRef } from 'react';
import { PC, Booking, ZoneType, PcModePeriod, User } from '../types';
import { formatTimerFull } from '../utils/formatters';
import { 
  getBookingStatus, 
  getTimePosition, 
  getCardSegments, 
  getDurationMinutes, 
  getTotalDurationMinutes,
  getProtectedUntil,
  getPcStatusForFilter,
  getSecondsUntilNextBooking,
  getSecondsUntilNextPcModePeriod
} from '../utils/timelineUtils';
import BulkActionsModal from './modals/BulkActionsModal';

export interface TimelineRef {
  scrollToNow: () => void;
  scrollToDate: (dateStr: string) => void;
}

interface TimelineProps {
  pcs: PC[];
  bookings: Booking[];
  currentTime: Date;
  baseDate: Date;
  pcModePeriods: PcModePeriod[];
  horizonMinutes: number;
  protectionDisableMaintenanceMinutes: number;
  freeStatusThresholdMinutes: number;
  onSelectionComplete: (selection: { pcId: string; startTime: string; endTime: string; date: string; durationMinutes: number }) => void;
  openQuickBooking: (pcId: string) => void;
  openPcModeModal: (pcId: string) => void;
  setRemoteAccessPcId: (id: string | null) => void;
  handleTurnOn: (pcId: string) => void;
  handleTurnOff: (pcId: string) => void;
  handleReboot: (pcId: string) => void;
  onUpdatePc?: (pcId: string, updates: Partial<PC>) => void;
  handleToggleAttempt: (pcId: string, field: 'isLocked' | 'isProtected', value: boolean, e: React.MouseEvent) => void;
  loadingOperations: Record<string, { field: 'isLocked' | 'isProtected'; loading: boolean }>;
  errors: Record<string, { field: 'isLocked' | 'isProtected'; message: string }>;
  setViewingBooking: (val: { booking: Booking; pc: PC } | null) => void;
  setHoveredBooking: (val: { booking: Booking; pc: PC; x: number; y: number } | null) => void;
  hoveredBooking: { booking: Booking; pc: PC; x: number; y: number } | null;
  setSelectedPeriod: (period: PcModePeriod | null) => void;
  setShowPeriodModal: (show: boolean) => void;
  setPeriodModalPosition: (pos: { x: number; y: number }) => void;
  setEditingPc: (pc: PC | null) => void;
  setEditPcName: (name: string) => void;
  setEditPcZone: (zone: ZoneType) => void;
  setShowEditPcModal: (show: boolean) => void;
  getPcOnlineStatus: (pcId: string, pcNumber: number) => { isOnline: boolean; isRebooting: boolean };
  onAddPcModePeriod?: (period: Omit<PcModePeriod, 'id' | 'createdAt'>) => void;
  onToggleStatus?: (id: string, field: 'isLocked' | 'isProtected') => void;
  archivedPcIds: Set<string>;
  handleArchive: (pcIds: string[]) => void;
  handleUnarchive: (pcIds: string[]) => void;
  onExtendSession?: (bookingId: string, tariffName: string, paymentData: {
    amount: number;
    source: 'cash' | 'card';
  }) => void;
  onAddBalance?: (booking: Booking, pc: PC) => void;
  onSellBar?: (bookingId: string) => void;
  setExtendingBooking?: (val: { booking: Booking; pc: PC } | null) => void;
  setCloseBulkActionsModal?: (fn: (() => void) | null) => void;
  onCloseBookingModal?: () => void;
  onClosePcModeModal?: () => void;
}

const Timeline = forwardRef<TimelineRef, TimelineProps>(({
  pcs, bookings, currentTime, baseDate, pcModePeriods, horizonMinutes,
  protectionDisableMaintenanceMinutes, freeStatusThresholdMinutes, onSelectionComplete, openQuickBooking,
  openPcModeModal, setRemoteAccessPcId, handleTurnOn, handleTurnOff, handleReboot,
  onUpdatePc, handleToggleAttempt, loadingOperations, errors,
  setViewingBooking, setHoveredBooking, hoveredBooking,
  setSelectedPeriod, setShowPeriodModal, setPeriodModalPosition,
  setEditingPc, setEditPcName, setEditPcZone, setShowEditPcModal,
  getPcOnlineStatus, onAddPcModePeriod, onToggleStatus, onUpdatePcModePeriod,
  archivedPcIds, handleArchive, handleUnarchive, onExtendSession, onAddBalance, onSellBar, setExtendingBooking, setCloseBulkActionsModal, onCloseBookingModal, onClosePcModeModal
}, ref) => {
  const [renderedHours, setRenderedHours] = useState(240);
  const [nowPosition, setNowPosition] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [selectionStart, setSelectionStart] = useState<{ pcId: string; hour: number; isHalf: boolean; date: string; timestamp: number } | null>(null);
  const [selectionEnd, setSelectionEnd] = useState<{ pcId: string; hour: number; isHalf: boolean; timestamp: number } | null>(null);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [menuPosition, setMenuPosition] = useState<{ [key: string]: { align: 'left' | 'right', vertical: 'top' | 'bottom' } }>({});
  const [isFiltersMenuOpen, setIsFiltersMenuOpen] = useState(false);
  const [filterZones, setFilterZones] = useState<ZoneType[]>([]);
  const [filterStatuses, setFilterStatuses] = useState<string[]>([]);
  const [filterLockStates, setFilterLockStates] = useState<boolean[]>([]);
  const [filterProtectionStates, setFilterProtectionStates] = useState<boolean[]>([]);
  const [selectedPcIds, setSelectedPcIds] = useState<Set<string>>(new Set());
  const [isBulkActionsModalOpen, setIsBulkActionsModalOpen] = useState(false);
  const [isBulkModeActive, setIsBulkModeActive] = useState(false);
  const [showArchived, setShowArchived] = useState(false);
  const [hoveredActiveBookingId, setHoveredActiveBookingId] = useState<string | null>(null);

  const timelineRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLDivElement>(null);
  const menuRefs = useRef<{ [key: string]: HTMLDivElement | null }>({});
  const filterButtonRefs = useRef<{ [key: string]: HTMLButtonElement | null }>({});
  const filtersInitialized = useRef(false);

  const hoursArray = useMemo(() => Array.from({ length: renderedHours }, (_, i) => {
    const d = new Date(baseDate);
    d.setHours(d.getHours() + i);
    return {
      hour: d.getHours(),
      display: `${d.getHours() < 10 ? '0' : ''}${d.getHours()}:00`,
      fullDate: d,
      isNewDay: d.getHours() === 0,
      timestamp: d.getTime()
    };
  }), [renderedHours, baseDate]);

  useEffect(() => {
    const updateNowPosition = () => {
      const diffMs = currentTime.getTime() - baseDate.getTime();
      const diffHours = diffMs / (1000 * 60 * 60);
      setNowPosition(diffHours * 120);
    };
    updateNowPosition();
  }, [baseDate, currentTime]);

  // НЕ устанавливаем функцию закрытия автоматически - это вызывает проблемы
  // Функция будет установлена только когда действительно нужно закрыть модалку из другого места
  // useEffect(() => {
  //   if (isBulkActionsModalOpen && setCloseBulkActionsModal) {
  //     const timeoutId = setTimeout(() => {
  //       if (setCloseBulkActionsModal && isBulkActionsModalOpen) {
  //         setCloseBulkActionsModal(() => {
  //           setIsBulkActionsModalOpen(false);
  //           setIsBulkModeActive(false);
  //           setSelectedPcIds(new Set());
  //         });
  //       }
  //     }, 1000);
  //     return () => clearTimeout(timeoutId);
  //   } else if (!isBulkActionsModalOpen && setCloseBulkActionsModal) {
  //     setCloseBulkActionsModal(null);
  //   }
  // }, [isBulkActionsModalOpen, setCloseBulkActionsModal]);

  const scrollToNow = useCallback(() => {
    if (timelineRef.current && nowPosition > 0) {
      const targetScroll = nowPosition - 240;
      timelineRef.current.scrollTo({ left: targetScroll, behavior: 'smooth' });
    }
  }, [nowPosition]);

  const scrollToDate = useCallback((dateStr: string) => {
    if (timelineRef.current) {
      const targetDate = new Date(dateStr);
      const diffMs = targetDate.getTime() - baseDate.getTime();
      const diffHours = diffMs / (1000 * 60 * 60);
      const targetScroll = diffHours * 120;
      timelineRef.current.scrollTo({ left: targetScroll, behavior: 'smooth' });
    }
  }, [baseDate]);

  useImperativeHandle(ref, () => ({
    scrollToNow,
    scrollToDate
  }), [scrollToNow, scrollToDate]);

  const handleScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
    const target = e.currentTarget;
    if (headerRef.current) headerRef.current.scrollLeft = target.scrollLeft;
    const scrollRight = target.scrollWidth - target.scrollLeft - target.clientWidth;
    if (scrollRight < 1500) {
      setRenderedHours(prev => prev + 120);
    }
  }, []);

  const getBookingsForPC = useCallback((pcId: string) => {
    return bookings.filter(b => b.pcId === pcId);
  }, [bookings]);

  const getPcModePeriodsForPc = useCallback((pcId: string) => {
    return pcModePeriods.filter(p => p.pcId === pcId);
  }, [pcModePeriods]);

  const getActivePcMode = useCallback((pcId: string): PcModePeriod | null => {
    const nowTime = currentTime.getTime();
    return pcModePeriods.find(p => {
      if (p.pcId !== pcId) return false;
      return nowTime >= new Date(p.from).getTime() && nowTime < new Date(p.to).getTime();
    }) || null;
  }, [pcModePeriods, currentTime]);

  const pcDataMap = useMemo(() => {
    const map = new Map<string, {
      pcNumber: number;
      isOnline: boolean;
      isRebooting: boolean;
      isOccupied: boolean;
      activeMode: PcModePeriod | null;
      effectiveIsLocked: boolean;
      validActiveBooking: Booking | null;
    }>();
    
    pcs.forEach((pc, index) => {
      const pcNumber = index + 1;
      const { isOnline, isRebooting } = getPcOnlineStatus(pc.id, pcNumber);
      const pcBookings = getBookingsForPC(pc.id);
      let validActiveBooking = null;
      for (const b of pcBookings) {
        if (b.isCompleted && !b.isTransferred) continue;
        const status = getBookingStatus(b, currentTime, horizonMinutes);
        if (status !== 'current') continue;
        const { cardWidth, segments } = getCardSegments(b, currentTime, baseDate, horizonMinutes, bookings);
        if (cardWidth > 0 && segments.length > 0) {
          validActiveBooking = b;
          break;
        }
      }
      const isOccupied = validActiveBooking != null;
      const activeMode = getActivePcMode(pc.id);
      let effectiveIsLocked: boolean;
      if (isOccupied) {
        effectiveIsLocked = false;
      } else if (activeMode && activeMode.type === 'maintenance') {
        effectiveIsLocked = pc.isLocked;
      } else {
        effectiveIsLocked = pc.isLocked;
      }
      
      map.set(pc.id, {
        pcNumber,
        isOnline,
        isRebooting,
        isOccupied,
        activeMode,
        effectiveIsLocked,
        validActiveBooking
      });
    });
    
    return map;
  }, [pcs, getPcOnlineStatus, getBookingsForPC, getBookingStatus, getCardSegments, getActivePcMode, currentTime, baseDate, horizonMinutes, bookings]);

  const getAvailableZones = useMemo(() => {
    const zones = new Set<ZoneType>();
    pcs.forEach(pc => zones.add(pc.zone));
    return Array.from(zones);
  }, [pcs]);

  const getAvailableStatuses = useMemo(() => {
    const statuses = new Set<string>();
    pcs.forEach(pc => {
      const data = pcDataMap.get(pc.id);
      if (data) {
        const sToNextBooking = getSecondsUntilNextBooking(pc.id, bookings, currentTime, horizonMinutes);
        const sToNextPeriod = getSecondsUntilNextPcModePeriod(pc.id, pcModePeriods, currentTime);
        let sToNext: number | null = (sToNextBooking !== null && sToNextPeriod !== null) ? Math.min(sToNextBooking, sToNextPeriod) : (sToNextBooking ?? sToNextPeriod);
        const hasFreeStatusOn = !data.isOccupied && !data.activeMode && data.isOnline && !data.isRebooting && sToNext !== null && sToNext <= freeStatusThresholdMinutes * 60;
        statuses.add(getPcStatusForFilter(pc, data.pcNumber, data.isOccupied, data.activeMode, data.isRebooting, data.isOnline, hasFreeStatusOn));
      }
    });
    return Array.from(statuses);
  }, [pcs, pcDataMap, bookings, currentTime, horizonMinutes, pcModePeriods, freeStatusThresholdMinutes]);

  const getAvailableLockStates = useMemo(() => {
    const states = new Set<boolean>();
    pcs.forEach(pc => {
      const data = pcDataMap.get(pc.id);
      if (data) states.add(data.effectiveIsLocked);
    });
    return Array.from(states);
  }, [pcs, pcDataMap]);

  const getAvailableProtectionStates = useMemo(() => {
    const states = new Set<boolean>();
    pcs.forEach(pc => states.add(pc.isProtected));
    return Array.from(states);
  }, [pcs]);

  // Инициализация фильтров: выбираем все значения по умолчанию при первом рендере
  useEffect(() => {
    if (!filtersInitialized.current && getAvailableZones.length > 0 && getAvailableStatuses.length > 0) {
      setFilterZones([...getAvailableZones]);
      setFilterStatuses([...getAvailableStatuses]);
      setFilterLockStates([...getAvailableLockStates]);
      setFilterProtectionStates([...getAvailableProtectionStates]);
      filtersInitialized.current = true;
    }
  }, [getAvailableZones, getAvailableStatuses, getAvailableLockStates, getAvailableProtectionStates]);

  const filterPc = useCallback((pc: PC): boolean => {
    const data = pcDataMap.get(pc.id);
    if (!data) return false;

    // Фильтр по архиву
    const isArchived = archivedPcIds.has(pc.id);
    if (showArchived && !isArchived) {
      return false; // Показываем только архивированные
    }
    if (!showArchived && isArchived) {
      return false; // Скрываем архивированные в обычном режиме
    }

    // Фильтр по зонам
    // Пустой массив = ничего не выбрано (ничего не показывать)
    // Массив со всеми зонами = все выбраны (показать все) - фильтр не применяется
    // Иначе - показываем только выбранные зоны
    if (filterZones.length === 0) {
      return false; // Ничего не выбрано - ничего не показываем
    }
    const allZonesSelected = filterZones.length === getAvailableZones.length && 
      getAvailableZones.every(z => filterZones.includes(z));
    if (!allZonesSelected && !filterZones.includes(pc.zone)) {
      return false;
    }
    
    // Фильтр по статусам
    // Пустой массив = ничего не выбрано (ничего не показывать)
    // Массив со всеми статусами = все выбраны (показать все) - фильтр не применяется
    // Иначе - показываем только выбранные статусы
    if (filterStatuses.length === 0) {
      return false; // Ничего не выбрано - ничего не показываем
    }
    const allStatusesSelected = filterStatuses.length === getAvailableStatuses.length && 
      getAvailableStatuses.every(s => filterStatuses.includes(s));
    if (!allStatusesSelected) {
      const sToNextBooking = getSecondsUntilNextBooking(pc.id, bookings, currentTime, horizonMinutes);
      const sToNextPeriod = getSecondsUntilNextPcModePeriod(pc.id, pcModePeriods, currentTime);
      let sToNext: number | null = (sToNextBooking !== null && sToNextPeriod !== null) ? Math.min(sToNextBooking, sToNextPeriod) : (sToNextBooking ?? sToNextPeriod);
      const hasFreeStatusOn = !data.isOccupied && !data.activeMode && data.isOnline && !data.isRebooting && sToNext !== null && sToNext <= freeStatusThresholdMinutes * 60;
      const pcStatus = getPcStatusForFilter(pc, data.pcNumber, data.isOccupied, data.activeMode, data.isRebooting, data.isOnline, hasFreeStatusOn);
      if (!filterStatuses.includes(pcStatus)) {
        return false;
      }
    }
    
    // Фильтр по состоянию замочка
    // Пустой массив = ничего не выбрано (ничего не показывать)
    // Массив со всеми состояниями = все выбраны (показать все) - фильтр не применяется
    // Иначе - показываем только выбранные состояния
    if (filterLockStates.length === 0) {
      return false; // Ничего не выбрано - ничего не показываем
    }
    const allLockStatesSelected = filterLockStates.length === getAvailableLockStates.length && 
      getAvailableLockStates.every(s => filterLockStates.includes(s));
    if (!allLockStatesSelected && !filterLockStates.includes(data.effectiveIsLocked)) {
      return false;
    }
    
    // Фильтр по состоянию защиты
    // Пустой массив = ничего не выбрано (ничего не показывать)
    // Массив со всеми состояниями = все выбраны (показать все) - фильтр не применяется
    // Иначе - показываем только выбранные состояния
    if (filterProtectionStates.length === 0) {
      return false; // Ничего не выбрано - ничего не показываем
    }
    const allProtectionStatesSelected = filterProtectionStates.length === getAvailableProtectionStates.length && 
      getAvailableProtectionStates.every(s => filterProtectionStates.includes(s));
    if (!allProtectionStatesSelected && !filterProtectionStates.includes(pc.isProtected)) {
      return false;
    }

    return true;
  }, [pcDataMap, filterZones, filterStatuses, filterLockStates, filterProtectionStates, getAvailableZones, getAvailableStatuses, getAvailableLockStates, getAvailableProtectionStates, bookings, currentTime, horizonMinutes, pcModePeriods, freeStatusThresholdMinutes, archivedPcIds, showArchived]);

  const zones: { name: ZoneType; label: string }[] = [
    { name: 'VIP', label: 'VIP LOUNGE' },
    { name: 'Normal', label: 'ОСНОВНОЙ ЗАЛ' },
    { name: 'Bootcamp', label: 'BOOTCAMP' }
  ];

  const filteredPcsByZone = useMemo(() => {
    const map = new Map<ZoneType, PC[]>();
    zones.forEach(z => {
      map.set(z.name, pcs.filter(pc => pc.zone === z.name && filterPc(pc)));
    });
    return map;
  }, [pcs, filterPc]);

  const handleMouseDown = (pcId: string, hourData: any, isHalf: boolean) => {
    const cellTime = new Date(hourData.timestamp);
    if (isHalf) cellTime.setMinutes(30);
    setIsDragging(true);
    setSelectionStart({ pcId, hour: hourData.hour, isHalf, date: cellTime.toISOString().split('T')[0], timestamp: cellTime.getTime() });
    setSelectionEnd({ pcId, hour: hourData.hour, isHalf, timestamp: cellTime.getTime() });
  };

  const handleMouseEnter = (pcId: string, hourData: any, isHalf: boolean) => {
    if (isDragging && selectionStart && selectionStart.pcId === pcId) {
      const cellTime = new Date(hourData.timestamp);
      if (isHalf) cellTime.setMinutes(30);
      setSelectionEnd({ pcId, hour: hourData.hour, isHalf, timestamp: cellTime.getTime() });
    }
  };

  const handleMouseUp = useCallback(() => {
    if (isDragging && selectionStart && selectionEnd) {
      const nowTime = currentTime.getTime();
      const rawStart = Math.min(selectionStart.timestamp, selectionEnd.timestamp);
      const rawEnd = Math.max(selectionStart.timestamp, selectionEnd.timestamp) + 1800000;
      const startTs = Math.max(rawStart, nowTime);
      
      const startD = new Date(startTs);
      const endD = new Date(rawEnd);
      const duration = Math.round((rawEnd - startTs) / 60000);
      
      onSelectionComplete({
        pcId: selectionStart.pcId,
        startTime: `${startD.getHours().toString().padStart(2,'0')}:${startD.getMinutes().toString().padStart(2,'0')}`,
        endTime: `${endD.getHours().toString().padStart(2,'0')}:${endD.getMinutes().toString().padStart(2,'0')}`,
        date: startD.toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric' }),
        durationMinutes: duration > 0 ? duration : 30
      });
    }
    setIsDragging(false);
    setSelectionStart(null);
    setSelectionEnd(null);
  }, [isDragging, selectionStart, selectionEnd, currentTime, onSelectionComplete]);

  useEffect(() => {
    window.addEventListener('mouseup', handleMouseUp);
    return () => window.removeEventListener('mouseup', handleMouseUp);
  }, [handleMouseUp]);

  const isCellSelected = (pcId: string, hour: number, isHalf: boolean, timestamp: number) => {
    if (!selectionStart || !selectionEnd || selectionStart.pcId !== pcId) return false;
    const currentTs = timestamp + (isHalf ? 1800000 : 0);
    const minTs = Math.min(selectionStart.timestamp, selectionEnd.timestamp);
    const maxTs = Math.max(selectionStart.timestamp, selectionEnd.timestamp);
    return currentTs >= minTs && currentTs <= maxTs;
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 border-t border-gray-100 overflow-hidden">
      <div className="flex shrink-0 border-b border-gray-200 bg-white z-[60]">
        <div className="w-[480px] border-r border-gray-200 bg-white shrink-0 z-[70] overflow-y-auto" style={{ overflowX: 'visible' }}>
          <div className="px-4 py-3 border-b border-gray-200 flex items-center justify-between gap-3" style={{ overflow: 'visible', position: 'relative' }}>
            <div className="flex-1 filter-dropdown-container" style={{ overflow: 'visible' }}>
              <div className="relative flex-shrink-0 flex items-center gap-2" style={{ overflow: 'visible' }}>
                {/* Фильтры */}
                <div className="relative group" style={{ overflow: 'visible' }}>
                  <button
                    ref={(el) => { if (filterButtonRefs.current) filterButtonRefs.current['filters'] = el; }}
                    onClick={(e) => { e.stopPropagation(); setIsFiltersMenuOpen(!isFiltersMenuOpen); }}
                    onMouseEnter={(e) => {
                      const rect = e.currentTarget.getBoundingClientRect();
                      const tooltip = e.currentTarget.parentElement?.querySelector('.tooltip-filters') as HTMLElement;
                      if (tooltip) {
                        tooltip.style.left = `${rect.left + rect.width / 2}px`;
                        tooltip.style.top = `${rect.bottom + 8}px`;
                      }
                    }}
                    className={`w-10 h-10 flex items-center justify-center rounded-lg transition-colors border ${
                      isFiltersMenuOpen
                        ? 'bg-green-500 text-white border-green-500'
                        : 'bg-gray-50 border-gray-200 text-gray-700 hover:bg-gray-100'
                    }`}
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
                    </svg>
                  </button>
                  {/* Tooltip */}
                  <div className="tooltip-filters fixed px-2 py-1 bg-gray-900 text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-[200] shadow-lg -translate-x-1/2">
                    Фильтры
                    {(filterZones.length > 0 || filterStatuses.length > 0 || filterLockStates.length > 0 || filterProtectionStates.length > 0) && (
                      <span className="ml-1 text-green-400">
                        ({[filterZones.length, filterStatuses.length, filterLockStates.length, filterProtectionStates.length].filter(c => c > 0).length})
                      </span>
                    )}
                    <div className="absolute left-1/2 -translate-x-1/2 bottom-full w-0 h-0 border-l-4 border-r-4 border-b-4 border-transparent border-b-gray-900"></div>
                  </div>
                </div>
                {/* Массовые действия */}
                <div className="relative group" style={{ overflow: 'visible' }}>
                  <button
                    onMouseEnter={(e) => {
                      const rect = e.currentTarget.getBoundingClientRect();
                      const tooltip = e.currentTarget.parentElement?.querySelector('.tooltip-bulk') as HTMLElement;
                      if (tooltip) {
                        tooltip.style.left = `${rect.left + rect.width / 2}px`;
                        tooltip.style.top = `${rect.bottom + 8}px`;
                      }
                    }}
                    onClick={(e) => { 
                      e.stopPropagation(); 
                      e.preventDefault();
                      const newBulkModeActive = !isBulkModeActive;
                      if (newBulkModeActive) {
                        // ВАЖНО: сначала сбрасываем функцию закрытия, чтобы избежать конфликтов
                        if (setCloseBulkActionsModal) {
                          setCloseBulkActionsModal(null);
                        }
                        // Открываем модалку БЕЗ закрытия других сайдбаров
                        // (закрытие других сайдбаров может вызвать побочные эффекты, которые закроют эту модалку)
                        setIsBulkModeActive(true);
                        setIsBulkActionsModalOpen(true);
                        // НЕ закрываем другие сайдбары здесь - они закроются автоматически при открытии этой модалки
                      } else {
                        setIsBulkActionsModalOpen(false);
                        setIsBulkModeActive(false);
                        setSelectedPcIds(new Set());
                        if (setCloseBulkActionsModal) setCloseBulkActionsModal(null);
                      }
                    }}
                    className={`w-10 h-10 flex items-center justify-center rounded-lg transition-colors border ${
                      isBulkModeActive
                        ? 'bg-green-500 text-white border-green-500'
                        : selectedPcIds.size > 0
                        ? 'bg-green-50 border-green-200 text-green-700'
                        : 'bg-gray-50 border-gray-200 text-gray-700 hover:bg-gray-100'
                    }`}
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                    </svg>
                  </button>
                  {/* Tooltip */}
                  <div className="tooltip-bulk fixed px-2 py-1 bg-gray-900 text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-[200] shadow-lg -translate-x-1/2">
                    Массовые действия
                    {selectedPcIds.size > 0 && (
                      <span className="ml-1 text-green-400">
                        ({selectedPcIds.size})
                      </span>
                    )}
                    <div className="absolute left-1/2 -translate-x-1/2 bottom-full w-0 h-0 border-l-4 border-r-4 border-b-4 border-transparent border-b-gray-900"></div>
                  </div>
                </div>
                {/* Архив */}
                <div className="relative group" style={{ overflow: 'visible' }}>
                  <button 
                    onMouseEnter={(e) => {
                      const rect = e.currentTarget.getBoundingClientRect();
                      const tooltip = e.currentTarget.parentElement?.querySelector('.tooltip-archive') as HTMLElement;
                      if (tooltip) {
                        tooltip.style.left = `${rect.left + rect.width / 2}px`;
                        tooltip.style.top = `${rect.bottom + 8}px`;
                      }
                    }}
                    onClick={() => setShowArchived(!showArchived)}
                    className={`w-10 h-10 flex items-center justify-center rounded-lg transition-colors border ${
                      showArchived
                        ? 'bg-green-500 text-white border-green-500'
                        : 'bg-gray-50 border-gray-200 text-gray-700 hover:bg-gray-100'
                    }`}
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4" />
                    </svg>
                  </button>
                  {/* Tooltip */}
                  <div className="tooltip-archive fixed px-2 py-1 bg-gray-900 text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-[200] shadow-lg -translate-x-1/2">
                    {showArchived ? 'Показать активные ПК' : 'Показать архивированные ПК'}
                    <div className="absolute left-1/2 -translate-x-1/2 bottom-full w-0 h-0 border-l-4 border-r-4 border-b-4 border-transparent border-b-gray-900"></div>
                  </div>
                </div>
                
                {/* Гибрид */}
                <div className="relative group" style={{ overflow: 'visible' }}>
                  <button
                    onMouseEnter={(e) => {
                      const rect = e.currentTarget.getBoundingClientRect();
                      const tooltip = e.currentTarget.parentElement?.querySelector('.tooltip-hybrid') as HTMLElement;
                      if (tooltip) {
                        tooltip.style.left = `${rect.left + rect.width / 2}px`;
                        tooltip.style.top = `${rect.bottom + 8}px`;
                      }
                    }}
                    className="w-10 h-10 flex items-center justify-center rounded-lg transition-colors border bg-gray-50 border-gray-200 text-gray-700 hover:bg-gray-100"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z" />
                    </svg>
                  </button>
                  {/* Tooltip */}
                  <div className="tooltip-hybrid fixed px-2 py-1 bg-gray-900 text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-[200] shadow-lg -translate-x-1/2">
                    Гибрид
                    <div className="absolute left-1/2 -translate-x-1/2 bottom-full w-0 h-0 border-l-4 border-r-4 border-b-4 border-transparent border-b-gray-900"></div>
                  </div>
                </div>
                
                {/* Мониторинг */}
                <div className="relative group" style={{ overflow: 'visible' }}>
                  <button
                    onMouseEnter={(e) => {
                      const rect = e.currentTarget.getBoundingClientRect();
                      const tooltip = e.currentTarget.parentElement?.querySelector('.tooltip-monitor') as HTMLElement;
                      if (tooltip) {
                        tooltip.style.left = `${rect.left + rect.width / 2}px`;
                        tooltip.style.top = `${rect.bottom + 8}px`;
                      }
                    }}
                    className="w-10 h-10 flex items-center justify-center rounded-lg transition-colors border bg-gray-50 border-gray-200 text-gray-700 hover:bg-gray-100"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                    </svg>
                  </button>
                  {/* Tooltip */}
                  <div className="tooltip-monitor fixed px-2 py-1 bg-gray-900 text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-[200] shadow-lg -translate-x-1/2">
                    Мониторинг
                    <div className="absolute left-1/2 -translate-x-1/2 bottom-full w-0 h-0 border-l-4 border-r-4 border-b-4 border-transparent border-b-gray-900"></div>
                  </div>
                </div>
                {isFiltersMenuOpen && (() => {
                  const buttonRect = filterButtonRefs.current?.['filters']?.getBoundingClientRect();
                  return buttonRect ? (
                    <div 
                      onClick={(e) => e.stopPropagation()}
                      className="filters-menu fixed bg-white border border-gray-200 rounded-lg shadow-lg z-[100] min-w-[280px] max-w-[400px] max-h-[80vh] overflow-y-auto"
                      style={{ top: `${buttonRect.bottom + 4}px`, left: `${buttonRect.left}px` }}
                    >
                      {/* Фильтр по зонам */}
                      <div className="px-4 py-3 border-b border-gray-100">
                        <div className="flex items-center justify-between mb-2">
                          <div className="text-[12px] font-bold text-gray-700">Зоны</div>
                          <button onClick={() => {
                            const allSelected = filterZones.length === getAvailableZones.length && getAvailableZones.every(z => filterZones.includes(z));
                            if (allSelected) {
                              // Если все выбраны, снимаем все (устанавливаем пустой массив)
                              setFilterZones([]);
                            } else {
                              // Если не все выбраны, выбираем все доступные
                              setFilterZones([...getAvailableZones]);
                            }
                          }} className="text-[10px] text-blue-600 hover:text-blue-800 font-medium">
                            {(filterZones.length === getAvailableZones.length && getAvailableZones.every(z => filterZones.includes(z))) ? 'Снять все' : 'Выбрать все'}
                          </button>
                        </div>
                        <div className="space-y-1">
                          {zones.map(zone => {
                            const isAvailable = getAvailableZones.includes(zone.name);
                            const isSelected = filterZones.length === 0 ? false : filterZones.includes(zone.name);
                            return (
                              <label key={zone.name} className={`flex items-center gap-2 px-2 py-1.5 rounded ${isAvailable ? 'hover:bg-gray-50 cursor-pointer' : 'opacity-50 cursor-not-allowed'}`}>
                                <input type="checkbox" checked={isSelected} disabled={!isAvailable} onChange={() => {
                                  if (!isAvailable) return;
                                  if (filterZones.length === 0) {
                                    // Если ничего не выбрано (пустой массив), добавляем эту зону
                                    setFilterZones([zone.name]);
                                  } else if (filterZones.includes(zone.name)) {
                                    // Если зона выбрана, снимаем её
                                    const newZones = filterZones.filter(z => z !== zone.name);
                                    setFilterZones(newZones);
                                  } else {
                                    // Если зона не выбрана, добавляем её
                                    setFilterZones([...filterZones, zone.name]);
                                  }
                                }} className="w-4 h-4 text-slate-700 border-gray-300 rounded focus:ring-slate-500 disabled:opacity-50 disabled:cursor-not-allowed" />
                                <span className={`text-[11px] font-medium ${isAvailable ? 'text-gray-700' : 'text-gray-400'}`}>{zone.label}</span>
                              </label>
                            );
                          })}
                        </div>
                      </div>
                      {/* Фильтр по статусам */}
                      <div className="px-4 py-3 border-b border-gray-100">
                        <div className="flex items-center justify-between mb-2">
                          <div className="text-[12px] font-bold text-gray-700">Статусы</div>
                          <button onClick={() => {
                            const allSelected = filterStatuses.length === getAvailableStatuses.length && getAvailableStatuses.every(s => filterStatuses.includes(s));
                            if (allSelected) {
                              // Если все выбраны, снимаем все (устанавливаем пустой массив)
                              setFilterStatuses([]);
                            } else {
                              // Если не все выбраны, выбираем все доступные
                              setFilterStatuses([...getAvailableStatuses]);
                            }
                          }} className="text-[10px] text-blue-600 hover:text-blue-800 font-medium">
                            {(filterStatuses.length === getAvailableStatuses.length && getAvailableStatuses.every(s => filterStatuses.includes(s))) ? 'Снять все' : 'Выбрать все'}
                          </button>
                        </div>
                        <div className="space-y-1">
                          {['Свободен', 'Свободен на', 'Занят', 'Обслуживание', 'Резерв', 'Отключен'].map(status => {
                            const isAvailable = getAvailableStatuses.includes(status);
                            const isSelected = filterStatuses.length === 0 ? false : filterStatuses.includes(status);
                            return (
                              <label key={status} className={`flex items-center gap-2 px-2 py-1.5 rounded ${isAvailable ? 'hover:bg-gray-50 cursor-pointer' : 'opacity-50 cursor-not-allowed'}`}>
                                <input type="checkbox" checked={isSelected} disabled={!isAvailable} onChange={() => {
                                  if (!isAvailable) return;
                                  if (filterStatuses.length === 0) {
                                    // Если ничего не выбрано (пустой массив), добавляем этот статус
                                    setFilterStatuses([status]);
                                  } else if (filterStatuses.includes(status)) {
                                    // Если статус выбран, снимаем его
                                    const newStatuses = filterStatuses.filter(s => s !== status);
                                    setFilterStatuses(newStatuses);
                                  } else {
                                    // Если статус не выбран, добавляем его
                                    setFilterStatuses([...filterStatuses, status]);
                                  }
                                }} className="w-4 h-4 text-slate-700 border-gray-300 rounded focus:ring-slate-500 disabled:opacity-50 disabled:cursor-not-allowed" />
                                <span className={`text-[11px] font-medium ${isAvailable ? 'text-gray-700' : 'text-gray-400'}`}>{status}</span>
                              </label>
                            );
                          })}
                        </div>
                      </div>

                      {/* Фильтр по состоянию блокировки */}
                      <div className="px-4 py-3 border-b border-gray-100">
                        <div className="flex items-center justify-between mb-2">
                          <div className="text-[12px] font-bold text-gray-700">Блокировка</div>
                          <button onClick={() => {
                            const allSelected = filterLockStates.length === getAvailableLockStates.length && getAvailableLockStates.every(s => filterLockStates.includes(s));
                            if (allSelected) {
                              // Если все выбраны, снимаем все (устанавливаем пустой массив)
                              setFilterLockStates([]);
                            } else {
                              // Если не все выбраны, выбираем все доступные
                              setFilterLockStates([...getAvailableLockStates]);
                            }
                          }} className="text-[10px] text-blue-600 hover:text-blue-800 font-medium">
                            {(filterLockStates.length === getAvailableLockStates.length && getAvailableLockStates.every(s => filterLockStates.includes(s))) ? 'Снять все' : 'Выбрать все'}
                          </button>
                        </div>
                        <div className="space-y-1">
                          {[
                            { label: 'Заблокирован', value: true },
                            { label: 'Разблокирован', value: false }
                          ].map(lock => {
                            const isAvailable = getAvailableLockStates.includes(lock.value);
                            const isSelected = filterLockStates.length === 0 ? false : filterLockStates.includes(lock.value);
                            return (
                              <label key={lock.value.toString()} className={`flex items-center gap-2 px-2 py-1.5 rounded ${isAvailable ? 'hover:bg-gray-50 cursor-pointer' : 'opacity-50 cursor-not-allowed'}`}>
                                <input type="checkbox" checked={isSelected} disabled={!isAvailable} onChange={() => {
                                  if (!isAvailable) return;
                                  if (filterLockStates.length === 0) {
                                    // Если ничего не выбрано (пустой массив), добавляем это состояние
                                    setFilterLockStates([lock.value]);
                                  } else if (filterLockStates.includes(lock.value)) {
                                    // Если состояние выбрано, снимаем его
                                    const newStates = filterLockStates.filter(s => s !== lock.value);
                                    setFilterLockStates(newStates);
                                  } else {
                                    // Если состояние не выбрано, добавляем его
                                    setFilterLockStates([...filterLockStates, lock.value]);
                                  }
                                }} className="w-4 h-4 text-slate-700 border-gray-300 rounded focus:ring-slate-500 disabled:opacity-50 disabled:cursor-not-allowed" />
                                <span className={`text-[11px] font-medium ${isAvailable ? 'text-gray-700' : 'text-gray-400'}`}>{lock.label}</span>
                              </label>
                            );
                          })}
                        </div>
                      </div>

                      {/* Фильтр по состоянию защиты */}
                      <div className="px-4 py-3">
                        <div className="flex items-center justify-between mb-2">
                          <div className="text-[12px] font-bold text-gray-700">Защита</div>
                          <button onClick={() => {
                            const allSelected = filterProtectionStates.length === getAvailableProtectionStates.length && getAvailableProtectionStates.every(s => filterProtectionStates.includes(s));
                            if (allSelected) {
                              // Если все выбраны, снимаем все (устанавливаем пустой массив)
                              setFilterProtectionStates([]);
                            } else {
                              // Если не все выбраны, выбираем все доступные
                              setFilterProtectionStates([...getAvailableProtectionStates]);
                            }
                          }} className="text-[10px] text-blue-600 hover:text-blue-800 font-medium">
                            {(filterProtectionStates.length === getAvailableProtectionStates.length && getAvailableProtectionStates.every(s => filterProtectionStates.includes(s))) ? 'Снять все' : 'Выбрать все'}
                          </button>
                        </div>
                        <div className="space-y-1">
                          {[
                            { label: 'Включена', value: true },
                            { label: 'Выключена', value: false }
                          ].map(protection => {
                            const isAvailable = getAvailableProtectionStates.includes(protection.value);
                            const isSelected = filterProtectionStates.length === 0 ? false : filterProtectionStates.includes(protection.value);
                            return (
                              <label key={protection.value.toString()} className={`flex items-center gap-2 px-2 py-1.5 rounded ${isAvailable ? 'hover:bg-gray-50 cursor-pointer' : 'opacity-50 cursor-not-allowed'}`}>
                                <input type="checkbox" checked={isSelected} disabled={!isAvailable} onChange={() => {
                                  if (!isAvailable) return;
                                  if (filterProtectionStates.length === 0) {
                                    // Если ничего не выбрано (пустой массив), добавляем это состояние
                                    setFilterProtectionStates([protection.value]);
                                  } else if (filterProtectionStates.includes(protection.value)) {
                                    // Если состояние выбрано, снимаем его
                                    const newStates = filterProtectionStates.filter(s => s !== protection.value);
                                    setFilterProtectionStates(newStates);
                                  } else {
                                    // Если состояние не выбрано, добавляем его
                                    setFilterProtectionStates([...filterProtectionStates, protection.value]);
                                  }
                                }} className="w-4 h-4 text-slate-700 border-gray-300 rounded focus:ring-slate-500 disabled:opacity-50 disabled:cursor-not-allowed" />
                                <span className={`text-[11px] font-medium ${isAvailable ? 'text-gray-700' : 'text-gray-400'}`}>{protection.label}</span>
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  ) : null;
                })()}
              </div>
            </div>
          </div>
        </div>
        <div className="flex-1 overflow-hidden no-scrollbar" ref={headerRef}>
          <div className="flex min-w-max relative">
            {hoursArray.map((item, idx) => (
              <div key={idx} className={`w-[120px] border-r border-gray-200 h-14 flex flex-col items-center justify-center bg-white shrink-0 ${item.isNewDay ? 'border-l-2 border-l-blue-500 bg-blue-50/10' : ''}`}>
                <span className={`text-[11px] font-bold ${item.isNewDay ? 'text-blue-600' : 'text-gray-800'}`}>{item.display}</span>
                {item.isNewDay && <span className="text-[8px] text-blue-500 font-black uppercase mt-0.5">{item.fullDate.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' })}</span>}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-x-auto overflow-y-auto relative no-scrollbar" ref={timelineRef} onScroll={handleScroll}>
        <div className="min-w-max flex relative">
          {/* Left PCs Panel */}
          <div className="w-[480px] sticky left-0 z-[50] bg-white border-r border-gray-200 shadow-[6px_0_12px_-6px_rgba(0,0,0,0.1)]">
            {zones.map(zone => (
              <div key={zone.name}>
                <div className="h-10 bg-[#F1F3F5] border-b border-gray-200 flex items-center px-8 justify-between">
                  <div className="flex items-center gap-3">
                    {isBulkModeActive && (
                      <input
                        type="checkbox"
                        checked={(filteredPcsByZone.get(zone.name) || []).length > 0 && (filteredPcsByZone.get(zone.name) || []).every(pc => selectedPcIds.has(pc.id))}
                        onChange={(e) => {
                          const zonePcs = filteredPcsByZone.get(zone.name) || [];
                          setSelectedPcIds(prev => {
                            const newSet = new Set(prev);
                            if (e.target.checked) {
                              // Проверяем, можно ли выбрать все ПК в зоне (нельзя смешивать статусы)
                              const zonePcsStatuses = zonePcs.map(pc => {
                                const num = pcs.findIndex(p => p.id === pc.id) + 1;
                                const { isOnline } = getPcOnlineStatus(pc.id, num);
                                return { pc, isOnline };
                              });
                              const hasOnline = zonePcsStatuses.some(s => s.isOnline);
                              const hasOffline = zonePcsStatuses.some(s => !s.isOnline);
                              
                              // Если в зоне есть и включенные и выключенные - не выбираем
                              if (hasOnline && hasOffline) return newSet;
                              
                              // Проверяем, нет ли уже выбранных ПК с другим статусом
                              const existingHasOnline = Array.from(newSet).some(id => {
                                const p = pcs.find(p => p.id === id);
                                if (!p) return false;
                                const num = pcs.findIndex(p => p.id === id) + 1;
                                const { isOnline: online } = getPcOnlineStatus(id, num);
                                return online;
                              });
                              const existingHasOffline = Array.from(newSet).some(id => {
                                const p = pcs.find(p => p.id === id);
                                if (!p) return false;
                                const num = pcs.findIndex(p => p.id === id) + 1;
                                const { isOnline: online } = getPcOnlineStatus(id, num);
                                return !online;
                              });
                              
                              if (hasOnline && existingHasOffline) return newSet;
                              if (hasOffline && existingHasOnline) return newSet;
                              
                              zonePcs.forEach(pc => newSet.add(pc.id));
                            } else {
                              zonePcs.forEach(pc => newSet.delete(pc.id));
                            }
                            return newSet;
                          });
                        }}
                        className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500 cursor-pointer"
                      />
                    )}
                    <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">{zone.label}</span>
                  </div>
                  <span className="text-[10px] text-gray-400 font-bold">{filteredPcsByZone.get(zone.name)?.length || 0}</span>
                </div>
                {(filteredPcsByZone.get(zone.name) || []).map((pc) => {
                  const data = pcDataMap.get(pc.id)!;
                  const { isOnline, isRebooting } = data; 
                  const activeMode = data.activeMode;
                  const validActiveBooking = data.validActiveBooking;
                  
                  let statusLabel: string = "";
                  let statusColor: string = "";
                  let isOccupied: boolean = data.isOccupied;
                  let remainingSeconds: number | null = null;

                  if (isRebooting) {
                    statusLabel = ""; statusColor = "text-gray-400/70";
                  } else if (!isOnline) {
                    statusLabel = ""; statusColor = "text-red-500/70";
                  } else if (activeMode) {
                    statusLabel = "";
                    statusColor = activeMode.type === 'maintenance' ? 'text-amber-600/80' : 'text-blue-600/80';
                  } else if (validActiveBooking != null) {
                    isOccupied = true;
                    const totalDuration = getTotalDurationMinutes(validActiveBooking);
                    const nowStr = `${currentTime.getHours().toString().padStart(2, '0')}:${currentTime.getMinutes().toString().padStart(2, '0')}`;
                    const remainingMinutesVal = validActiveBooking.endTime ? getDurationMinutes(nowStr, validActiveBooking.endTime) : 0;
                    
                    statusLabel = "Остаток"; statusColor = "text-blue-600/80";
                    if (validActiveBooking.endTime && validActiveBooking.startTime) {
                      const [eh, em] = validActiveBooking.endTime.split(':').map(Number);
                      const endDate = new Date(currentTime);
                      endDate.setHours(eh, em, 0, 0);
                      const startDate = new Date(currentTime);
                      const [sh, sm] = validActiveBooking.startTime.split(':').map(Number);
                      startDate.setHours(sh, sm, 0, 0);
                      if (startDate.getTime() > currentTime.getTime()) startDate.setDate(startDate.getDate() - 1);
                      if (endDate.getTime() <= startDate.getTime()) endDate.setDate(endDate.getDate() + 1);
                      remainingSeconds = Math.max(0, Math.floor((endDate.getTime() - currentTime.getTime()) / 1000));
                    }
                  } else {
                    isOccupied = false;
                    const sToNextBooking = getSecondsUntilNextBooking(pc.id, bookings, currentTime, horizonMinutes);
                    const sToNextPeriod = getSecondsUntilNextPcModePeriod(pc.id, pcModePeriods, currentTime);
                    let sToNext: number | null = (sToNextBooking !== null && sToNextPeriod !== null) ? Math.min(sToNextBooking, sToNextPeriod) : (sToNextBooking ?? sToNextPeriod);
                    if (sToNext !== null) { statusLabel = ""; statusColor = "text-amber-500/80"; remainingSeconds = sToNext; }
                    else { statusLabel = ""; statusColor = "text-green-500/80"; }
                  }
                  
                  const effectiveIsLocked = isOccupied ? false : (activeMode && activeMode.type === 'maintenance' ? pc.isLocked : pc.isLocked);
                  const isLockButtonEnabledVal = isOnline && (isOccupied || (activeMode && activeMode.type === 'maintenance') || !pc.isLocked);
                  const isSelected = selectedPcIds.has(pc.id);
                  
                  // Проверяем, можно ли выбрать этот ПК (нельзя смешивать включенные и выключенные)
                  let canSelectThisPc = true;
                  if (isBulkModeActive && selectedPcIds.size > 0 && !isSelected) {
                    const hasOnline = Array.from(selectedPcIds).some(id => {
                      const p = pcs.find(p => p.id === id);
                      if (!p) return false;
                      const num = pcs.findIndex(p => p.id === id) + 1;
                      const { isOnline: online } = getPcOnlineStatus(id, num);
                      return online;
                    });
                    const hasOffline = Array.from(selectedPcIds).some(id => {
                      const p = pcs.find(p => p.id === id);
                      if (!p) return false;
                      const num = pcs.findIndex(p => p.id === id) + 1;
                      const { isOnline: online } = getPcOnlineStatus(id, num);
                      return !online;
                    });
                    if (isOnline && hasOffline) canSelectThisPc = false;
                    if (!isOnline && hasOnline) canSelectThisPc = false;
                  }

                  return (
                    <div key={pc.id} className={`h-[56px] border-b border-gray-100 flex items-center px-6 bg-white group hover:bg-gray-50 transition-colors relative ${isSelected && isBulkModeActive ? 'bg-blue-50/50' : ''}`}>
                      <div className="flex items-center gap-2 mr-3 shrink-0">
                        {isBulkModeActive && (
                          <input
                            type="checkbox"
                            checked={isSelected}
                            disabled={!canSelectThisPc}
                            onChange={(e) => {
                              e.stopPropagation();
                              if (!canSelectThisPc) return;
                              setSelectedPcIds(prev => {
                                const newSet = new Set(prev);
                                if (newSet.has(pc.id)) {
                                  newSet.delete(pc.id);
                                } else {
                                  newSet.add(pc.id);
                                }
                                return newSet;
                              });
                            }}
                            onClick={(e) => e.stopPropagation()}
                            className={`w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500 ${
                              canSelectThisPc ? 'cursor-pointer' : 'cursor-not-allowed opacity-30'
                            }`}
                            title={!canSelectThisPc ? 'Нельзя смешивать включенные и выключенные ПК' : ''}
                          />
                        )}
                        <div onClick={() => isOnline && !isRebooting && openQuickBooking(pc.id)} className={`w-12 h-10 flex items-center justify-center rounded-lg text-[13px] font-black border cursor-pointer transition-transform hover:scale-105 ${!isOnline || isRebooting ? 'bg-red-50/60 text-red-500/60 border-red-100/50 opacity-60' : 'bg-slate-100/80 text-slate-700 border-slate-200/60 shadow-sm'}`}>
                          {pc.name}
                        </div>
                        <button onClick={(e) => { e.stopPropagation(); if (!isRebooting) openPcModeModal(pc.id); }} disabled={isRebooting} className="w-8 h-8 rounded-lg flex items-center justify-center text-gray-400 hover:text-gray-600 disabled:opacity-30">
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" /></svg>
                        </button>
                      </div>
                      <div className="flex flex-col flex-1 min-w-0 justify-center gap-0 relative">
                        {statusLabel && <span className={`text-[10px] font-black uppercase leading-[1.1] ${statusColor}`}>{statusLabel}</span>}
                        <div 
                          className="flex items-center gap-2"
                          onMouseEnter={() => {
                            if (validActiveBooking && isOccupied && isOnline && !isRebooting) {
                              setHoveredActiveBookingId(validActiveBooking.id);
                            }
                          }}
                          onMouseLeave={() => {
                            setHoveredActiveBookingId(null);
                          }}
                        >
                          <span className={`text-[12px] font-bold leading-[1.1] ${!isOnline ? 'text-red-500/70' : isRebooting ? 'text-gray-400/70' : activeMode ? (activeMode.type === 'maintenance' ? 'text-amber-600/80' : 'text-blue-600/80') : statusLabel === '' && remainingSeconds !== null ? 'text-amber-500/80' : statusLabel === '' ? 'text-green-500/80' : 'text-slate-900'}`}>
                            {isRebooting ? "Перезагрузка" : !isOnline ? "Отключен" : activeMode ? (activeMode.type === 'maintenance' ? 'Обслуживание' : 'Резерв') : isOccupied && remainingSeconds !== null ? formatTimerFull(Math.abs(remainingSeconds)) : (remainingSeconds !== null ? formatTimerFull(remainingSeconds) : "Свободен")}
                          </span>
                          {validActiveBooking && isOccupied && isOnline && !isRebooting && hoveredActiveBookingId === validActiveBooking.id && (
                            <div className="flex items-center gap-1.5 ml-2">
                              {/* Пополнить баланс */}
                              {onAddBalance && (
                                <button
                                  onClick={(e) => { 
                                    e.stopPropagation(); 
                                    onAddBalance(validActiveBooking, pc); 
                                  }}
                                  className="w-7 h-7 bg-white/95 hover:bg-white rounded-lg shadow-md flex items-center justify-center transition-all hover:scale-110 border border-gray-200"
                                  title="Пополнить баланс"
                                >
                                  <svg className="w-4 h-4 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                  </svg>
                                </button>
                              )}

                              {/* Продлить сессию */}
                              {onExtendSession && setExtendingBooking && (
                                <button
                                  onClick={(e) => { 
                                    e.stopPropagation(); 
                                    setExtendingBooking({ booking: validActiveBooking, pc }); 
                                  }}
                                  className="w-7 h-7 bg-white/95 hover:bg-white rounded-lg shadow-md flex items-center justify-center transition-all hover:scale-110 border border-gray-200"
                                  title="Продлить сессию"
                                >
                                  <svg className="w-4 h-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                                  </svg>
                                </button>
                              )}

                              {/* Продать бар */}
                              {onSellBar && (
                                <button
                                  onClick={(e) => { 
                                    e.stopPropagation(); 
                                    onSellBar(validActiveBooking.id); 
                                  }}
                                  className="w-7 h-7 bg-white/95 hover:bg-white rounded-lg shadow-md flex items-center justify-center transition-all hover:scale-110 border border-gray-200"
                                  title="Продать бар"
                                >
                                  <svg className="w-4 h-4 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                                  </svg>
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 justify-end">
                        <button disabled={!isOnline || isRebooting} onClick={(e) => { e.stopPropagation(); if (isOnline && !isRebooting) setRemoteAccessPcId(pc.id); }} className={`w-8 h-8 rounded-lg flex items-center justify-center ${isOnline && !isRebooting ? 'bg-[#D7FF3B]/15 text-[#a8cc24]' : 'text-red-300/50 opacity-50'}`}>
                          <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M20 18c1.1 0 1.99-.9 1.99-2L22 6c0-1.1-.9-2-2-2H4c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2H0v2h24v-2h-4zM4 6h16v10H4V6z"/></svg>
                        </button>
                        <div className="flex items-center gap-1 ml-1">
                          <div className="relative">
                            <button disabled={!isLockButtonEnabledVal || loadingOperations[`${pc.id}-isLocked`]?.loading || isRebooting} onClick={(e) => { e.stopPropagation(); handleToggleAttempt(pc.id, 'isLocked', pc.isLocked, e); }} className={`p-1 transition-all ${!isLockButtonEnabledVal ? 'text-gray-400 opacity-50' : effectiveIsLocked ? 'text-[#a8cc24]' : 'text-red-400/70'}`}>
                              {loadingOperations[`${pc.id}-isLocked`]?.loading ? <svg className="w-6 h-6 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg> : <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">{effectiveIsLocked ? <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" /> : <path d="M10 2a5 5 0 00-5 5v2a2 2 0 00-2 2v5a2 2 0 002 2h10a2 2 0 002-2v-5a2 2 0 00-2-2H7V7a3 3 0 015.905-.75 1 1 0 001.937-.5A5 5 0 0010 2z" />}</svg>}
                            </button>
                            {errors[`${pc.id}-isLocked`] && <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-3 py-2 bg-red-500 text-white text-xs font-semibold rounded-lg shadow-lg z-50">{errors[`${pc.id}-isLocked`].message}</div>}
                          </div>
                          <div className="relative">
                            <button disabled={!isOnline || loadingOperations[`${pc.id}-isProtected`]?.loading || isRebooting} onClick={(e) => { e.stopPropagation(); handleToggleAttempt(pc.id, 'isProtected', pc.isProtected, e); }} className={`p-1 transition-all ${!isOnline ? 'text-red-400/60 opacity-50' : pc.isProtected ? 'text-[#a8cc24]' : 'text-red-400/70'}`}>
                              {loadingOperations[`${pc.id}-isProtected`]?.loading ? <svg className="w-6 h-6 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg> : <div className="relative"><svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 1.944A11.947 11.947 0 012.183 5c.1 2.307.444 4.593.991 6.804 1.34 5.43 5.407 8.356 6.826 9.196a1 1 0 001 0c1.419-.84 5.486-3.766 6.826-9.196.547-2.21.89-4.497.99-6.804A11.944 11.944 0 0110 1.944z" clipRule="evenodd" /></svg>{!pc.isProtected && isOnline && <div className="absolute inset-0 flex items-center justify-center"><div className="w-[120%] h-[3px] bg-red-400/70 rotate-[-45deg] rounded-full border-2 border-white"></div></div>}</div>}
                            </button>
                            {errors[`${pc.id}-isProtected`] && <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-3 py-2 bg-red-500 text-white text-xs font-semibold rounded-lg shadow-lg z-50">{errors[`${pc.id}-isProtected`].message}</div>}
                          </div>
                          <div className="relative ml-1">
                            <button onClick={(e) => { 
                              e.stopPropagation(); 
                              const button = e.currentTarget;
                              const rect = button.getBoundingClientRect();
                              const menuHeight = 200; // Примерная высота меню
                              const spaceBelow = window.innerHeight - rect.bottom;
                              const spaceAbove = rect.top;
                              const shouldOpenUp = spaceBelow < menuHeight && spaceAbove > spaceBelow;
                              
                              setMenuPosition(prev => ({
                                ...prev,
                                [pc.id]: {
                                  align: 'right',
                                  vertical: shouldOpenUp ? 'bottom' : 'top'
                                }
                              }));
                              setOpenMenuId(openMenuId === pc.id ? null : pc.id);
                            }} className={`w-8 h-8 flex items-center justify-center rounded-lg ${openMenuId === pc.id ? 'bg-gray-800 text-white' : 'text-gray-400 hover:bg-gray-200'}`}>
                              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"/><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/></svg>
                            </button>
                            {openMenuId === pc.id && (
                              <div 
                                ref={(el) => { 
                                  if (el) {
                                    menuRefs.current[pc.id] = el;
                                    // Пересчитываем позицию после рендера
                                    const button = el.parentElement?.querySelector('button');
                                    if (button) {
                                      const buttonRect = button.getBoundingClientRect();
                                      const menuRect = el.getBoundingClientRect();
                                      const spaceBelow = window.innerHeight - buttonRect.bottom;
                                      const spaceAbove = buttonRect.top;
                                      const shouldOpenUp = spaceBelow < menuRect.height && spaceAbove > spaceBelow;
                                      
                                      if (shouldOpenUp !== (menuPosition[pc.id]?.vertical === 'bottom')) {
                                        setMenuPosition(prev => ({
                                          ...prev,
                                          [pc.id]: {
                                            align: 'right',
                                            vertical: shouldOpenUp ? 'bottom' : 'top'
                                          }
                                        }));
                                      }
                                    }
                                  }
                                }} 
                                className={`absolute left-full ml-3 w-[200px] bg-white rounded-xl shadow-2xl border border-gray-100 z-[100] py-2 ${
                                  menuPosition[pc.id]?.vertical === 'bottom' ? 'bottom-0' : 'top-0'
                                }`}
                              >
                                <div className="px-4 py-2 text-[10px] font-bold text-gray-400 uppercase tracking-widest border-b border-gray-50 mb-1">Управление</div>
                                <button 
                                  onClick={() => handleTurnOn(pc.id)} 
                                  disabled={isOnline && !isRebooting} 
                                  className="w-full px-4 py-2.5 flex items-center gap-3 text-gray-700 hover:bg-gray-50 text-[13px] font-medium transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                                >
                                  <svg className="w-4 h-4 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"/></svg> Включение
                                </button>
                                <button 
                                  onClick={() => handleTurnOff(pc.id)} 
                                  disabled={!isOnline || isRebooting} 
                                  className="w-full px-4 py-2.5 flex items-center gap-3 text-gray-700 hover:bg-gray-50 text-[13px] font-medium transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                                >
                                  <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z"/></svg> Выключение
                                </button>
                                <button 
                                  onClick={() => handleReboot(pc.id)} 
                                  disabled={!isOnline || isRebooting} 
                                  className="w-full px-4 py-2.5 flex items-center gap-3 text-gray-700 hover:bg-gray-50 text-[13px] font-medium transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                                >
                                  <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/></svg> Перезагрузка
                                </button>
                                <div className="h-px bg-gray-50 my-1"></div>
                                <div className="px-4 py-2 text-[10px] font-bold text-gray-400 uppercase tracking-widest border-b border-gray-50 mb-1">Действия</div>
                                <button 
                                  onClick={() => { setEditingPc(pc); setEditPcName(pc.name); setEditPcZone(pc.zone); setShowEditPcModal(true); setOpenMenuId(null); }} 
                                  disabled={isRebooting} 
                                  className="w-full px-4 py-2.5 flex items-center gap-3 text-gray-700 hover:bg-gray-50 text-[13px] font-medium transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                                >
                                  <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"/></svg> Редактировать
                                </button>
                                <button 
                                  onClick={() => {
                                    if (archivedPcIds.has(pc.id)) {
                                      handleUnarchive([pc.id]);
                                    } else {
                                      handleArchive([pc.id]);
                                    }
                                    setOpenMenuId(null);
                                  }}
                                  disabled={isRebooting} 
                                  className="w-full px-4 py-2.5 flex items-center gap-3 text-red-500 hover:bg-red-50 text-[13px] font-medium transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                                >
                                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg> {archivedPcIds.has(pc.id) ? 'Вернуть из архива' : 'Архив'}
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>

          {/* Right Timeline Grid */}
          <div className="flex-1 relative flex flex-col">
            <div className="absolute top-0 bottom-0 w-[1px] bg-red-500/60 z-[35] pointer-events-none" style={{ left: `${nowPosition}px` }}><div className="w-2.5 h-2.5 bg-red-500/70 rounded-full -ml-[4px] -mt-1 shadow-md border border-white/50"></div></div>
            {zones.map(zone => (
              <div key={zone.name}>
                <div className="h-10 border-b border-gray-200 bg-[#F1F3F5]/30 flex" />
                {(filteredPcsByZone.get(zone.name) || []).map(pc => {
                  const pcBookingsForTimeline = getBookingsForPC(pc.id);
                  const data = pcDataMap.get(pc.id)!;
                  const { isOnline, isRebooting } = data;
                  
                  // Проверяем активные сессии: либо startSession=true, либо статус 'current'
                  const pcOccupied = isOnline && !!pcBookingsForTimeline.find(b => {
                    if (b.isTransferred) return false;
                    // Сессии с startSession=true всегда считаются активными
                    if (b.startSession === true) return true;
                    // Обычные сессии проверяем по статусу
                    return getBookingStatus(b, currentTime, horizonMinutes) === 'current';
                  });

                  return (
                    <div key={pc.id} className="h-[56px] border-b border-gray-200 flex relative group/row">
                      {hoursArray.map((item, idx) => {
                        const periods = getPcModePeriodsForPc(pc.id);
                        const isPast = item.timestamp + 1800000 < currentTime.getTime();
                        const cellTime = new Date(item.timestamp);
                        const isInMaintenance = periods.some(p => p.type === 'maintenance' && new Date(p.from).getTime() < (cellTime.getTime() + 30 * 60 * 1000) && new Date(p.to).getTime() > cellTime.getTime());
                        const isDisabled = isPast || !isOnline || isInMaintenance;
                        return (
                          <React.Fragment key={idx}>
                            <div onMouseDown={() => !isDisabled && handleMouseDown(pc.id, item, false)} onMouseEnter={() => !isDisabled && handleMouseEnter(pc.id, item, false)} className={`w-[60px] border-r border-gray-100 h-full shrink-0 ${isDisabled ? 'bg-gray-50/20 cursor-not-allowed' : 'cursor-pointer hover:bg-blue-50/40'} ${isCellSelected(pc.id, item.hour, false, item.timestamp) ? 'bg-blue-100/50' : ''}`} />
                            <div onMouseDown={() => !isDisabled && handleMouseDown(pc.id, item, true)} onMouseEnter={() => !isDisabled && handleMouseEnter(pc.id, item, true)} className={`w-[60px] border-r border-gray-200 h-full shrink-0 ${isDisabled ? 'bg-gray-50/20 cursor-not-allowed' : 'cursor-pointer hover:bg-blue-50/40'} ${isCellSelected(pc.id, item.hour, true, item.timestamp) ? 'bg-blue-100/50' : ''}`} />
                          </React.Fragment>
                        );
                      })}
                      
                      <div className="absolute inset-0 flex items-center px-6 pointer-events-none opacity-0 group-hover/row:opacity-100 transition-opacity">
                        {isRebooting ? <span className="text-[11px] font-black text-gray-400 uppercase">ПК ПЕРЕЗАГРУЗКА</span> : !isOnline ? <span className="text-[11px] font-black text-red-200 uppercase">ПК ОТКЛЮЧЕН</span> : !pcOccupied ? <span className="text-[11px] font-black uppercase text-gray-300">ПК Свободен</span> : null}
                      </div>

                      {getPcModePeriodsForPc(pc.id).map(period => {
                        const periodFrom = new Date(period.from);
                        const periodTo = new Date(period.to);
                        const fromStr = `${periodFrom.getHours().toString().padStart(2, '0')}:${periodFrom.getMinutes().toString().padStart(2, '0')}`;
                        const toStr = `${periodTo.getHours().toString().padStart(2, '0')}:${periodTo.getMinutes().toString().padStart(2, '0')}`;
                        const startPos = getTimePosition(fromStr, baseDate, currentTime, undefined, periodFrom);
                        const endPos = getTimePosition(toStr, baseDate, currentTime, undefined, periodTo);
                        const periodWidth = Math.max(0, endPos - startPos);
                        if (periodWidth <= 0) return null;

                        const isMaintenance = period.type === 'maintenance';
                        const isActive = currentTime.getTime() >= periodFrom.getTime() && currentTime.getTime() < periodTo.getTime();
                        const isCompleted = currentTime.getTime() >= periodTo.getTime();
                        
                        if (isActive) {
                          const nowPosVal = getTimePosition(`${currentTime.getHours().toString().padStart(2, '0')}:${currentTime.getMinutes().toString().padStart(2, '0')}`, baseDate, currentTime, undefined, currentTime);
                          const pastWidth = Math.max(0, nowPosVal - startPos);
                          
                          if (isMaintenance) {
                            const standardEnd = new Date(currentTime.getTime() + protectionDisableMaintenanceMinutes * 60 * 1000);
                            const actualEnd = periodTo.getTime() > standardEnd.getTime() ? periodTo : standardEnd;
                            const retPos = getTimePosition(`${actualEnd.getHours().toString().padStart(2, '0')}:${actualEnd.getMinutes().toString().padStart(2, '0')}`, baseDate, currentTime, undefined, actualEnd);
                            const retWidth = Math.max(0, retPos - nowPosVal);

                            return (
                              <React.Fragment key={period.id}>
                                {pastWidth > 0 && <div onClick={(e) => { e.stopPropagation(); const rect = e.currentTarget.getBoundingClientRect(); setPeriodModalPosition({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }); setSelectedPeriod(period); setShowPeriodModal(true); }} className="absolute top-0 bottom-0 z-[23] bg-gray-400/30 border-2 border-gray-400/50 border-dashed rounded-sm cursor-pointer" style={{ left: `${startPos}px`, width: `${pastWidth}px` }} />}
                                {retWidth > 0 && <div onClick={(e) => { e.stopPropagation(); const rect = e.currentTarget.getBoundingClientRect(); setPeriodModalPosition({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }); setSelectedPeriod(period); setShowPeriodModal(true); }} className="absolute top-0 bottom-0 z-[23] bg-amber-500/25 border-2 border-amber-500/50 border-dashed rounded-sm cursor-pointer" style={{ left: `${nowPosVal}px`, width: `${retWidth}px` }} />}
                              </React.Fragment>
                            );
                          } else {
                            // Для резерва: прошедшее время серым, будущее синим
                            const futureWidth = Math.max(0, endPos - nowPosVal);
                            
                            return (
                              <React.Fragment key={period.id}>
                                {pastWidth > 0 && <div onClick={(e) => { e.stopPropagation(); const rect = e.currentTarget.getBoundingClientRect(); setPeriodModalPosition({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }); setSelectedPeriod(period); setShowPeriodModal(true); }} className="absolute top-0 bottom-0 z-[23] bg-gray-400/30 border-2 border-gray-400/50 border-dashed rounded-sm cursor-pointer" style={{ left: `${startPos}px`, width: `${pastWidth}px` }} />}
                                {futureWidth > 0 && <div onClick={(e) => { e.stopPropagation(); const rect = e.currentTarget.getBoundingClientRect(); setPeriodModalPosition({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }); setSelectedPeriod(period); setShowPeriodModal(true); }} className="absolute top-0 bottom-0 z-[23] bg-blue-500/25 border-2 border-blue-500/50 border-dashed rounded-sm cursor-pointer" style={{ left: `${nowPosVal}px`, width: `${futureWidth}px` }} />}
                              </React.Fragment>
                            );
                          }
                        }
                        
                        // Завершенные периоды (обслуживание и резерв) - серым
                        if (isCompleted) {
                          return (
                            <div key={period.id} onClick={(e) => { e.stopPropagation(); const rect = e.currentTarget.getBoundingClientRect(); setPeriodModalPosition({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }); setSelectedPeriod(period); setShowPeriodModal(true); }} className="absolute top-0 bottom-0 z-[23] bg-gray-400/30 border-2 border-gray-400/50 border-dashed rounded-sm cursor-pointer" style={{ left: `${startPos}px`, width: `${periodWidth}px` }} />
                          );
                        }
                        
                        return (
                          <div key={period.id} onClick={(e) => { e.stopPropagation(); const rect = e.currentTarget.getBoundingClientRect(); setPeriodModalPosition({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }); setSelectedPeriod(period); setShowPeriodModal(true); }} className={`absolute top-0 bottom-0 z-[23] border-2 border-dashed rounded-sm ${isMaintenance ? 'bg-amber-500/25 border-amber-500/50' : 'bg-blue-500/25 border-blue-500/50'}`} style={{ left: `${startPos}px`, width: `${periodWidth}px` }} />
                        );
                      })}

                      {pcBookingsForTimeline.filter(b => {
                        // Пересаженные сессии показываем на старом ПК (они завершены в момент пересадки, но должны быть видны)
                        if (b.isTransferred) {
                          const status = getBookingStatus(b, currentTime, horizonMinutes);
                          if (status === 'future') return false;
                          return true;
                        }
                        
                        // ПРАВИЛО СИСТЕМЫ: Завершенные сессии НЕ должны отображаться
                        if (b.isCompleted) {
                          return false;
                        }
                        
                        // ВАЖНО: Сессии с startSession=true всегда показываем
                        if (b.startSession === true) {
                          console.log(`Timeline: Showing booking with startSession=true for PC ${pc.name}:`, {
                            id: b.id,
                            startTime: b.startTime,
                            date: b.date,
                            endTime: b.endTime
                          });
                          return true;
                        }
                        
                        return true;
                      }).map(booking => {
                        const { segments, cardStart, cardWidth } = getCardSegments(booking, currentTime, baseDate, horizonMinutes, bookings);
                        
                        // Отладка для сессий с startSession
                        if (booking.startSession === true) {
                          console.log(`Timeline: Rendering booking with startSession=true:`, {
                            id: booking.id,
                            pcName: pc.name,
                            cardStart,
                            cardWidth,
                            date: booking.date,
                            startTime: booking.startTime,
                            endTime: booking.endTime
                          });
                        }
                        
                        if (cardWidth <= 0) {
                          if (booking.startSession === true) {
                            console.warn(`Timeline: WARNING - cardWidth is 0 for active session!`, booking);
                          }
                          return null;
                        }
                        
                        const status = getBookingStatus(booking, currentTime, horizonMinutes);
                        
                        if (booking.startSession === true && status !== 'current') {
                          console.warn(`Timeline: WARNING - active session has status ${status} instead of 'current'!`, {
                            booking,
                            status,
                            currentTime: currentTime.toISOString()
                          });
                        }
                        
                        const cardColor = status === 'completed' ? '#94a3b8' : status === 'current' ? '#10b981' : '#f59e0b';
                        
                        let timerText = "";
                        if (status === 'completed') timerText = `${booking.startTime} — ${booking.endTime || ''}`;
                        else if (status === 'future') timerText = booking.startTime;
                        else if (status === 'current') {
                          if (booking.endTime) {
                            const [eh, em] = booking.endTime.split(':').map(Number);
                            const endDate = new Date(currentTime); endDate.setHours(eh, em, 0, 0);
                            const [sh, sm] = booking.startTime.split(':').map(Number);
                            const startDate = new Date(currentTime); startDate.setHours(sh, sm, 0, 0);
                            if (startDate.getTime() > currentTime.getTime()) startDate.setDate(startDate.getDate() - 1);
                            if (endDate.getTime() <= startDate.getTime()) endDate.setDate(endDate.getDate() + 1);
                            timerText = formatTimerFull(Math.max(0, Math.floor((endDate.getTime() - currentTime.getTime()) / 1000)));
                          }
                        }

                        return (
                          <div 
                            key={booking.id} 
                            onClick={(e) => { e.stopPropagation(); setViewingBooking({ booking, pc }); }} 
                            onMouseEnter={(e) => {
                              setHoveredBooking({ booking, pc, x: e.clientX, y: e.clientY });
                              if (status === 'current') {
                                setHoveredActiveBookingId(booking.id);
                              }
                            }} 
                            onMouseLeave={() => {
                              setHoveredBooking(null);
                              setHoveredActiveBookingId(null);
                            }} 
                            className="absolute top-0 bottom-0 z-[30] pointer-events-auto cursor-pointer rounded-md overflow-hidden group" 
                            style={{ left: `${cardStart}px`, width: `${cardWidth}px`, backgroundColor: cardColor, opacity: status === 'current' ? 1.0 : 0.65 }}
                          >
                            {segments.map((segment, idx) => {
                              const nextSegment = segments[idx + 1];
                              const showConnector = segment.type === 'base' && nextSegment?.type === 'extension';
                              
                              const getSegmentStyle = (): React.CSSProperties => {
                                const baseStyle: React.CSSProperties = {
                                  position: 'absolute',
                                  top: 0,
                                  bottom: 0,
                                  left: `${segment.left}px`,
                                  width: `${segment.width}px`,
                                  borderRadius: 0
                                };
                                
                                switch (segment.type) {
                                  case 'base':
                                  case 'played':
                                    return {
                                      ...baseStyle,
                                      backgroundColor: cardColor,
                                      opacity: status === 'current' ? 1.0 : status === 'future' ? 0.65 : 0.6
                                    };
                                  case 'extension':
                                    return {
                                      ...baseStyle,
                                      backgroundColor: cardColor,
                                      opacity: status === 'current' ? 0.75 : status === 'future' ? 0.55 : 0.45,
                                      backgroundImage: 'repeating-linear-gradient(45deg, transparent, transparent 4px, rgba(255,255,255,0.3) 4px, rgba(255,255,255,0.3) 8px)'
                                    };
                                  case 'hold':
                                    return {
                                      ...baseStyle,
                                      backgroundColor: cardColor,
                                      opacity: status === 'current' ? 0.7 : 0.5,
                                      backgroundImage: 'repeating-linear-gradient(90deg, transparent, transparent 3px, rgba(0,0,0,0.2) 3px, rgba(0,0,0,0.2) 6px)'
                                    };
                                  default:
                                    return baseStyle;
                                }
                              };
                              
                              return (
                                <React.Fragment key={idx}>
                                  <div style={getSegmentStyle()} />
                                  {/* Иконка продления между base и extension */}
                                  {showConnector && cardWidth >= 50 && (
                                    <div
                                      style={{
                                        position: 'absolute',
                                        left: `${segment.left + segment.width - 24}px`,
                                        bottom: '4px',
                                        width: '20px',
                                        height: '20px',
                                        zIndex: 31,
                                        pointerEvents: 'none',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center'
                                      }}
                                    >
                                      <div className="bg-white/95 rounded-full p-1 shadow-lg">
                                        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                                          <path d="M6 4L10 8L6 12" stroke={cardColor} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
                                        </svg>
                                      </div>
                                    </div>
                                  )}
                                </React.Fragment>
                              );
                            })}
                            {timerText && (
                              <div className="absolute top-1 pointer-events-none z-[31]" style={{ left: '4px', maxWidth: `calc(${cardWidth}px - 8px)`, overflow: 'hidden' }}>
                                <div className={`inline-block px-2.5 py-1 rounded-md backdrop-blur-sm shadow-lg max-w-full overflow-hidden text-ellipsis whitespace-nowrap ${status === 'current' ? 'bg-black/80 text-white' : status === 'future' ? 'bg-black/60 text-white/90' : 'bg-black/50 text-white/70'}`} style={{ minHeight: '24px', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                                  <div className="text-[13px] font-black tracking-tight" style={{ lineHeight: '1.2' }}>
                                    {timerText}
                                  </div>
                                  {/* Индикация оплаты для запланированных сессий */}
                                  {status === 'future' && (
                                    <div className="flex items-center shrink-0" title={booking.isPaid ? 'Оплачено' : 'Не оплачено'}>
                                      {booking.isPaid ? (
                                        <svg className="w-3.5 h-3.5 text-green-400" fill="currentColor" viewBox="0 0 20 20">
                                          <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                                        </svg>
                                      ) : (
                                        <svg className="w-3.5 h-3.5 text-red-400" fill="currentColor" viewBox="0 0 20 20">
                                          <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                                        </svg>
                                      )}
                                    </div>
                                  )}
                                </div>
                              </div>
                            )}
                            
                            {/* Значок пересадки: в начале на новом ПК, в конце на старом ПК */}
                            {booking.transferFromPcId && cardWidth >= 50 && (
                              <div
                                style={{
                                  position: 'absolute',
                                  left: '4px',
                                  bottom: '4px',
                                  width: '20px',
                                  height: '20px',
                                  zIndex: 31,
                                  pointerEvents: 'none',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center'
                                }}
                                title={`Пересадка с ${pcs.find(p => p.id === booking.transferFromPcId)?.name || 'другого ПК'}`}
                              >
                                <div className="bg-white/95 rounded-full p-1 shadow-lg">
                                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                                    <path d="M3.5 6C3.5 4 5 2.5 8 2.5C11 2.5 12.5 4 12.5 6M12.5 10C12.5 12 11 13.5 8 13.5C5 13.5 3.5 12 3.5 10" stroke={cardColor} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
                                    <path d="M2 6L3.5 4.5L5 6M11 10L12.5 11.5L14 10" stroke={cardColor} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
                                  </svg>
                                </div>
                              </div>
                            )}
                            {booking.isTransferred && booking.transferToPcId && cardWidth >= 50 && (
                              <div
                                style={{
                                  position: 'absolute',
                                  right: '4px',
                                  bottom: '4px',
                                  width: '20px',
                                  height: '20px',
                                  zIndex: 31,
                                  pointerEvents: 'none',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center'
                                }}
                                title={`Пересадка на ${pcs.find(p => p.id === booking.transferToPcId)?.name || 'другой ПК'}`}
                              >
                                <div className="bg-white/95 rounded-full p-1 shadow-lg">
                                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                                    <path d="M3.5 6C3.5 4 5 2.5 8 2.5C11 2.5 12.5 4 12.5 6M12.5 10C12.5 12 11 13.5 8 13.5C5 13.5 3.5 12 3.5 10" stroke={cardColor} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
                                    <path d="M2 6L3.5 4.5L5 6M11 10L12.5 11.5L14 10" stroke={cardColor} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
                                  </svg>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Боковая панель массовых действий */}
      {isBulkActionsModalOpen && (
        <BulkActionsModal
          isOpen={isBulkActionsModalOpen}
          onClose={() => {
            setIsBulkActionsModalOpen(false);
            setIsBulkModeActive(false);
            setSelectedPcIds(new Set());
            if (setCloseBulkActionsModal) setCloseBulkActionsModal(null);
          }}
          pcs={pcs.filter(pc => filterPc(pc))}
          selectedPcIds={selectedPcIds}
          onSelectAll={() => {
            const filteredPcs = pcs.filter(pc => filterPc(pc));
            setSelectedPcIds(new Set(filteredPcs.map(pc => pc.id)));
          }}
          onDeselectAll={() => setSelectedPcIds(new Set())}
          onTogglePc={(pcId) => {
            setSelectedPcIds(prev => {
              const newSet = new Set(prev);
              if (newSet.has(pcId)) {
                newSet.delete(pcId);
              } else {
                // Проверяем, можно ли добавить этот ПК
                const pc = pcs.find(p => p.id === pcId);
                if (!pc) return newSet;
                
                const pcNumber = pcs.findIndex(p => p.id === pcId) + 1;
                const { isOnline } = getPcOnlineStatus(pcId, pcNumber);
                
                // Проверяем, есть ли уже ПК с другим статусом
                const hasOnline = Array.from(newSet).some(id => {
                  const p = pcs.find(p => p.id === id);
                  if (!p) return false;
                  const num = pcs.findIndex(p => p.id === id) + 1;
                  const { isOnline: online } = getPcOnlineStatus(id, num);
                  return online;
                });
                const hasOffline = Array.from(newSet).some(id => {
                  const p = pcs.find(p => p.id === id);
                  if (!p) return false;
                  const num = pcs.findIndex(p => p.id === id) + 1;
                  const { isOnline: online } = getPcOnlineStatus(id, num);
                  return !online;
                });
                
                // Если пытаемся добавить включенный ПК, но уже есть выключенные - запрещаем
                if (isOnline && hasOffline) return newSet;
                // Если пытаемся добавить выключенный ПК, но уже есть включенные - запрещаем
                if (!isOnline && hasOnline) return newSet;
                
                newSet.add(pcId);
              }
              return newSet;
            });
          }}
          onBulkAction={(action, pcIds, params) => {
            switch (action) {
              case 'mode':
                if (onAddPcModePeriod && params) {
                  pcIds.forEach(pcId => {
                    onAddPcModePeriod({
                      pcId,
                      type: params.type,
                      from: params.from,
                      to: params.to,
                      autoRestoreProtection: params.type === 'maintenance'
                    });
                  });
                }
                break;
              case 'reboot':
                pcIds.forEach(pcId => {
                  const pc = pcs.find(p => p.id === pcId);
                  // Для V11 не выполняем перезагрузку (тестовая ошибка)
                  if (pc && pc.name === 'V11') {
                    // Пропускаем V11
                    return;
                  }
                  handleReboot(pcId);
                });
                break;
              case 'turnOn':
                pcIds.forEach(pcId => {
                  const pc = pcs.find(p => p.id === pcId);
                  // Для V11 не выполняем включение (тестовая ошибка)
                  if (pc && pc.name === 'V11') {
                    // Пропускаем V11
                    return;
                  }
                  handleTurnOn(pcId);
                });
                break;
              case 'turnOff':
                pcIds.forEach(pcId => {
                  const pc = pcs.find(p => p.id === pcId);
                  // Для V11 не выполняем выключение (тестовая ошибка)
                  if (pc && pc.name === 'V11') {
                    // Пропускаем V11
                    return;
                  }
                  handleTurnOff(pcId);
                });
                break;
              case 'disableProtection':
                if (onToggleStatus && onAddPcModePeriod && params) {
                  const now = new Date();
                  pcIds.forEach(pcId => {
                    const pc = pcs.find(p => p.id === pcId);
                    // Для V11 не отключаем защиту (тестовая ошибка)
                    if (pc && pc.name === 'V11') {
                      // Пропускаем V11 при массовом отключении защиты
                      return;
                    }
                    // Проверяем, нет ли уже активного периода обслуживания
                    const existingPeriods = pcModePeriods.filter(p => p.pcId === pcId);
                    const hasActiveMaintenance = existingPeriods.some(period => {
                      const periodFrom = new Date(period.from);
                      const periodTo = new Date(period.to);
                      return period.type === 'maintenance' && 
                             now.getTime() >= periodFrom.getTime() && 
                             now.getTime() < periodTo.getTime();
                    });
                    
                    // Отключаем защиту
                    onToggleStatus(pcId, 'isProtected');
                    
                    // Если нет активного обслуживания, создаем новый период
                    if (!hasActiveMaintenance) {
                      onAddPcModePeriod({
                        pcId,
                        type: 'maintenance',
                        from: params.maintenanceFrom,
                        to: params.maintenanceTo,
                        autoRestoreProtection: true // Автоматически включить защиту при завершении
                      });
                    }
                  });
                }
                break;
              case 'enableProtection':
                if (onToggleStatus) {
                  pcIds.forEach(pcId => {
                    const pc = pcs.find(p => p.id === pcId);
                    // Для V11 можно включить защиту обратно
                    onToggleStatus(pcId, 'isProtected');
                    // Если есть активный период обслуживания, завершаем его
                    if (onAddPcModePeriod) {
                      const existingPeriods = pcModePeriods.filter(p => p.pcId === pcId);
                      const now = new Date();
                      const activeMaintenancePeriod = existingPeriods.find(period => {
                        const periodFrom = new Date(period.from);
                        const periodTo = new Date(period.to);
                        return period.type === 'maintenance' && 
                               now.getTime() >= periodFrom.getTime() && 
                               now.getTime() < periodTo.getTime();
                      });
                      // Завершаем активный период обслуживания (устанавливаем to = текущее время)
                      if (activeMaintenancePeriod && onUpdatePcModePeriod) {
                        onUpdatePcModePeriod(activeMaintenancePeriod.id, { to: now.toISOString() });
                      }
                    }
                  });
                }
                break;
              case 'archive':
                handleArchive(pcIds);
                break;
            }
            setSelectedPcIds(new Set());
            setIsBulkActionsModalOpen(false);
            setIsBulkModeActive(false);
          }}
          getPcOnlineStatus={getPcOnlineStatus}
          protectionDisableMaintenanceMinutes={protectionDisableMaintenanceMinutes}
        />
      )}
    </div>
  );
});

Timeline.displayName = 'Timeline';

export default Timeline;
