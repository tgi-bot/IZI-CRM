
import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { PC, Booking, ZoneType, PcModePeriod, PcModeType } from '../types';
import BookingModal from './BookingModal';
import ExtendSessionModal from './modals/ExtendSessionModal';
import AddBalanceModal from './modals/AddBalanceModal';
import ConfirmationModal from './ConfirmationModal';
import SettingsTab from './SettingsTab';
import LegendModal from './LegendModal';
import BookingTooltip from './BookingTooltip';
import Timeline, { TimelineRef } from './Timeline';
import FreeStatusModal from './modals/FreeStatusModal';
import ProtectionDisableModal from './modals/ProtectionDisableModal';
import MinPerMinuteModal from './modals/MinPerMinuteModal';
import PcModeModal from './modals/PcModeModal';
import EditPcModal from './modals/EditPcModal';
import PeriodModal from './modals/PeriodModal';
import EditPeriodModal from './modals/EditPeriodModal';
import ExtendPeriodModal from './modals/ExtendPeriodModal';
import SessionSidebar from './SessionSidebar';
import { formatTimerFull, getTimeOffset } from '../utils/formatters';
import { 
  getBookingStatus, 
  getTimePosition, 
  getCardSegments, 
  getDurationMinutes, 
  getTotalDurationMinutes,
  getProtectedUntil,
  checkTimeOverlap,
  getSecondsUntilNextBooking,
  getSecondsUntilNextPcModePeriod,
  isSlotAvailable,
  getPcStatusForFilter,
  getDeviceUnavailabilityReason,
  getPositionForBooking
} from '../utils/timelineUtils';

interface ControlCenterProps {
  pcs: PC[];
  bookings: Booking[];
  onToggleStatus: (id: string, field: 'isLocked' | 'isProtected') => void;
  onAddBooking: (booking: Booking) => void;
  onRemoveBooking?: (bookingId: string, refund?: boolean, notify?: boolean) => void;
  onTransferBooking?: (bookingId: string, newPcId: string) => void;
  onChangePcBooking?: (bookingId: string, newPcId: string) => void;
  onUpdateBooking?: (bookingId: string, updates: Partial<Booking>) => void;
  onPayBooking?: (bookingId: string, paymentData: {
    amount: number;
    source: 'cash' | 'card';
  }) => void;
  onExtendSession?: (bookingId: string, tariffName: string, paymentData: {
    amount: number;
    source: 'cash' | 'card';
  }) => void;
  onCompleteSession?: (bookingId: string) => void;
  onAddBalance?: (bookingId: string, paymentData: {
    amount: number;
    source: 'cash' | 'card';
  }) => void;
  onSellBar?: (bookingId: string) => void;
  onUpdatePc?: (pcId: string, updates: Partial<PC>) => void;
  pcModePeriods: PcModePeriod[];
  onAddPcModePeriod: (period: Omit<PcModePeriod, 'id' | 'createdAt'>) => void;
  onUpdatePcModePeriod: (id: string, updates: Partial<PcModePeriod>) => void;
  onRemovePcModePeriod: (id: string) => void;
  isBookingModalOpen?: boolean;
  onBookingModalOpenChange?: (open: boolean) => void;
  onViewingBookingChange?: (booking: { booking: Booking; pc: PC } | null) => void;
  viewingBooking?: { booking: Booking; pc: PC } | null;
  currentTime: Date;
  isTestTimeMode: boolean;
  setIsTestTimeMode: (value: boolean) => void;
  testTime: { date: string; time: string };
  setTestTime: (value: { date: string; time: string }) => void;
}

const ControlCenter: React.FC<ControlCenterProps> = ({ 
  pcs, bookings, onToggleStatus, onAddBooking, onRemoveBooking, onTransferBooking, 
  onChangePcBooking, onUpdateBooking, onPayBooking, onExtendSession, onCompleteSession, 
  onAddBalance, onSellBar, onUpdatePc, pcModePeriods, onAddPcModePeriod, 
  onUpdatePcModePeriod, onRemovePcModePeriod, isBookingModalOpen: externalIsModalOpen, 
  onBookingModalOpenChange, onViewingBookingChange, viewingBooking,
  currentTime, isTestTimeMode, setIsTestTimeMode, testTime, setTestTime
}) => {
  const [activeTab, setActiveTab] = useState('Центр управления');
  const [internalIsModalOpen, setInternalIsModalOpen] = useState(false);
  // Функция для закрытия BulkActionsModal (передается в Timeline)
  const [closeBulkActionsModal, setCloseBulkActionsModal] = useState<(() => void) | null>(null);
  
  // Используем внешнее состояние, если оно передано, иначе локальное
  const isModalOpen = externalIsModalOpen !== undefined ? externalIsModalOpen : internalIsModalOpen;
  const setIsModalOpen = onBookingModalOpenChange || setInternalIsModalOpen;
  const [selectedCell, setSelectedCell] = useState<{ pcId: string; startTime: string; endTime?: string; date: string; durationMinutes?: number } | null>(null);
  const [currentDate, setCurrentDate] = useState(() => {
    const year = currentTime.getFullYear();
    const month = (currentTime.getMonth() + 1).toString().padStart(2, '0');
    const day = currentTime.getDate().toString().padStart(2, '0');
    return `${year}-${month}-${day}`;
  });
  
  const baseDate = useMemo(() => {
    const [year, month, day] = currentDate.split('-').map(Number);
    return new Date(year, month - 1, day, 0, 0, 0);
  }, [currentDate]);
  
  // Модалка режимов ПК
  const [showPcModeModal, setShowPcModeModal] = useState(false);
  const [selectedPcForMode, setSelectedPcForMode] = useState<string | null>(null);
  const [newModeType, setNewModeType] = useState<PcModeType>('maintenance');
  const [newModeFromDate, setNewModeFromDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [newModeFromTime, setNewModeFromTime] = useState(() => {
    const now = new Date();
    return `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
  });
  const [newModeToDate, setNewModeToDate] = useState(() => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return tomorrow.toISOString().split('T')[0];
  });
  const [newModeToTime, setNewModeToTime] = useState('23:59');
  const [editingPeriodId, setEditingPeriodId] = useState<string | null>(null);

  const openPcModeModal = (pcId: string) => {
    // Закрываем другие сайдбары при открытии режима ПК
    setIsModalOpen(false);
    setSelectedPcForMode(pcId);
    setShowPcModeModal(true);
  };
  
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const menuRefs = useRef<{ [key: string]: HTMLDivElement | null }>({});
  const [menuPosition, setMenuPosition] = useState<{ [key: string]: { align: 'left' | 'right', vertical: 'top' | 'bottom' } }>({});
  const [remoteAccessPcId, setRemoteAccessPcId] = useState<string | null>(null);
  
  // Состояния для управления питанием ПК
  // pcPowerStatus: 'online' | 'offline' | 'rebooting'
  const [pcPowerStatus, setPcPowerStatus] = useState<Record<string, 'online' | 'offline' | 'rebooting'>>({});
  // Время начала перезагрузки для каждого ПК
  const [rebootStartTime, setRebootStartTime] = useState<Record<string, number>>({});
  
  // Состояние для архивированных ПК
  const [archivedPcIds, setArchivedPcIds] = useState<Set<string>>(() => {
    try {
      const saved = localStorage.getItem('archivedPcIds');
      if (saved) {
        return new Set(JSON.parse(saved));
      }
    } catch (e) { }
    return new Set<string>();
  });
  
  // Сохраняем архивированные ПК в localStorage
  useEffect(() => {
    try {
      localStorage.setItem('archivedPcIds', JSON.stringify(Array.from(archivedPcIds)));
    } catch (e) { }
  }, [archivedPcIds]);
  
  const [hoveredBooking, setHoveredBooking] = useState<{ booking: Booking; pc: PC; x: number; y: number } | null>(null);
  const [bookingError, setBookingError] = useState<string | null>(null);
  
  const [extendingBooking, setExtendingBooking] = useState<{booking: Booking, pc: PC} | null>(null);
  const [addingBalanceBooking, setAddingBalanceBooking] = useState<{booking: Booking, pc: PC} | null>(null);
  const [confirmAction, setConfirmAction] = useState<{ pcId: string; field: 'isLocked' | 'isProtected'; value: boolean; buttonPosition?: { x: number; y: number } } | null>(null);

  // Слушаем событие открытия нового бронирования из сайдбара сессии
  useEffect(() => {
    const handleOpenNewBooking = (e: any) => {
      const { pcId } = e.detail;
      const pc = pcs.find(p => p.id === pcId);
      if (pc) {
        setSelectedCell({
          pcId: pc.id,
          date: currentDate,
          startTime: currentTime.getHours().toString().padStart(2, '0') + ':' + currentTime.getMinutes().toString().padStart(2, '0')
        });
        setIsModalOpen(true);
      }
    };

    window.addEventListener('open-new-booking', handleOpenNewBooking);
    return () => window.removeEventListener('open-new-booking', handleOpenNewBooking);
  }, [pcs, currentDate, currentTime, setIsModalOpen]);

  // Функция для определения онлайн статуса ПК с учетом управления питанием
  const getPcOnlineStatus = useCallback((pcId: string, pcNumber: number): { isOnline: boolean; isRebooting: boolean } => {
    const powerStatus = pcPowerStatus[pcId];
    const baseOnline = pcNumber % 5 !== 0; // Базовый статус (для демо)
    
    // Если есть статус управления питанием, используем его
    if (powerStatus === 'offline') {
      return { isOnline: false, isRebooting: false };
    }
    if (powerStatus === 'rebooting') {
      return { isOnline: true, isRebooting: true }; // Во время перезагрузки показываем как онлайн, но серым
    }
    if (powerStatus === 'online') {
      return { isOnline: true, isRebooting: false };
    }
    
    // Если статуса нет, используем базовый
    return { isOnline: baseOnline, isRebooting: false };
  }, [pcPowerStatus]);
  
  // Функции управления питанием
  const handleTurnOn = useCallback((pcId: string) => {
    const pc = pcs.find(p => p.id === pcId);
    // Для V11 не выполняем включение (тестовая ошибка)
    if (pc && pc.name === 'V11') {
      setErrors(prev => ({
        ...prev,
        [`${pcId}-power`]: {
          field: 'isLocked' as const,
          message: 'Не удалось выполнить операцию. Устройство не отвечает.'
        }
      }));
      setTimeout(() => {
        setErrors(prev => {
          const newErrors = { ...prev };
          delete newErrors[`${pcId}-power`];
          return newErrors;
        });
      }, 5000);
      return;
    }
    setPcPowerStatus(prev => ({ ...prev, [pcId]: 'online' }));
    setRebootStartTime(prev => {
      const newState = { ...prev };
      delete newState[pcId];
      return newState;
    });
    setOpenMenuId(null);
  }, [pcs]);
  
  const handleTurnOff = useCallback((pcId: string) => {
    const pc = pcs.find(p => p.id === pcId);
    // Для V11 не выполняем выключение (тестовая ошибка)
    if (pc && pc.name === 'V11') {
      setErrors(prev => ({
        ...prev,
        [`${pcId}-power`]: {
          field: 'isLocked' as const,
          message: 'Не удалось выполнить операцию. Устройство не отвечает.'
        }
      }));
      setTimeout(() => {
        setErrors(prev => {
          const newErrors = { ...prev };
          delete newErrors[`${pcId}-power`];
          return newErrors;
        });
      }, 5000);
      return;
    }
    setPcPowerStatus(prev => ({ ...prev, [pcId]: 'offline' }));
    setRebootStartTime(prev => {
      const newState = { ...prev };
      delete newState[pcId];
      return newState;
    });
    setOpenMenuId(null);
  }, [pcs]);
  
  const handleArchive = useCallback((pcIds: string[]) => {
    setArchivedPcIds(prev => {
      const newSet = new Set(prev);
      pcIds.forEach(id => {
        newSet.add(id);
      });
      return newSet;
    });
  }, []);
  
  const handleUnarchive = useCallback((pcIds: string[]) => {
    setArchivedPcIds(prev => {
      const newSet = new Set(prev);
      pcIds.forEach(id => {
        newSet.delete(id);
      });
      return newSet;
    });
  }, []);
  
  const handleReboot = useCallback((pcId: string) => {
    const pc = pcs.find(p => p.id === pcId);
    // Для V11 не выполняем перезагрузку (тестовая ошибка)
    if (pc && pc.name === 'V11') {
      setErrors(prev => ({
        ...prev,
        [`${pcId}-reboot`]: {
          field: 'isLocked' as const,
          message: 'Не удалось выполнить операцию. Устройство не отвечает.'
        }
      }));
      setTimeout(() => {
        setErrors(prev => {
          const newErrors = { ...prev };
          delete newErrors[`${pcId}-reboot`];
          return newErrors;
        });
      }, 5000);
      return;
    }
    
    const nowTs = Date.now();
    
    setPcPowerStatus(prev => ({ ...prev, [pcId]: 'rebooting' }));
    setRebootStartTime(prev => ({ ...prev, [pcId]: nowTs }));
    setOpenMenuId(null);
    
    const rebootDuration = 15 * 1000;
    
    setTimeout(() => {
      if (pc && pc.name === 'V12') {
        setPcPowerStatus(prev => ({ ...prev, [pcId]: 'offline' }));
      } else {
        setPcPowerStatus(prev => ({ ...prev, [pcId]: 'online' }));
      }
      
      setRebootStartTime(prev => {
        const newState = { ...prev };
        delete newState[pcId];
        return newState;
      });
    }, rebootDuration);
  }, [pcs]);
  
  // Проверяем завершение перезагрузки каждую секунду (для обновления UI)
  useEffect(() => {
    const interval = setInterval(() => {
      const nowTs = Date.now();
      const rebootDuration = 15 * 1000;
      
      Object.entries(rebootStartTime).forEach(([pcId, startTime]) => {
        const elapsed = nowTs - (startTime as number);
        if (elapsed >= rebootDuration) {
          const pc = pcs.find(p => p.id === pcId);
          if (pc && pc.name === 'V12') {
            setPcPowerStatus(prev => ({ ...prev, [pcId]: 'offline' }));
          } else {
            setPcPowerStatus(prev => ({ ...prev, [pcId]: 'online' }));
          }
          setRebootStartTime(prev => {
            const newState = { ...prev };
            delete newState[pcId];
            return newState;
          });
        }
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [rebootStartTime, pcs]);

  // Глобальный тик времени - обновляется каждую секунду
  useEffect(() => {
    const interval = setInterval(() => {
      setSeconds(s => s + 1);
      if (!isTestTimeMode) {
        setNow(new Date());
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [isTestTimeMode]);
  
  // Состояние загрузки для операций блокировки/разблокировки и защиты
  const [loadingOperations, setLoadingOperations] = useState<Record<string, { field: 'isLocked' | 'isProtected'; loading: boolean }>>({});
  
  // Состояние ошибок (единовременные, не модальные)
  const [errors, setErrors] = useState<Record<string, { field: 'isLocked' | 'isProtected'; message: string }>>({});
  
  // Настройка горизонта удержания (по умолчанию 12 часов = 720 минут)
  const [horizonMinutes, setHorizonMinutes] = useState(() => {
    try {
      const saved = localStorage.getItem('horizonMinutes');
      if (saved) {
        const value = parseInt(saved, 10);
        if (value >= 60 && value <= 1440) { // от 60 минут до 24 часов
          return value;
        }
      }
    } catch (e) {
      console.error('Error loading horizonMinutes from localStorage:', e);
    }
    return 12 * 60; // 12 часов по умолчанию
  });

  // Настройка порога для показа "Свободен на" (в минутах)
  const [freeStatusThresholdMinutes, setFreeStatusThresholdMinutes] = useState(() => {
    try {
      const saved = localStorage.getItem('freeStatusThresholdMinutes');
      if (saved) {
        const value = parseInt(saved, 10);
        if (value >= 0 && value <= 1440) { // от 0 минут до 24 часов
          return value;
        }
      }
    } catch (e) {
      console.error('Error loading freeStatusThresholdMinutes from localStorage:', e);
    }
    return 12 * 60; // 12 часов по умолчанию
  });
  
  const [showHorizonModal, setShowHorizonModal] = useState(false);
  const [horizonHours, setHorizonHours] = useState(12);
  const [horizonMins, setHorizonMins] = useState(0);
  
  // Состояния для настройки порога "Свободен на"
  const [freeStatusHours, setFreeStatusHours] = useState(12);
  const [freeStatusMins, setFreeStatusMins] = useState(0);
  const [showFreeStatusModal, setShowFreeStatusModal] = useState(false);
  
  // Настройка времени обслуживания при отключении защиты (в минутах)
  const [protectionDisableMaintenanceMinutes, setProtectionDisableMaintenanceMinutes] = useState(() => {
    try {
      const saved = localStorage.getItem('protectionDisableMaintenanceMinutes');
      if (saved) {
        const value = parseInt(saved, 10);
        if (value >= 15 && value <= 1440) { // от 15 минут до 24 часов
          return value;
        }
      }
    } catch (e) {
      console.error('Error loading protectionDisableMaintenanceMinutes from localStorage:', e);
    }
    return 120; // 2 часа по умолчанию
  });
  
  // Сохранение protectionDisableMaintenanceMinutes в localStorage при изменении
  useEffect(() => {
    try {
      localStorage.setItem('protectionDisableMaintenanceMinutes', protectionDisableMaintenanceMinutes.toString());
    } catch (e) {
      console.error('Error saving protectionDisableMaintenanceMinutes to localStorage:', e);
    }
  }, [protectionDisableMaintenanceMinutes]);
  
  // Состояния для модального окна управления периодом обслуживания/резерва
  const [selectedPeriod, setSelectedPeriod] = useState<PcModePeriod | null>(null);
  const [showPeriodModal, setShowPeriodModal] = useState(false);
  const [periodModalPosition, setPeriodModalPosition] = useState<{ x: number; y: number } | null>(null);
  const [showEditPeriodModal, setShowEditPeriodModal] = useState(false);
  const [showExtendPeriodModal, setShowExtendPeriodModal] = useState(false);
  const [showInlineExtend, setShowInlineExtend] = useState(false); // Inline форма продления в модальном окне
  
  // Синхронизируем selectedPeriod с актуальными данными из pcModePeriods
  useEffect(() => {
    if (selectedPeriod) {
      const updatedPeriod = pcModePeriods.find(p => p.id === selectedPeriod.id);
      if (updatedPeriod) {
        // Проверяем, изменились ли данные периода
        if (updatedPeriod.from !== selectedPeriod.from || updatedPeriod.to !== selectedPeriod.to) {
          setSelectedPeriod(updatedPeriod);
        }
      }
    }
  }, [pcModePeriods, selectedPeriod?.id]);
  
  // Состояния для редактирования периода
  const [editPeriodType, setEditPeriodType] = useState<PcModeType>('maintenance');
  const [editPeriodFromDate, setEditPeriodFromDate] = useState('');
  const [editPeriodFromTime, setEditPeriodFromTime] = useState('');
  const [editPeriodToDate, setEditPeriodToDate] = useState('');
  const [editPeriodToTime, setEditPeriodToTime] = useState('');
  
  // Состояния для продления периода
  const [extendHours, setExtendHours] = useState(0);
  const [extendMinutes, setExtendMinutes] = useState(0);
  
  // Состояния для настройки времени обслуживания при отключении защиты
  const [showProtectionDisableModal, setShowProtectionDisableModal] = useState(false);
  const [protectionDisableHours, setProtectionDisableHours] = useState(2);
  const [protectionDisableMins, setProtectionDisableMins] = useState(0);
  
  const [minPerMinuteMinutes, setMinPerMinuteMinutes] = useState(() => {
    try {
      const saved = localStorage.getItem('minPerMinuteMinutes');
      if (saved) {
        const value = parseInt(saved, 10);
        if (value >= 1) {
          return value;
        }
      }
    } catch (e) {
      console.error('Error loading minPerMinuteMinutes from localStorage:', e);
    }
    return 15; // 15 минут по умолчанию
  });
  
  const [showMinPerMinuteModal, setShowMinPerMinuteModal] = useState(false);
  const [minPerMinuteValue, setMinPerMinuteValue] = useState(15);
  
  // Состояние для модального окна легенды
  const [showLegendModal, setShowLegendModal] = useState(false);

  // Состояние для модалки редактирования ПК
  const [showEditPcModal, setShowEditPcModal] = useState(false);
  const [editingPc, setEditingPc] = useState<PC | null>(null);
  const [editPcName, setEditPcName] = useState('');
  const [editPcZone, setEditPcZone] = useState<ZoneType>('Normal');

  const zones: { name: ZoneType; label: string }[] = [
    { name: 'Normal', label: 'Normal' },
    { name: 'VIP', label: 'VIP' },
    { name: 'Bootcamp', label: 'Bootcamp' }
  ];

  const timelineRef = useRef<TimelineRef>(null);

  const scrollToNow = useCallback(() => {
      setCurrentDate(new Date().toISOString().split('T')[0]);
    timelineRef.current?.scrollToNow();
  }, []);

  const scrollToDate = useCallback((dateStr: string) => {
    setCurrentDate(dateStr);
    timelineRef.current?.scrollToDate(dateStr);
  }, []);

  // Автоматически прокручиваем к текущему времени при монтировании и при переключении на вкладку "Центр управления"
  useEffect(() => {
    if (activeTab === 'Центр управления') {
      // Используем небольшую задержку, чтобы убедиться, что timeline уже отрендерен
      const timer = setTimeout(() => {
        scrollToNow();
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [activeTab, scrollToNow]);

  const shiftDate = useCallback((days: number) => {
    const current = new Date(currentDate);
    current.setDate(current.getDate() + days);
    const newDateStr = current.toISOString().split('T')[0];
    setCurrentDate(newDateStr);
    scrollToDate(newDateStr);
  }, [currentDate, scrollToDate]);

  const getBookingsForPC = useCallback((pcId: string) => bookings.filter(b => b.pcId === pcId), [bookings]);

  const getActivePcMode = useCallback((pcId: string): PcModePeriod | null => {
    const nowTs = currentTime.getTime();
    return pcModePeriods.find(p => {
      if (p.pcId !== pcId) return false;
      return nowTs >= new Date(p.from).getTime() && nowTs < new Date(p.to).getTime();
    }) || null;
  }, [pcModePeriods, currentTime]);

  const getPcModePeriods = useCallback((pcId: string) => pcModePeriods.filter(p => p.pcId === pcId), [pcModePeriods]);

  const getSecondsUntilNextBookingWrapper = useCallback((pcId: string) => 
    getSecondsUntilNextBooking(pcId, bookings, currentTime, horizonMinutes), 
  [bookings, currentTime, horizonMinutes]);

  const getSecondsUntilNextPcModePeriodWrapper = useCallback((pcId: string) => 
    getSecondsUntilNextPcModePeriod(pcId, pcModePeriods, currentTime), 
  [pcModePeriods, currentTime]);

  const isSlotAvailableWrapper = useCallback((pcId: string, startTs: number, endTs: number) => 
    isSlotAvailable(pcId, startTs, endTs, pcs, pcModePeriods, bookings, currentTime, horizonMinutes, protectionDisableMaintenanceMinutes),
  [pcs, pcModePeriods, bookings, currentTime, horizonMinutes, protectionDisableMaintenanceMinutes]);


  const getDeviceUnavailabilityReasonWrapper = useCallback((pcId: string) => {
    const pc = pcs.find(p => p.id === pcId);
    if (!pc) return null;
    const { isOnline, isRebooting } = getPcOnlineStatus(pcId, pc.pcNumber);
    const activeBooking = getBookingsForPC(pcId).find(b => getBookingStatus(b, currentTime) === 'current' && !b.isTransferred);
    const activeMode = getActivePcMode(pcId);
    return getDeviceUnavailabilityReason(pcId, pcs, isOnline, isRebooting, activeBooking || null, activeMode);
  }, [pcs, getPcOnlineStatus, getBookingsForPC, getBookingStatus, currentTime, getActivePcMode]);

  // Константы системы
  const MIN_BUFFER_MINUTES = 10; // Минимальный буфер между сессиями
  const MIN_SESSION_MINUTES = 15; // Минимальная длительность сессии

  // Сохранение horizonMinutes в localStorage при изменении
  useEffect(() => {
    try {
      localStorage.setItem('horizonMinutes', horizonMinutes.toString());
    } catch (e) {
      console.error('Error saving horizonMinutes to localStorage:', e);
    }
  }, [horizonMinutes]);

  // Сохранение freeStatusThresholdMinutes в localStorage при изменении
  useEffect(() => {
    try {
      localStorage.setItem('freeStatusThresholdMinutes', freeStatusThresholdMinutes.toString());
    } catch (e) {
      console.error('Error saving freeStatusThresholdMinutes to localStorage:', e);
    }
  }, [freeStatusThresholdMinutes]);

  // Определяет онлайн-статус ПК (демо-логика)

  // Определяет статус брони: 'completed' | 'current' | 'future'

  // Проверяет пересечение времени новой брони с существующими активными/будущими сессиями на том же ПК
  const checkTimeOverlap = useCallback((newBooking: {
    pcId: string;
    startTime: string;
    endTime?: string;
    date?: string;
  }): { hasOverlap: boolean; conflictingBooking?: Booking } => {
    // Получаем все активные и будущие сессии на том же ПК
    const pcBookings = bookings.filter(b => {
      if (b.pcId !== newBooking.pcId) return false;
      if (b.isCompleted && !b.isTransferred) return false; // Игнорируем завершенные (кроме пересаженных)
      if (b.isTransferred) return false; // Игнорируем пересаженные на старом ПК
      const status = getBookingStatus(b, currentTime, horizonMinutes);
      return status === 'current' || status === 'future';
    });

    if (pcBookings.length === 0) {
      return { hasOverlap: false };
    }

    // Определяем дату и время начала новой брони
    let newStartDate: Date;
    if (newBooking.date) {
      const [year, month, day] = newBooking.date.split('-').map(Number);
      const [sh, sm] = newBooking.startTime.split(':').map(Number);
      newStartDate = new Date(year, month - 1, day, sh, sm, 0);
    } else {
      newStartDate = new Date(currentTime);
      const [sh, sm] = newBooking.startTime.split(':').map(Number);
      newStartDate.setHours(sh, sm, 0, 0);
      if (newStartDate.getTime() < currentTime.getTime() - 12 * 60 * 60 * 1000) {
        newStartDate.setDate(newStartDate.getDate() + 1);
      }
    }

    // Определяем дату и время окончания новой брони
    let newEndDate: Date;
    if (newBooking.endTime) {
      const [eh, em] = newBooking.endTime.split(':').map(Number);
      if (newBooking.date) {
        const [year, month, day] = newBooking.date.split('-').map(Number);
        newEndDate = new Date(year, month - 1, day, eh, em, 0);
        if (newEndDate.getTime() <= newStartDate.getTime()) {
          newEndDate.setDate(newEndDate.getDate() + 1);
        }
      } else {
        newEndDate = new Date(newStartDate);
        newEndDate.setHours(eh, em, 0, 0);
        if (newEndDate.getTime() <= newStartDate.getTime()) {
          newEndDate.setDate(newEndDate.getDate() + 1);
        }
      }
    } else {
      // Если нет endTime, не можем проверить пересечение
      return { hasOverlap: false };
    }

    // Проверяем пересечение с каждой существующей сессией
    for (const existingBooking of pcBookings) {
      // Определяем дату и время начала существующей сессии
      let existingStartDate: Date;
      if (existingBooking.date) {
        const [year, month, day] = existingBooking.date.split('-').map(Number);
        const [sh, sm] = existingBooking.startTime.split(':').map(Number);
        existingStartDate = new Date(year, month - 1, day, sh, sm, 0);
      } else {
        existingStartDate = new Date(currentTime);
        const [sh, sm] = existingBooking.startTime.split(':').map(Number);
        existingStartDate.setHours(sh, sm, 0, 0);
        if (existingStartDate.getTime() < currentTime.getTime() - 12 * 60 * 60 * 1000) {
          existingStartDate.setDate(existingStartDate.getDate() + 1);
        }
      }

      // Определяем дату и время окончания существующей сессии
      let existingEndDate: Date;
      if (existingBooking.endTime) {
        const [eh, em] = existingBooking.endTime.split(':').map(Number);
        if (existingBooking.date) {
          const [year, month, day] = existingBooking.date.split('-').map(Number);
          existingEndDate = new Date(year, month - 1, day, eh, em, 0);
          if (existingEndDate.getTime() <= existingStartDate.getTime()) {
            existingEndDate.setDate(existingEndDate.getDate() + 1);
          }
        } else {
          existingEndDate = new Date(existingStartDate);
          existingEndDate.setHours(eh, em, 0, 0);
          if (existingEndDate.getTime() <= existingStartDate.getTime()) {
            existingEndDate.setDate(existingEndDate.getDate() + 1);
          }
        }
      } else {
        continue; // Если нет endTime, пропускаем
      }

      // Проверяем пересечение: новое бронирование пересекается, если:
      // (newStart < existingEnd) && (newEnd > existingStart)
      if (newStartDate.getTime() < existingEndDate.getTime() && newEndDate.getTime() > existingStartDate.getTime()) {
        return { hasOverlap: true, conflictingBooking: existingBooking };
      }
    }

    return { hasOverlap: false };
  }, [bookings, currentTime, getBookingStatus, getProtectedUntil]);
  
  // Проверяет пересечение времени новой брони с существующими активными/будущими сессиями на том же ПК

  // Определяет причину недоступности устройства
  // Возвращает: 'active_session' | 'future_booking' | 'buffer' | 'club_closed' | 'no_permission' | null
  const getDeviceUnavailabilityReason = useCallback((pcId: string): string | null => {
    const pc = pcs.find(p => p.id === pcId);
    if (!pc) return null;
    
    const pcNum = pcs.indexOf(pc) + 1;
    const { isOnline, isRebooting } = getPcOnlineStatus(pcId, pcNum);
    
    // Если устройство офлайн
    if (!isOnline) return 'no_permission';
    
    const pcBookings = getBookingsForPC(pcId);
    const now = new Date();
    
    // Проверяем активную сессию
    // ВАЖНО: Также проверяем, что сессия не завершена и не пересажена
    const activeBooking = pcBookings.find(b => {
      const status = getBookingStatus(b, currentTime, horizonMinutes);
      // Сессия должна быть current, не завершена и не пересажена
      return status === 'current' && !b.isCompleted && !b.isTransferred;
    });
    
    // Отладка для ПК 3 и 4
    if (pcId === 'pc-n-3' || pcId === 'pc-n-4') {
      console.log(`[DEBUG PC ${pcId}] Все бронирования:`, pcBookings.map(b => ({
        id: b.id,
        customerName: b.customerName,
        startTime: b.startTime,
        endTime: b.endTime,
        status: getBookingStatus(b, currentTime, horizonMinutes),
        renewals: b.renewals,
        packageName: b.packageName
      })));
      console.log(`[DEBUG PC ${pcId}] Активная бронь:`, activeBooking ? {
        id: activeBooking.id,
        customerName: activeBooking.customerName,
        startTime: activeBooking.startTime,
        endTime: activeBooking.endTime,
        status: getBookingStatus(activeBooking, currentTime, horizonMinutes),
        segments: getCardSegments(activeBooking, currentTime, baseDate, horizonMinutes, bookings).segments
      } : null);
    }
    
    if (activeBooking) {
      return 'active_session';
    }
    
    // Проверяем будущие брони
    const futureBooking = pcBookings.find(b => getBookingStatus(b, currentTime, horizonMinutes) === 'future');
    if (futureBooking) {
      return 'future_booking';
    }
    
    // Проверяем буфер (последняя завершенная сессия)
    const recentCompleted = pcBookings
      .filter(b => getBookingStatus(b, currentTime, horizonMinutes) === 'completed')
      .map(b => {
        const [sh, sm] = b.startTime.split(':').map(Number);
        const startDate = new Date();
        startDate.setHours(sh, sm, 0, 0);
        let endDate: Date;
        if (b.actualEndTime) {
          const [aeh, aem] = b.actualEndTime.split(':').map(Number);
          endDate = new Date();
          endDate.setHours(aeh, aem, 0, 0);
          if (endDate.getTime() <= startDate.getTime()) {
            endDate.setDate(endDate.getDate() + 1);
          }
        } else if (b.endTime) {
          const [eh, em] = b.endTime.split(':').map(Number);
          endDate = new Date();
          endDate.setHours(eh, em, 0, 0);
          if (endDate.getTime() <= startDate.getTime()) {
            endDate.setDate(endDate.getDate() + 1);
          }
        } else {
          return null;
        }
        const endWithBuffer = endDate.getTime() + (MIN_BUFFER_MINUTES * 60 * 1000);
        return { booking: b, endWithBuffer };
      })
      .filter(item => item && item.endWithBuffer > now.getTime())
      .sort((a, b) => b!.endWithBuffer - a!.endWithBuffer)[0];
    
    if (recentCompleted) {
      return 'buffer';
    }
    
    // TODO: Проверка закрытия клуба по расписанию
    // TODO: Проверка прав клиента
    
    return null;
  }, [pcs, getBookingsForPC, getBookingStatus]);

  // Вычисляет общую длительность сессии с учетом продлений


  const openQuickBooking = (pcId: string) => {
    const pc = pcs.find(p => p.id === pcId);
    
    setSelectedCell({
      pcId,
      startTime: `${currentTime.getHours().toString().padStart(2,'0')}:${currentTime.getMinutes().toString().padStart(2,'0')}`,
      date: currentTime.toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric' }),
      durationMinutes: 60
    });
    // Закрываем другие сайдбары при открытии бронирования
    setShowPcModeModal(false);
    // Закрываем модалку массовых действий только если она действительно открыта
    // Проверяем, что функция не null и не undefined
    if (closeBulkActionsModal && typeof closeBulkActionsModal === 'function') {
      try {
        closeBulkActionsModal();
      } catch (e) {
        // Игнорируем ошибки при закрытии
        console.error('Error closing bulk actions modal:', e);
      }
    }
    setIsModalOpen(true);
  };

  const handleToggleAttempt = (pcId: string, field: 'isLocked' | 'isProtected', currentValue: boolean, event?: React.MouseEvent) => {
    let buttonPosition: { x: number; y: number } | undefined;
    if (event) {
      const rect = event.currentTarget.getBoundingClientRect();
      buttonPosition = {
        x: rect.left + rect.width / 2,
        y: rect.top
      };
    }
    setConfirmAction({ pcId, field, value: !currentValue, buttonPosition });
  };

  const executeToggle = async () => {
    if (!confirmAction) return;
    
    const operationKey = `${confirmAction.pcId}-${confirmAction.field}`;
    
    // Устанавливаем состояние загрузки
    setLoadingOperations(prev => ({
      ...prev,
      [operationKey]: { field: confirmAction.field, loading: true }
    }));
    
    // Убираем предыдущую ошибку для этой операции
    setErrors(prev => {
      const newErrors = { ...prev };
      delete newErrors[operationKey];
      return newErrors;
    });
    
    try {
      // Симулируем задержку выполнения команды (1-2 секунды)
      await new Promise(resolve => setTimeout(resolve, 1000 + Math.random() * 1000));
      
      // Для V11 (pc-v-1) всегда возвращаем ошибку, кроме включения защиты
      const pc = pcs.find(p => p.id === confirmAction.pcId);
      if (pc && pc.name === 'V11') {
        // Если пытаемся включить защиту - разрешаем
        if (confirmAction.field === 'isProtected' && confirmAction.value === true) {
          // Разрешаем включение защиты на V11
        } else {
          // Для всех остальных операций на V11 - ошибка
          throw new Error('Не удалось выполнить операцию. Устройство не отвечает.');
        }
      }
      
      // Симулируем проверку успешности выполнения (10% шанс ошибки для других ПК)
      if (Math.random() < 0.1 && confirmAction.pcId !== 'pc-v-1') {
        throw new Error('Не удалось выполнить операцию. Попробуйте еще раз.');
      }
      
      const now = new Date();
      
      // Если отключаем защиту, создаем период обслуживания
      if (confirmAction.field === 'isProtected' && !confirmAction.value) {
        const maintenanceEnd = new Date(now.getTime() + protectionDisableMaintenanceMinutes * 60 * 1000);
        
        // Проверяем, нет ли уже активного периода обслуживания
        const existingPeriods = getPcModePeriods(confirmAction.pcId);
        const hasActiveMaintenance = existingPeriods.some(period => {
          const periodFrom = new Date(period.from);
          const periodTo = new Date(period.to);
          return period.type === 'maintenance' && 
                 now.getTime() >= periodFrom.getTime() && 
                 now.getTime() < periodTo.getTime();
        });
        
        // Если нет активного обслуживания, создаем новый период
        if (!hasActiveMaintenance) {
          onAddPcModePeriod({
            pcId: confirmAction.pcId,
            type: 'maintenance',
            from: now.toISOString(),
            to: maintenanceEnd.toISOString(),
            autoRestoreProtection: true // Автоматически включить защиту при завершении
          });
        }
      }
      
      // Если включаем защиту, завершаем активный период обслуживания
      if (confirmAction.field === 'isProtected' && confirmAction.value) {
        const existingPeriods = getPcModePeriods(confirmAction.pcId);
        const activeMaintenancePeriod = existingPeriods.find(period => {
          const periodFrom = new Date(period.from);
          const periodTo = new Date(period.to);
          return period.type === 'maintenance' && 
                 now.getTime() >= periodFrom.getTime() && 
                 now.getTime() < periodTo.getTime();
        });
        
        // Если есть активный период обслуживания, завершаем его (устанавливаем to = текущее время)
        if (activeMaintenancePeriod) {
          onUpdatePcModePeriod(activeMaintenancePeriod.id, { to: now.toISOString() });
        }
      }
      
      // Выполняем операцию
      onToggleStatus(confirmAction.pcId, confirmAction.field);
      
      // Убираем состояние загрузки
      setLoadingOperations(prev => {
        const newLoading = { ...prev };
        delete newLoading[operationKey];
        return newLoading;
      });
      
      setConfirmAction(null);
    } catch (error) {
      // Убираем состояние загрузки
      setLoadingOperations(prev => {
        const newLoading = { ...prev };
        delete newLoading[operationKey];
        return newLoading;
      });
      
      // Устанавливаем ошибку
      setErrors(prev => ({
        ...prev,
        [operationKey]: {
          field: confirmAction.field,
          message: error instanceof Error ? error.message : 'Произошла ошибка при выполнении операции'
        }
      }));
      
      // Закрываем модальное окно при ошибке
      setConfirmAction(null);
      
      // Автоматически убираем ошибку через 5 секунд
      setTimeout(() => {
        setErrors(prev => {
          const newErrors = { ...prev };
          delete newErrors[operationKey];
          return newErrors;
        });
      }, 5000);
    }
  };

  return (
    <div className="flex flex-col h-full bg-white select-none relative">
      <div className="px-8 py-2 border-b border-gray-100 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-1">
          {['Центр управления', 'Карта', 'Настройки'].map(tab => (
            <button 
              key={tab} 
              onClick={() => {
                setActiveTab(tab);
                // При переключении на "Центр управления" сбрасываем дату на текущую и прокручиваем к текущему времени
                if (tab === 'Центр управления') {
                  scrollToNow();
                }
              }} 
              className={`px-5 py-2 text-[13px] font-semibold rounded-lg transition-all ${activeTab === tab ? 'bg-gray-50 text-black' : 'text-gray-400 hover:text-black'}`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Контент в зависимости от активной вкладки */}
      {activeTab === 'Центр управления' && (
        <>
      <div className="px-8 py-5 flex items-center gap-6 shrink-0 bg-white">
        <div className="flex items-center bg-gray-50/50 border border-gray-200 rounded-2xl p-1 shadow-sm">
          <button onClick={() => shiftDate(-1)} className="w-10 h-10 flex items-center justify-center text-gray-500 hover:text-black hover:bg-white rounded-xl transition-all">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M15 19l-7-7 7-7" /></svg>
          </button>
          <input type="date" className="px-4 py-2 bg-white border border-gray-100 shadow-sm rounded-xl text-[13px] font-black text-gray-800 outline-none cursor-pointer" value={currentDate} onChange={(e) => { setCurrentDate(e.target.value); scrollToDate(e.target.value); }} />
          <button onClick={() => shiftDate(1)} className="w-10 h-10 flex items-center justify-center text-gray-500 hover:text-black hover:bg-white rounded-xl transition-all">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M9 5l7 7-7 7" /></svg>
          </button>
          <div className="h-8 w-px bg-gray-300 mx-1"></div>
          <button onClick={scrollToNow} className="px-4 py-2 bg-white hover:bg-gray-100 text-gray-700 border border-gray-100 rounded-xl text-[13px] font-black hover:border-gray-200 transition-all">
            Сейчас
          </button>
        </div>
            
            {/* Кнопка легенды */}
            <button 
              onClick={() => setShowLegendModal(true)}
              className="px-6 py-2.5 bg-gray-50 text-gray-700 border border-gray-200 rounded-2xl text-[13px] font-black hover:bg-gray-100 transition-all shadow-sm flex items-center gap-2"
              title="Легенда карты бронирования"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              Легенда
            </button>
            
            {/* Кнопка бронирования - справа */}
            <div className="flex-1"></div>
            <button 
              onClick={() => {
                // Закрываем другие сайдбары при открытии бронирования
                setShowPcModeModal(false);
                // Временно отключаем закрытие модалки массовых действий
                // if (closeBulkActionsModal) closeBulkActionsModal();
                setIsModalOpen(true);
              }}
              className="px-6 py-2.5 bg-black text-white rounded-2xl text-[13px] font-black hover:bg-gray-800 transition-all shadow-sm flex items-center gap-2"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
              </svg>
              Бронирование
            </button>
            
            {/* Тестовый режим времени */}
            <div className="flex items-center gap-3 px-4 py-2 bg-amber-50/50 border border-amber-200 rounded-2xl">
              <button
                onClick={() => setIsTestTimeMode(!isTestTimeMode)}
                className={`px-3 py-1.5 rounded-lg text-[12px] font-bold transition-all ${
                  isTestTimeMode 
                    ? 'bg-amber-500 text-white' 
                    : 'bg-white text-amber-600 hover:bg-amber-100'
                }`}
                title={isTestTimeMode ? 'Выключить тестовый режим времени' : 'Включить тестовый режим времени'}
              >
                {isTestTimeMode ? '⏱ Тест' : '⏰ Реал'}
              </button>
              {isTestTimeMode && (
                <div className="flex items-center gap-2">
                  <input
                    type="date"
                    value={testTime.date}
                    onChange={(e) => setTestTime({ ...testTime, date: e.target.value })}
                    className="px-3 py-1.5 bg-white border border-amber-200 rounded-lg text-[12px] font-bold text-gray-800 outline-none"
                  />
                  <input
                    type="time"
                    value={testTime.time}
                    onChange={(e) => setTestTime({ ...testTime, time: e.target.value })}
                    className="px-3 py-1.5 bg-white border border-amber-200 rounded-lg text-[12px] font-bold text-gray-800 outline-none"
                  />
                  <div className="px-2 py-1 bg-white/80 border border-amber-200 rounded-lg text-[11px] font-bold text-amber-700">
                    {currentTime.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                  </div>
                  <button
                    onClick={() => {
                      const realNow = new Date();
                      setTestTime({
                        date: realNow.toISOString().split('T')[0],
                        time: `${realNow.getHours().toString().padStart(2, '0')}:${realNow.getMinutes().toString().padStart(2, '0')}`
                      });
                    }}
                    className="px-2 py-1 bg-white text-amber-600 border border-amber-200 rounded-lg text-[11px] font-bold hover:bg-amber-100 transition-all"
                    title="Установить текущее реальное время"
                  >
                    ↻
                  </button>
                </div>
              )}
            </div>
      </div>

      <Timeline 
        ref={timelineRef}
        pcs={pcs}
        bookings={bookings}
        currentTime={currentTime}
        baseDate={baseDate}
        pcModePeriods={pcModePeriods}
        horizonMinutes={horizonMinutes}
        protectionDisableMaintenanceMinutes={protectionDisableMaintenanceMinutes}
        freeStatusThresholdMinutes={freeStatusThresholdMinutes}
        onSelectionComplete={(selection) => {
          setSelectedCell(selection);
          // Закрываем другие сайдбары при открытии бронирования
          setShowPcModeModal(false);
          // Закрываем модалку массовых действий только если она действительно открыта
          // Временно отключаем закрытие модалки массовых действий
          // if (closeBulkActionsModal) {
          //   try {
          //     closeBulkActionsModal();
          //   } catch (e) {
          //     // Игнорируем ошибки при закрытии
          //   }
          // }
          setIsModalOpen(true);
        }}
        openQuickBooking={openQuickBooking}
        openPcModeModal={(pcId: string) => {
          // Закрываем другие сайдбары при открытии режима ПК
          setIsModalOpen(false);
          // Закрываем модалку массовых действий только если она действительно открыта
          if (closeBulkActionsModal) {
            try {
              closeBulkActionsModal();
            } catch (e) {
              // Игнорируем ошибки при закрытии
            }
          }
          setSelectedPcForMode(pcId);
          setShowPcModeModal(true);
        }}
        setCloseBulkActionsModal={setCloseBulkActionsModal}
        onCloseBookingModal={() => setIsModalOpen(false)}
        onClosePcModeModal={() => setShowPcModeModal(false)}
        setRemoteAccessPcId={setRemoteAccessPcId}
        handleTurnOn={handleTurnOn}
        handleTurnOff={handleTurnOff}
        handleReboot={handleReboot}
        onUpdatePc={onUpdatePc}
        handleToggleAttempt={handleToggleAttempt}
        loadingOperations={loadingOperations}
        errors={errors}
        setViewingBooking={onViewingBookingChange || (() => {})}
        setHoveredBooking={setHoveredBooking}
        hoveredBooking={hoveredBooking}
        setSelectedPeriod={setSelectedPeriod}
        setShowPeriodModal={setShowPeriodModal}
        setPeriodModalPosition={setPeriodModalPosition}
        setEditingPc={setEditingPc}
        setEditPcName={setEditPcName}
        setEditPcZone={setEditPcZone}
        setShowEditPcModal={setShowEditPcModal}
        getPcOnlineStatus={getPcOnlineStatus}
        onAddPcModePeriod={onAddPcModePeriod}
        onToggleStatus={onToggleStatus}
        onUpdatePcModePeriod={onUpdatePcModePeriod}
        archivedPcIds={archivedPcIds}
        handleArchive={handleArchive}
        handleUnarchive={handleUnarchive}
        onExtendSession={onExtendSession}
        onAddBalance={(booking, pc) => setAddingBalanceBooking({ booking, pc })}
        onSellBar={onSellBar}
        setExtendingBooking={setExtendingBooking}
      />

      {hoveredBooking && <BookingTooltip hoveredBooking={hoveredBooking} pcs={pcs} />}
      
      {/* Модальное окно продления */}
      {extendingBooking && onExtendSession && (
        <ExtendSessionModal
          booking={extendingBooking.booking}
          onClose={() => setExtendingBooking(null)}
          onConfirm={(tariffName, paymentData) => {
            onExtendSession(extendingBooking.booking.id, tariffName, paymentData);
            setExtendingBooking(null);
          }}
        />
      )}

      {/* Модальное окно пополнения баланса */}
      {addingBalanceBooking && onAddBalance && (
        <AddBalanceModal
          booking={addingBalanceBooking.booking}
          onClose={() => setAddingBalanceBooking(null)}
          onConfirm={(paymentData) => {
            onAddBalance(addingBalanceBooking.booking.id, paymentData);
            setAddingBalanceBooking(null);
          }}
        />
      )}

      {remoteAccessPcId && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/80 backdrop-blur-md p-8">
           <div className="bg-[#1e1e1e] w-full max-w-6xl aspect-video rounded-3xl shadow-2xl flex flex-col border border-white/10 overflow-hidden">
             <div className="px-6 py-4 flex items-center justify-between border-b border-white/5">
                <div className="flex items-center gap-3"><div className="w-3 h-3 bg-red-500 rounded-full"></div><span className="text-white/80 font-bold text-sm tracking-wide uppercase">Удаленный доступ: PC-{(pcs.findIndex(p => p.id === remoteAccessPcId) + 1).toString().padStart(2, '0')}</span></div>
                <button onClick={() => setRemoteAccessPcId(null)} className="text-white/40 hover:text-white transition-colors"><svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg></button>
             </div>
             <div className="flex-1 flex items-center justify-center"><div className="text-center"><div className="w-20 h-20 bg-blue-500/10 rounded-full flex items-center justify-center mx-auto mb-6"><svg className="w-10 h-10 text-blue-500 animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/></svg></div><h3 className="text-white font-black text-xl mb-2">Подключение...</h3><p className="text-white/40 text-sm">Ожидание ответа от удаленного рабочего стола</p></div></div>
             <div className="px-8 py-4 bg-black/40 border-t border-white/5 flex items-center gap-4">
                <button className="px-4 py-2 bg-white/5 hover:bg-white/10 rounded-lg text-white/60 text-xs font-bold">Клавиатура</button>
                <button className="px-4 py-2 bg-white/5 hover:bg-white/10 rounded-lg text-white/60 text-xs font-bold">Терминал</button>
                 </div>
               </div>
            </div>
          )}
        </>
      )}

      {activeTab === 'Карта' && (
        <div className="flex-1 flex items-center justify-center bg-gray-50">
          <div className="text-center">
            <p className="text-gray-400 text-lg font-medium">Страница "Карта" будет реализована позже</p>
          </div>
        </div>
      )}

      {activeTab === 'Настройки' && (
        <SettingsTab 
          horizonMinutes={horizonMinutes}
          freeStatusThresholdMinutes={freeStatusThresholdMinutes}
          setFreeStatusHours={setFreeStatusHours}
          setFreeStatusMins={setFreeStatusMins}
          setShowFreeStatusModal={setShowFreeStatusModal}
          protectionDisableMaintenanceMinutes={protectionDisableMaintenanceMinutes}
          setProtectionDisableHours={setProtectionDisableHours}
          setProtectionDisableMins={setProtectionDisableMins}
          setShowProtectionDisableModal={setShowProtectionDisableModal}
        />
      )}

      {confirmAction && (() => {
        const operationKey = `${confirmAction.pcId}-${confirmAction.field}`;
        const isLoading = loadingOperations[operationKey]?.loading || false;
        const pc = pcs.find(p => p.id === confirmAction.pcId);
        const pcName = pc ? pc.name : '';
        
        return (
          <ConfirmationModal 
            title={confirmAction.field === 'isLocked' ? (confirmAction.value ? "Заблокировать ПК?" : "Разблокировать ПК?") : (confirmAction.value ? "Включить защиту?" : "Отключить защиту?")}
            message={confirmAction.field === 'isLocked' ? (confirmAction.value ? "ПК будет недоступен для использования пользователями." : "ПК станет доступен для сессий.") : (confirmAction.value ? "Защита будет активирована для текущего устройства." : "Внимание: вы отключаете защитный контур устройства.")}
            confirmLabel="Подтвердить"
            isDestructive={confirmAction.field === 'isProtected' && !confirmAction.value}
            isLoading={isLoading}
            pcName={pcName}
            buttonPosition={confirmAction.buttonPosition}
            onConfirm={executeToggle}
            onCancel={() => {
              if (!isLoading) {
                setConfirmAction(null);
              }
            }}
          />
        );
      })()}

      {showLegendModal && (
        <LegendModal onClose={() => setShowLegendModal(false)} />
      )}


      {isModalOpen && <BookingModal 
        onClose={() => {
          setIsModalOpen(false);
          setBookingError(null);
        }} 
        error={bookingError}
        horizonMinutes={horizonMinutes}
        minPerMinuteMinutes={minPerMinuteMinutes}
        onSubmit={(data) => { 
          console.log('🟢 ControlCenter: onSubmit CALLED');
          console.log('🟢 ControlCenter: data.startSession =', data.startSession, typeof data.startSession);
          console.log('🟢 ControlCenter: data.pcId =', data.pcId);
          console.log('🟢 ControlCenter: data.startTime =', data.startTime);
          console.log('🟢 ControlCenter: data.date =', data.date);
          
          try {
            // 1. Извлекаем ID ПК
            const targetPcId = data.pcId || selectedCell?.pcId;
            if (!targetPcId) {
              setBookingError('Ошибка: устройство не выбрано');
              return;
            }

            // 2. Обрабатываем дату - для активных сессий ВСЕГДА текущая дата
            let bookingDate: string;
            const isActiveSession = data.startSession === true;
            
            if (isActiveSession) {
              const year = currentTime.getFullYear();
              const month = (currentTime.getMonth() + 1).toString().padStart(2, '0');
              const day = currentTime.getDate().toString().padStart(2, '0');
              bookingDate = `${year}-${month}-${day}`;
              console.log('🟢 ControlCenter: Active session - date:', bookingDate);
            } else if (data.date && data.date.includes('.')) {
              const [day, month, year] = data.date.split('.');
              bookingDate = `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
            } else if (data.date) {
              bookingDate = data.date;
            } else {
              const year = currentTime.getFullYear();
              const month = (currentTime.getMonth() + 1).toString().padStart(2, '0');
              const day = currentTime.getDate().toString().padStart(2, '0');
              bookingDate = `${year}-${month}-${day}`;
            }
            
            const finalEndTime = data.endTime || '23:59';

            // 3. Проверка пересечений (пропускаем для активных сессий)
            if (!isActiveSession) {
              const overlapMessage = checkTimeOverlap(
                {
                  pcId: targetPcId,
                  startTime: data.startTime,
                  endTime: finalEndTime,
                  date: bookingDate
                },
                bookings,
                currentTime,
                horizonMinutes
              );
              
              if (overlapMessage) {
                setBookingError(overlapMessage);
                return;
              }
            }
            
            // 4. Подготовка цвета
            const bookingColor = isActiveSession ? 'bg-emerald-600' : (data.type === 'Обслуживание' ? 'bg-slate-500' : 'bg-emerald-600');

            // 5. Создание объекта бронирования
            const newBooking: Booking = { 
              id: Math.random().toString(36).substr(2, 9), 
              pcId: targetPcId, 
              customerName: data.customerName || 'Гость', 
              customerPhone: data.customerPhone || undefined,
              packageName: data.packageName || 'Сессия', 
              startTime: data.startTime, 
              endTime: finalEndTime,
              date: bookingDate,
              color: bookingColor, 
              type: data.type === 'Обслуживание' ? 'Service' : 'Session',
              isPaid: data.payment ? true : (isActiveSession ? true : undefined),
              startSession: isActiveSession // ПРЯМОЕ присвоение boolean
            };

            console.log('🟢 ControlCenter: Created booking:', {
              id: newBooking.id,
              pcId: newBooking.pcId,
              startSession: newBooking.startSession,
              date: newBooking.date,
              startTime: newBooking.startTime
            });
            
            console.log('🟢 ControlCenter: Calling onAddBooking...');
            onAddBooking(newBooking); 
            setIsModalOpen(false); 
            setBookingError(null);
          } catch (err) {
            console.error('CRITICAL ERROR in ControlCenter onSubmit:', err);
            setBookingError('Произошла ошибка при создании бронирования. Проверьте консоль.');
          }
        }} 
        initialData={selectedCell} 
        allPcs={pcs}
        bookings={bookings}
        freeStatusThresholdMinutes={freeStatusThresholdMinutes}
      />}
      

      <FreeStatusModal
        isOpen={showFreeStatusModal}
        onClose={() => setShowFreeStatusModal(false)}
        freeStatusHours={freeStatusHours}
        setFreeStatusHours={setFreeStatusHours}
        freeStatusMins={freeStatusMins}
        setFreeStatusMins={setFreeStatusMins}
        onSave={(totalMinutes) => {
                    if (totalMinutes >= 0 && totalMinutes <= 1440) {
                      setFreeStatusThresholdMinutes(totalMinutes);
                      setShowFreeStatusModal(false);
                    } else {
                      // Значение должно быть от 0 до 1440 минут
                    }
                  }}
      />

      <ProtectionDisableModal
        isOpen={showProtectionDisableModal}
        onClose={() => setShowProtectionDisableModal(false)}
        protectionDisableHours={protectionDisableHours}
        setProtectionDisableHours={setProtectionDisableHours}
        protectionDisableMins={protectionDisableMins}
        setProtectionDisableMins={setProtectionDisableMins}
        onSave={(totalMinutes) => {
                    if (totalMinutes >= 15 && totalMinutes <= 1440) {
                      setProtectionDisableMaintenanceMinutes(totalMinutes);
                      setShowProtectionDisableModal(false);
                    } else {
                      // Значение должно быть от 15 до 1440 минут
                    }
        }}
      />

      {selectedPeriod && (
        <PeriodModal
          isOpen={showPeriodModal}
          onClose={() => {
                      setShowPeriodModal(false);
                      setSelectedPeriod(null);
                      setPeriodModalPosition(null);
                      setShowInlineExtend(false);
                      setExtendHours(0);
                      setExtendMinutes(0);
                    }}
          period={selectedPeriod}
          pcs={pcs}
          pcModePeriods={pcModePeriods}
          onUpdatePcModePeriod={onUpdatePcModePeriod}
          onRemovePcModePeriod={onRemovePcModePeriod}
          onToggleStatus={onToggleStatus}
          modalPosition={periodModalPosition}
          showInlineExtend={showInlineExtend}
          setShowInlineExtend={setShowInlineExtend}
          extendHours={extendHours}
          setExtendHours={setExtendHours}
          extendMinutes={extendMinutes}
          setExtendMinutes={setExtendMinutes}
          onStartEdit={() => {
            const periodFrom = new Date(selectedPeriod.from);
            const periodTo = new Date(selectedPeriod.to);
            setEditPeriodType(selectedPeriod.type);
                        setEditPeriodFromDate(periodFrom.toISOString().split('T')[0]);
                        setEditPeriodFromTime(`${periodFrom.getHours().toString().padStart(2, '0')}:${periodFrom.getMinutes().toString().padStart(2, '0')}`);
                        setEditPeriodToDate(periodTo.toISOString().split('T')[0]);
                        setEditPeriodToTime(`${periodTo.getHours().toString().padStart(2, '0')}:${periodTo.getMinutes().toString().padStart(2, '0')}`);
                        setShowPeriodModal(false);
                        setPeriodModalPosition(null);
                        setShowInlineExtend(false);
                        setExtendHours(0);
                        setExtendMinutes(0);
                        setShowEditPeriodModal(true);
                      }}
        />
      )}

      {showEditPeriodModal && selectedPeriod && (
        <EditPeriodModal
          isOpen={showEditPeriodModal}
          onClose={() => {
              setShowEditPeriodModal(false);
              setSelectedPeriod(null);
            }}
          period={selectedPeriod}
          pcModePeriods={pcModePeriods}
          onUpdatePcModePeriod={onUpdatePcModePeriod}
          editPeriodType={editPeriodType}
          setEditPeriodType={setEditPeriodType}
          editPeriodFromDate={editPeriodFromDate}
          setEditPeriodFromDate={setEditPeriodFromDate}
          editPeriodFromTime={editPeriodFromTime}
          setEditPeriodFromTime={setEditPeriodFromTime}
          editPeriodToDate={editPeriodToDate}
          setEditPeriodToDate={setEditPeriodToDate}
          editPeriodToTime={editPeriodToTime}
          setEditPeriodToTime={setEditPeriodToTime}
        />
      )}

      {showExtendPeriodModal && selectedPeriod && (
        <ExtendPeriodModal
          isOpen={showExtendPeriodModal}
          onClose={() => {
          setShowExtendPeriodModal(false);
          setSelectedPeriod(null);
          setExtendHours(0);
          setExtendMinutes(0);
          }}
          period={selectedPeriod}
          onUpdatePcModePeriod={onUpdatePcModePeriod}
          extendHours={extendHours}
          setExtendHours={setExtendHours}
          extendMinutes={extendMinutes}
          setExtendMinutes={setExtendMinutes}
        />
      )}

      <MinPerMinuteModal
        isOpen={showMinPerMinuteModal}
        onClose={() => setShowMinPerMinuteModal(false)}
        minPerMinuteValue={minPerMinuteValue}
        setMinPerMinuteValue={setMinPerMinuteValue}
        setMinPerMinuteMinutes={setMinPerMinuteMinutes}
      />

      {showPcModeModal && selectedPcForMode && pcs.find(p => p.id === selectedPcForMode) && (
        <PcModeModal
          pc={pcs.find(p => p.id === selectedPcForMode)!}
          pcModePeriods={pcModePeriods}
          onAddPcModePeriod={onAddPcModePeriod}
          onUpdatePcModePeriod={onUpdatePcModePeriod}
          onRemovePcModePeriod={onRemovePcModePeriod}
          setShowPcModeModal={setShowPcModeModal}
          setSelectedPcForMode={setSelectedPcForMode}
          onToggleStatus={onToggleStatus}
          allPcs={pcs}
          newModeType={newModeType}
          setNewModeType={setNewModeType}
          newModeFromDate={newModeFromDate}
          setNewModeFromDate={setNewModeFromDate}
          newModeFromTime={newModeFromTime}
          setNewModeFromTime={setNewModeFromTime}
          newModeToDate={newModeToDate}
          setNewModeToDate={setNewModeToDate}
          newModeToTime={newModeToTime}
          setNewModeToTime={setNewModeToTime}
        />
      )}

      {showEditPcModal && editingPc && (
        <EditPcModal
          isOpen={showEditPcModal}
          onClose={() => { setShowEditPcModal(false); setEditingPc(null); }}
          editingPc={editingPc}
          editPcName={editPcName}
          setEditPcName={setEditPcName}
          editPcZone={editPcZone}
          setEditPcZone={setEditPcZone}
          onUpdatePc={onUpdatePc || (() => {})}
          zones={zones}
        />
      )}

      {/* Session Sidebar */}
      {viewingBooking && (
        <SessionSidebar
          viewingBooking={viewingBooking}
          currentTime={currentTime}
          horizonMinutes={horizonMinutes}
          onClose={() => onViewingBookingChange?.(null)}
          isJustCreated={viewingBooking.booking.isJustCreated}
          pcs={pcs}
          onTransferBooking={onTransferBooking}
          onExtendSession={onExtendSession}
          onCompleteSession={onCompleteSession}
          onRemoveBooking={onRemoveBooking}
          onPayBooking={onPayBooking}
          onEditBooking={(booking) => {
            // Закрываем сайдбар
            onViewingBookingChange?.(null);
            // Открываем модальное окно редактирования
            // Преобразуем дату из формата YYYY-MM-DD в DD.MM.YYYY для initialData
            let formattedDate = '';
            if (booking.date) {
              const [year, month, day] = booking.date.split('-');
              formattedDate = `${day}.${month}.${year}`;
            }
            setSelectedCell({
              pcId: booking.pcId,
              startTime: booking.startTime,
              endTime: booking.endTime,
              date: formattedDate || new Date().toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric' }).replace(/\//g, '.')
            });
            setIsModalOpen(true);
            // TODO: Передать данные о клиенте, тарифе и т.д. в BookingModal через initialData
          }}
        />
      )}
    </div>
  );
};

export default ControlCenter;




