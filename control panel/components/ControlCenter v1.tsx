
import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { PC, Booking, ZoneType, PcModePeriod, PcModeType } from '../types';
import BookingModal from './BookingModal';

// Утилита для форматирования времени - должна быть определена до использования
const formatTimerFull = (totalSeconds: number) => {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  return `${h}:${m.toString().padStart(2,'0')}:${s.toString().padStart(2,'0')}`;
};

interface SessionDetailsModalProps {
  booking: Booking;
  pc: PC;
  onClose: () => void;
  seconds: number;
  allPcs: PC[];
  onTransfer?: (bookingId: string, newPcId: string) => void;
  onCancel?: (bookingId: string, refund?: boolean, notify?: boolean) => void;
  onChangePc?: (bookingId: string, newPcId: string) => void;
  horizonMinutes: number;
}

const SessionDetailsModal: React.FC<SessionDetailsModalProps> = ({ booking, pc, onClose, seconds, allPcs, onTransfer, onCancel, onChangePc, horizonMinutes }) => {
  const [showTransferModal, setShowTransferModal] = useState(false);
  const [showChangePcModal, setShowChangePcModal] = useState(false);
  const [selectedPcId, setSelectedPcId] = useState<string>('');
  
  // Форматирует время с датой
  const formatTimeWithDate = (timeStr: string, baseDate?: string) => {
    if (!timeStr) return '';
    
    // Получаем дату из booking.date или используем текущую дату
    let dateStr = baseDate || booking.date || '';
    if (!dateStr) {
      const now = new Date();
      dateStr = `${now.getDate().toString().padStart(2, '0')}.${(now.getMonth() + 1).toString().padStart(2, '0')}.${now.getFullYear()}`;
    }
    
    return `${timeStr} ${dateStr}`;
  };
  
  // Вычисляет дату окончания (может быть следующего дня)
  const getEndDate = () => {
    if (!booking.startTime || !booking.endTime) return booking.date || '';
    
    const [sh, sm] = booking.startTime.split(':').map(Number);
    const [eh, em] = booking.endTime.split(':').map(Number);
    
    // Если время окончания меньше времени начала, значит перешли через полночь
    if (eh * 60 + em < sh * 60 + sm) {
      // Следующий день
      if (booking.date) {
        const [day, month, year] = booking.date.split('.');
        const nextDate = new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
        nextDate.setDate(nextDate.getDate() + 1);
        return `${nextDate.getDate().toString().padStart(2, '0')}.${(nextDate.getMonth() + 1).toString().padStart(2, '0')}.${nextDate.getFullYear()}`;
      }
    }
    
    return booking.date || '';
  };
  
  
  // Извлекает длительность в минутах из названия пакета
  const extractDurationFromPackage = (packageName: string): number | null => {
    if (!packageName) return null;
    
    // Ищем паттерны типа "2 часа", "3 часа", "1.5 часа", "30 мин" и т.д.
    const hourMatch = packageName.match(/(\d+(?:\.\d+)?)\s*час/i);
    const minuteMatch = packageName.match(/(\d+)\s*мин/i);
    
    let totalMinutes = 0;
    
    if (hourMatch) {
      const hours = parseFloat(hourMatch[1]);
      totalMinutes += Math.floor(hours * 60);
    }
    
    if (minuteMatch) {
      const minutes = parseInt(minuteMatch[1]);
      totalMinutes += minutes;
    }
    
    return totalMinutes > 0 ? totalMinutes : null;
  };

  const calculateRemainingTime = (getRetentionEndTimeFn?: (booking: Booking) => string, isActiveLocal?: boolean) => {
    if (!isActiveLocal || !booking) return null;
    
    // Для безлимитных абонементов используем динамическое окончание
    if (booking.isRetention && getRetentionEndTimeFn) {
      const dynamicEndTime = getRetentionEndTimeFn(booking);
      const now = new Date();
      const [eh, em] = dynamicEndTime.split(':').map(Number);
      const endDate = new Date();
      endDate.setHours(eh, em, 0, 0);
      if (endDate.getTime() <= now.getTime()) {
        endDate.setDate(endDate.getDate() + 1);
      }
      const remainingMs = endDate.getTime() - now.getTime();
      return Math.max(0, Math.floor(remainingMs / 60000)); // в минутах
    }
    
    // Пытаемся извлечь длительность из названия пакета
    const packageDuration = extractDurationFromPackage(booking.packageName || '');
    
    if (packageDuration) {
      // Вычисляем сколько времени прошло с начала сессии
      const now = new Date();
      const [sh, sm] = booking.startTime.split(':').map(Number);
      const startDate = new Date();
      startDate.setHours(sh, sm, 0, 0);
      
      // Если начало было вчера, добавляем день
      if (startDate.getTime() > now.getTime()) {
        startDate.setDate(startDate.getDate() - 1);
      }
      
      const elapsedMs = now.getTime() - startDate.getTime();
      const elapsedMinutes = Math.floor(elapsedMs / 60000);
      
      // Суммируем продления
      let totalMinutes = packageDuration;
      if (booking.renewals && booking.renewals.length > 0) {
        booking.renewals.forEach(renewal => {
          const renewalDuration = extractDurationFromPackage(renewal.packageName);
          if (renewalDuration) {
            totalMinutes += renewalDuration;
          }
        });
      }
      
      // Остаток = общая длительность - прошедшее время
      const remainingMinutes = Math.max(0, totalMinutes - elapsedMinutes);
      return remainingMinutes;
    }
    
    // Если не удалось извлечь из названия, используем старую логику (время до конца)
    const now = new Date();
    const [eh, em] = booking.endTime.split(':').map(Number);
    const endDate = new Date();
    endDate.setHours(eh, em, 0, 0);
    if (endDate.getTime() <= now.getTime()) {
      endDate.setDate(endDate.getDate() + 1);
    }
    const remainingMs = endDate.getTime() - now.getTime();
    return Math.max(0, Math.floor(remainingMs / 60000)); // в минутах
  };
  
  const calculateDuration = () => {
    const [sh, sm] = booking.startTime.split(':').map(Number);
    const [eh, em] = booking.endTime.split(':').map(Number);
    const startMins = sh * 60 + sm;
    let endMins = eh * 60 + em;
    if (endMins <= startMins) endMins += 1440;
    const durationMins = endMins - startMins;
    const hours = Math.floor(durationMins / 60);
    const minutes = durationMins % 60;
    return { hours, minutes, total: durationMins };
  };
  
  // Передаем функцию getRetentionEndTime из ControlCenter через пропсы
  // Пока используем локальную версию для SessionDetailsModal
  const getRetentionEndTimeLocal = (booking: Booking): string => {
    if (!booking) return '';
    if (!booking.isRetention) return booking.endTime || '';
    if (!booking.startTime) return booking.endTime || '';
    
    const now = new Date();
    const [sh, sm] = booking.startTime.split(':').map(Number);
    const startDate = new Date();
    startDate.setHours(sh, sm, 0, 0);
    
    if (now.getTime() < startDate.getTime()) {
      return booking.endTime;
    }
    
    // ВАЖНО: всегда используем ТЕКУЩЕЕ значение horizonMinutes из настроек,
    // а не сохраненное retentionBufferMinutes из брони, чтобы доступность слотов
    // соответствовала текущей настройке удержания
    const bufferMinutes = horizonMinutes;
    const guaranteedEndDate = new Date(now.getTime() + bufferMinutes * 60 * 1000);
    return `${guaranteedEndDate.getHours().toString().padStart(2, '0')}:${guaranteedEndDate.getMinutes().toString().padStart(2, '0')}`;
  };
  
  // Определяем статус сессии
  const getBookingStatusLocal = (): 'completed' | 'current' | 'future' => {
    if (!booking || !booking.startTime) return 'completed';
    if (booking.isCompleted && !booking.isTransferred) return 'completed';
    if (booking.isTransferred) return 'completed';
    
    const now = new Date();
    const [sh, sm] = booking.startTime.split(':').map(Number);
    if (sh === undefined || sm === undefined) return 'completed';
    
    const startDate = new Date();
    startDate.setHours(sh, sm, 0, 0);
    if (startDate.getTime() > now.getTime()) {
      startDate.setDate(startDate.getDate() - 1);
    }
    
    if (booking.endTime) {
      const [eh, em] = booking.endTime.split(':').map(Number);
      if (eh !== undefined && em !== undefined) {
        const endDate = new Date();
        endDate.setHours(eh, em, 0, 0);
        if (endDate.getTime() <= startDate.getTime()) {
          endDate.setDate(endDate.getDate() + 1);
        }
        if (now.getTime() >= endDate.getTime()) return 'completed';
        if (now.getTime() < startDate.getTime()) return 'future';
        return 'current';
      }
    }
    
    if (now.getTime() < startDate.getTime()) return 'future';
    return 'current';
  };

  const bookingStatus = getBookingStatusLocal();
  const isCompleted = bookingStatus === 'completed';
  const isActive = bookingStatus === 'current';
  const isFuture = bookingStatus === 'future';

  // Пересчитываем остаток каждую секунду (используем seconds для триггера)
  const remainingMinutes = useMemo(() => {
    return calculateRemainingTime(getRetentionEndTimeLocal, isActive);
  }, [booking, seconds, isActive]); // Добавляем seconds для обновления каждую секунду
  const duration = calculateDuration();
  
  const handleTransfer = () => {
    if (selectedPcId && onTransfer) {
      onTransfer(booking.id, selectedPcId);
      setShowTransferModal(false);
      onClose();
    }
  };
  
  const handleChangePc = () => {
    if (selectedPcId && onChangePc) {
      onChangePc(booking.id, selectedPcId);
      setShowChangePcModal(false);
      onClose();
    }
  };
  
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [refund, setRefund] = useState(false);
  const [notify, setNotify] = useState(false);

  const handleCancel = () => {
    setShowCancelModal(true);
  };

  const confirmCancel = () => {
    if (onCancel) {
      onCancel(booking.id, refund, notify);
    }
    onClose();
  };

  // Определяем цвет модального окна на основе статуса
  const getModalColor = () => {
    const bookingStatusLocal = getBookingStatusLocal();
    if (bookingStatusLocal === 'completed') return 'bg-slate-500';
    if (bookingStatusLocal === 'current') return 'bg-emerald-600';
    if (bookingStatusLocal === 'future') return 'bg-amber-500';
    return booking.color;
  };

  // Вычисляем общую сумму (включая продления)
  const totalAmount = useMemo(() => {
    const payments = booking.payments || {};
    const baseAmount = (payments.balance || 0) + 
                      (payments.bonus || 0) + 
                      (payments.card || 0) + 
                      (payments.cash || 0) + 
                      (payments.online || 0) + 
                      (payments.promo || 0) || 
                      booking.paymentAmount || 0;
    // Продления могут иметь свою стоимость, но пока используем базовую
    return baseAmount;
  }, [booking]);

  // Вычисляем прошедшее время
  const elapsedTime = useMemo(() => {
    if (isFuture) return null;
    const now = new Date();
    const [sh, sm] = booking.startTime.split(':').map(Number);
    const startDate = new Date();
    startDate.setHours(sh, sm, 0, 0);
    if (startDate.getTime() > now.getTime()) {
      startDate.setDate(startDate.getDate() - 1);
    }
    const elapsedMs = Math.max(0, now.getTime() - startDate.getTime());
    const totalSeconds = Math.floor(elapsedMs / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    return { hours, minutes, seconds, total: totalSeconds };
  }, [booking, seconds, isFuture]);

  // Вычисляем остаток времени
  const remainingTime = useMemo(() => {
    if (!isActive || !booking.endTime) return null;
    
    if (booking.isRetention) {
      const dynamicEndTime = getRetentionEndTimeLocal(booking);
      const now = new Date();
      const [eh, em] = dynamicEndTime.split(':').map(Number);
      const endDate = new Date();
      endDate.setHours(eh, em, 0, 0);
      if (endDate.getTime() <= now.getTime()) {
        endDate.setDate(endDate.getDate() + 1);
      }
      const remainingMs = Math.max(0, endDate.getTime() - now.getTime());
      const totalSeconds = Math.floor(remainingMs / 1000);
      const hours = Math.floor(totalSeconds / 3600);
      const minutes = Math.floor((totalSeconds % 3600) / 60);
      const seconds = totalSeconds % 60;
      return { hours, minutes, seconds, total: totalSeconds, isRetention: true };
    }
    
    const now = new Date();
    const [eh, em] = booking.endTime.split(':').map(Number);
    const endDate = new Date();
    endDate.setHours(eh, em, 0, 0);
    const [sh, sm] = booking.startTime.split(':').map(Number);
    const startDate = new Date();
    startDate.setHours(sh, sm, 0, 0);
    if (startDate.getTime() > now.getTime()) {
      startDate.setDate(startDate.getDate() - 1);
    }
    if (endDate.getTime() <= startDate.getTime()) {
      endDate.setDate(endDate.getDate() + 1);
    }
    const remainingMs = Math.max(0, endDate.getTime() - now.getTime());
    const totalSeconds = Math.floor(remainingMs / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    return { hours, minutes, seconds, total: totalSeconds, isRetention: false };
  }, [booking, seconds, isActive]);

  // Форматируем время
  const formatTime = (hours: number, minutes: number, seconds?: number) => {
    if (seconds !== undefined) {
      return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    }
    return `${hours}ч ${minutes > 0 ? `${minutes}мин` : ''}`;
  };

  // Строим историю сессии
  const historyItems = useMemo(() => {
    const items: Array<{
      type: 'base' | 'extension' | 'transfer';
      time: string;
      title: string;
      packageName: string;
      duration?: number;
      elapsed?: number;
      paymentMethod?: string;
      transferFrom?: string;
      transferTo?: string;
      transferFromZone?: ZoneType;
      transferToZone?: ZoneType;
    }> = [];

    // Начальная сессия
    const baseDuration = extractDurationFromPackage(booking.packageName || '');
    items.push({
      type: 'base',
      time: booking.startTime,
      title: 'Начало сессии',
      packageName: booking.packageName || 'Тариф',
      duration: baseDuration || undefined,
      paymentMethod: booking.paymentMethod
    });

    // Продления
    if (booking.renewals && booking.renewals.length > 0) {
      booking.renewals.forEach((renewal, idx) => {
        const renewalDuration = extractDurationFromPackage(renewal.packageName);
        items.push({
          type: 'extension',
          time: renewal.startTime,
          title: `Продление ${idx + 1}`,
          packageName: renewal.packageName,
          duration: renewalDuration || undefined,
          paymentMethod: booking.paymentMethod
        });
      });
    }

    // Пересадки
    if (booking.transferFromPcId) {
      const fromPc = allPcs.find(p => p.id === booking.transferFromPcId);
      const toPc = pc;
      items.push({
        type: 'transfer',
        time: booking.startTime,
        title: 'Пересадка',
        packageName: '',
        transferFrom: fromPc?.name,
        transferTo: toPc.name,
        transferFromZone: fromPc?.zone,
        transferToZone: toPc.zone
      });
    }

    if (booking.isTransferred && booking.transferToPcId) {
      const fromPc = pc;
      const toPc = allPcs.find(p => p.id === booking.transferToPcId);
      items.push({
        type: 'transfer',
        time: booking.endTime || booking.startTime,
        title: 'Пересадка',
        packageName: '',
        transferFrom: fromPc.name,
        transferTo: toPc?.name,
        transferFromZone: fromPc.zone,
        transferToZone: toPc?.zone
      });
    }

    // Вычисляем прошедшее время для каждого элемента
    const now = new Date();
    items.forEach(item => {
      const [th, tm] = item.time.split(':').map(Number);
      const itemTime = new Date();
      itemTime.setHours(th, tm, 0, 0);
      if (itemTime.getTime() > now.getTime()) {
        itemTime.setDate(itemTime.getDate() - 1);
      }
      const elapsedMs = Math.max(0, now.getTime() - itemTime.getTime());
      item.elapsed = Math.floor(elapsedMs / 60000); // в минутах
    });

    return items.sort((a, b) => {
      const [ah, am] = a.time.split(':').map(Number);
      const [bh, bm] = b.time.split(':').map(Number);
      return (ah * 60 + am) - (bh * 60 + bm);
    });
  }, [booking, allPcs, pc]);

  // Определяем цвет заголовка
  const headerColor = isCompleted ? 'bg-slate-500' : isActive ? 'bg-emerald-600' : 'bg-amber-500';
  
  return (
    <div className="fixed inset-0 z-[400] flex items-center justify-center bg-black/60 backdrop-blur-md p-4 animate-in fade-in duration-200">
      <div className="bg-white w-full max-w-lg rounded-[32px] shadow-2xl overflow-hidden flex flex-col scale-in-center">
        {/* Заголовок */}
        <div className={`h-40 ${headerColor} flex flex-col justify-end p-8 relative overflow-hidden`}>
          <button onClick={onClose} className="absolute top-6 right-6 text-white/60 hover:text-white transition-colors z-10">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
          
          {/* Устройство в правом верхнем углу */}
          <div className="absolute top-6 left-6 bg-white/20 backdrop-blur-sm px-3 py-1.5 rounded-lg">
            <div className="text-white text-sm font-bold">{pc.name} · {pc.zone}</div>
          </div>
          
          <div className="text-white z-10">
            <h3 className="text-2xl font-black leading-tight">{booking.customerName}</h3>
            <p className="opacity-80 font-medium text-sm">{booking.customerPhone || '+7 (---) --- -- --'}</p>
          </div>
        </div>

        {/* Контент */}
        <div className="p-8 space-y-6">
          {/* Статус оплаты и сумма */}
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-gray-50 p-4 rounded-2xl border border-gray-100">
              <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-2">Статус оплаты</span>
              <div className="flex items-center gap-2">
                {isFuture ? (
                  <span className={`text-sm font-bold ${booking.isPaid ? 'text-green-600' : 'text-red-600'}`}>
                    {booking.isPaid ? 'Оплачено' : 'Не оплачено'}
                  </span>
                ) : (
                  <span className={`text-sm font-bold ${(isActive || booking.isPaid) ? 'text-green-600' : 'text-gray-500'}`}>
                    {(isActive || booking.isPaid) ? 'Оплачено' : 'Завершена'}
                  </span>
                )}
              </div>
            </div>
            <div className="bg-gray-50 p-4 rounded-2xl border border-gray-100">
              <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-2">Сумма</span>
              <div className="text-sm font-bold text-gray-900">{totalAmount > 0 ? `${totalAmount} ₽` : 'Не указана'}</div>
            </div>
          </div>

          {/* Статус сессии */}
          <div className="bg-gray-50 p-4 rounded-2xl border border-gray-100">
            <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-2">Статус сессии</span>
            <div className="flex items-center gap-2">
              {isActive && (
                <>
                  <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                  <span className="text-sm font-bold text-green-600">Активная</span>
                </>
              )}
              {isFuture && (
                <>
                  <div className="w-2 h-2 bg-amber-500 rounded-full"></div>
                  <span className="text-sm font-bold text-amber-600">Запланирована</span>
                </>
              )}
              {isCompleted && (
                <>
                  <div className="w-2 h-2 bg-gray-500 rounded-full"></div>
                  <span className="text-sm font-bold text-gray-600">Завершенная</span>
                </>
              )}
            </div>
          </div>

          {/* Время начала и конца */}
          <div className="bg-gray-50 p-4 rounded-2xl border border-gray-100">
            <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-2">Время</span>
            <div className="text-sm font-bold text-gray-900">
              {formatTimeWithDate(booking.startTime, booking.date)} 
              {booking.endTime ? ` — ${formatTimeWithDate(booking.endTime, getEndDate())}` : isActive ? ' (в процессе)' : ''}
            </div>
          </div>

          {/* Длительность и остаток времени */}
          <div className="grid grid-cols-2 gap-4">
            {(isActive || isCompleted) && elapsedTime && (
              <div className="bg-gray-50 p-4 rounded-2xl border border-gray-100">
                <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-2">Длительность</span>
                <div className="text-sm font-bold text-gray-900">
                  {formatTime(elapsedTime.hours, elapsedTime.minutes)}
                </div>
              </div>
            )}
            {isActive && remainingTime && (
              <div className="bg-gray-50 p-4 rounded-2xl border border-gray-100">
                <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-2">
                  Остаток времени {remainingTime.isRetention && '(удержание)'}
                </span>
                <div className="text-sm font-bold text-blue-600">
                  {formatTime(remainingTime.hours, remainingTime.minutes)}
                </div>
              </div>
            )}
          </div>

          {/* История сессии */}
          <div>
            <div className="flex items-center gap-2 mb-4">
              <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">ИСТОРИЯ СЕССИИ</span>
            </div>
            
            <div className="bg-[#F8F9FA] rounded-2xl p-4 border border-gray-100">
              <div className="relative pl-6">
                <div className="absolute left-2 top-0 bottom-0 w-0.5 bg-gray-300"></div>
                
                {historyItems.map((item, idx) => (
                  <div key={idx} className="relative mb-4 last:mb-0">
                    <div className={`absolute left-2 top-1.5 transform -translate-x-1/2 w-3 h-3 rounded-full ${
                      item.type === 'transfer' ? 'bg-black border-2 border-white' : 
                      item.type === 'extension' ? 'bg-gray-400 border-2 border-white' : 
                      'bg-gray-400'
                    }`}>
                      {item.type === 'transfer' && (
                        <div className="absolute inset-0 flex items-center justify-center">
                          <svg width="12" height="12" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <path d="M3.5 6C3.5 4 5 2.5 8 2.5C11 2.5 12.5 4 12.5 6M12.5 10C12.5 12 11 13.5 8 13.5C5 13.5 3.5 12 3.5 10" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
                            <path d="M2 6L3.5 4.5L5 6M11 10L12.5 11.5L14 10" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
                          </svg>
                        </div>
                      )}
                    </div>
                    
                    <div className="pl-3">
                      <div className="font-bold text-gray-900 text-sm mb-0.5">{item.title}</div>
                      <div className="text-xs text-gray-500 mb-1">
                        {formatTimeWithDate(item.time, booking.date)} • {item.packageName && `"${item.packageName}"`}
                        {item.duration && ` • ${item.duration} мин`}
                        {item.elapsed !== undefined && ` • Отыграно: ${item.elapsed} мин`}
                      </div>
                      {item.paymentMethod && (
                        <div className="text-xs text-gray-400">Оплата: {item.paymentMethod}</div>
                      )}
                      {item.transferFrom && item.transferTo && (
                        <div className="text-xs text-gray-400 bg-gray-200 px-2 py-1 rounded inline-block mt-1">
                          {item.transferFromZone && item.transferToZone && item.transferFromZone !== item.transferToZone 
                            ? `${item.transferFromZone.toUpperCase()} ${item.transferFrom} ⇄ ${item.transferToZone.toUpperCase()} ${item.transferTo}`
                            : `${item.transferFrom} ⇄ ${item.transferTo}`
                          }
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// Функция для хелпера времени (продублирована для использования внутри модалки)
function getTimeOffset(hours: number, minutes: number = 0) {
  const d = new Date();
  d.setHours(d.getHours() + hours);
  d.setMinutes(d.getMinutes() + minutes);
  return `${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`;
}

interface ConfirmationModalProps {
  title: string;
  message: string;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
  isDestructive?: boolean;
  isLoading?: boolean;
  pcName?: string;
  buttonPosition?: { x: number; y: number };
}

const ConfirmationModal: React.FC<ConfirmationModalProps> = ({ title, message, confirmLabel, onConfirm, onCancel, isDestructive, isLoading = false, pcName, buttonPosition }) => {
  // Вычисляем позицию окна относительно кнопки
  const getModalStyle = (): React.CSSProperties => {
    if (buttonPosition) {
      const modalWidth = 320;
      const offsetX = modalWidth / 2;
      const offsetY = 12; // Отступ от кнопки
      
      let left = buttonPosition.x - offsetX;
      let top = buttonPosition.y + offsetY;
      
      // Проверяем границы экрана
      if (left < 16) left = 16;
      if (left + modalWidth > window.innerWidth - 16) {
        left = window.innerWidth - modalWidth - 16;
      }
      if (top + 200 > window.innerHeight - 16) {
        // Если не помещается снизу, показываем сверху
        top = buttonPosition.y - 200 - offsetY;
      }
      
      return {
        position: 'fixed',
        left: `${left}px`,
        top: `${top}px`,
        zIndex: 300
      };
    }
    return {
      position: 'fixed',
      left: '50%',
      top: '50%',
      transform: 'translate(-50%, -50%)',
      zIndex: 300
    };
  };

  const modalStyle = getModalStyle();

  return (
    <>
      {/* Легкий оверлей только вокруг окна, не на весь экран */}
      <div 
        className="fixed inset-0 z-[299] bg-black/10 backdrop-blur-[0.5px] animate-in fade-in duration-200"
        onClick={onCancel}
      />
      <div 
        style={modalStyle}
        className="bg-white rounded-xl shadow-2xl overflow-hidden border border-gray-200 animate-in fade-in zoom-in duration-200 w-[320px] relative"
      >
        {/* Стрелка, указывающая на кнопку */}
        {buttonPosition && (
          <div 
            className="absolute -top-2 left-1/2 -translate-x-1/2 w-4 h-4 bg-white border-l border-t border-gray-200 rotate-45"
          />
        )}
        <div className="p-4">
          <h3 className="text-base font-bold text-gray-900 mb-1.5">{title}</h3>
          {pcName && (
            <div className="mb-2 px-2.5 py-1.5 bg-gray-50 border border-gray-200 rounded-lg">
              <span className="text-[10px] font-semibold text-gray-600">Устройство:</span>
              <span className="ml-1.5 text-xs font-bold text-gray-900">{pcName}</span>
            </div>
          )}
          <p className="text-xs text-gray-500 mb-4 leading-relaxed">{message}</p>
          <div className="flex gap-2">
            <button 
              onClick={onCancel} 
              disabled={isLoading}
              className="flex-1 px-3 py-2 rounded-lg text-xs font-bold text-gray-600 bg-gray-100 hover:bg-gray-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Отмена
            </button>
            <button 
              onClick={onConfirm} 
              disabled={isLoading}
              className={`flex-1 px-3 py-2 rounded-lg text-xs font-bold text-white transition-all shadow-md active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-1.5 ${
                isDestructive ? 'bg-slate-500 hover:bg-slate-600' : 'bg-slate-700 hover:bg-slate-800'
              }`}
            >
              {isLoading ? (
                <>
                  <svg className="w-3.5 h-3.5 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  <span className="text-[10px]">Выполнение...</span>
                </>
              ) : (
                confirmLabel
              )}
            </button>
          </div>
        </div>
      </div>
    </>
  );
};

interface ControlCenterProps {
  pcs: PC[];
  bookings: Booking[];
  onToggleStatus: (id: string, field: 'isLocked' | 'isProtected') => void;
  onAddBooking: (booking: Booking) => void;
  onRemoveBooking?: (bookingId: string, refund?: boolean, notify?: boolean) => void;
  onTransferBooking?: (bookingId: string, newPcId: string) => void;
  onChangePcBooking?: (bookingId: string, newPcId: string) => void;
  onUpdatePc?: (pcId: string, updates: Partial<PC>) => void;
  pcModePeriods: PcModePeriod[];
  onAddPcModePeriod: (period: Omit<PcModePeriod, 'id' | 'createdAt'>) => void;
  onUpdatePcModePeriod: (id: string, updates: Partial<PcModePeriod>) => void;
  onRemovePcModePeriod: (id: string) => void;
  isBookingModalOpen?: boolean;
  onBookingModalOpenChange?: (open: boolean) => void;
}

const ControlCenter: React.FC<ControlCenterProps> = ({ pcs, bookings, onToggleStatus, onAddBooking, onRemoveBooking, onTransferBooking, onChangePcBooking, onUpdatePc, pcModePeriods, onAddPcModePeriod, onUpdatePcModePeriod, onRemovePcModePeriod, isBookingModalOpen: externalIsModalOpen, onBookingModalOpenChange }) => {
  const [activeTab, setActiveTab] = useState('Центр управления');
  const [internalIsModalOpen, setInternalIsModalOpen] = useState(false);
  
  // Используем внешнее состояние, если оно передано, иначе локальное
  const isModalOpen = externalIsModalOpen !== undefined ? externalIsModalOpen : internalIsModalOpen;
  const setIsModalOpen = onBookingModalOpenChange || setInternalIsModalOpen;
  const [selectedCell, setSelectedCell] = useState<{ pcId: string; startTime: string; endTime?: string; date: string; durationMinutes?: number } | null>(null);
  const [currentDate, setCurrentDate] = useState(() => new Date().toISOString().split('T')[0]);
  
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
  
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const menuRefs = useRef<{ [key: string]: HTMLDivElement | null }>({});
  const [menuPosition, setMenuPosition] = useState<{ [key: string]: { align: 'left' | 'right', vertical: 'top' | 'bottom' } }>({});
  const [remoteAccessPcId, setRemoteAccessPcId] = useState<string | null>(null);
  
  // Состояния для управления питанием ПК
  // pcPowerStatus: 'online' | 'offline' | 'rebooting'
  const [pcPowerStatus, setPcPowerStatus] = useState<Record<string, 'online' | 'offline' | 'rebooting'>>({});
  // Время начала перезагрузки для каждого ПК
  const [rebootStartTime, setRebootStartTime] = useState<Record<string, number>>({});
  
  // Состояния фильтров
  // Пустой массив = фильтр не применен (показать все)
  // Массив со значениями = фильтр применен (показать только выбранные)
  const [filterZones, setFilterZones] = useState<ZoneType[]>([]); // По умолчанию: показать все зоны
  const [filterStatuses, setFilterStatuses] = useState<string[]>([]); // По умолчанию: показать все статусы
  const [filterLockStates, setFilterLockStates] = useState<boolean[]>([]); // По умолчанию: показать все состояния замочка
  const [filterProtectionStates, setFilterProtectionStates] = useState<boolean[]>([]); // По умолчанию: показать все состояния защиты
  
  // Состояние для открытия/закрытия главного меню фильтров
  const [isFiltersMenuOpen, setIsFiltersMenuOpen] = useState(false);
  
  // Закрытие меню фильтров при клике вне его области
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      // Проверяем, что клик не был внутри контейнера фильтров или выпадающего меню
      const isInFilterContainer = target.closest('.filter-dropdown-container');
      const isInFiltersMenu = target.closest('.filters-menu');
      if (!isInFilterContainer && !isInFiltersMenu) {
        setIsFiltersMenuOpen(false);
      }
    };
    
    const handleScroll = () => {
      setIsFiltersMenuOpen(false);
    };
    
    const handleResize = () => {
      setIsFiltersMenuOpen(false);
    };
    
    if (isFiltersMenuOpen) {
      document.addEventListener('click', handleClickOutside);
      window.addEventListener('scroll', handleScroll, true);
      window.addEventListener('resize', handleResize);
      return () => {
        document.removeEventListener('click', handleClickOutside);
        window.removeEventListener('scroll', handleScroll, true);
        window.removeEventListener('resize', handleResize);
      };
    }
  }, [isFiltersMenuOpen]);
  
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
    setPcPowerStatus(prev => ({ ...prev, [pcId]: 'online' }));
    setRebootStartTime(prev => {
      const newState = { ...prev };
      delete newState[pcId];
      return newState;
    });
    setOpenMenuId(null);
  }, []);
  
  const handleTurnOff = useCallback((pcId: string) => {
    setPcPowerStatus(prev => ({ ...prev, [pcId]: 'offline' }));
    setRebootStartTime(prev => {
      const newState = { ...prev };
      delete newState[pcId];
      return newState;
    });
    setOpenMenuId(null);
  }, []);
  
  const handleReboot = useCallback((pcId: string) => {
    const pc = pcs.find(p => p.id === pcId);
    const now = Date.now();
    
    setPcPowerStatus(prev => ({ ...prev, [pcId]: 'rebooting' }));
    setRebootStartTime(prev => ({ ...prev, [pcId]: now }));
    setOpenMenuId(null);
    
    // Для тестов: перезагрузка занимает 15 секунд
    const rebootDuration = 15 * 1000; // 15 секунд для тестов (в продакшене будет 2 минуты = 120 * 1000)
    
    setTimeout(() => {
      // Для V12 - не включается обратно (остается офлайн)
      if (pc && pc.name === 'V12') {
        setPcPowerStatus(prev => ({ ...prev, [pcId]: 'offline' }));
      } else {
        // Для остальных ПК - включается обратно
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
      const now = Date.now();
      const rebootDuration = 15 * 1000; // 15 секунд для тестов
      
      Object.entries(rebootStartTime).forEach(([pcId, startTime]) => {
        const elapsed = now - startTime;
        if (elapsed >= rebootDuration) {
          const pc = pcs.find(p => p.id === pcId);
          
          // Для V12 - не включается обратно
          if (pc && pc.name === 'V12') {
            setPcPowerStatus(prev => ({ ...prev, [pcId]: 'offline' }));
          } else {
            // Для остальных ПК - включается обратно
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
  const [seconds, setSeconds] = useState(0);
  const [hoveredBooking, setHoveredBooking] = useState<{ booking: Booking; pc: PC; x: number; y: number } | null>(null);
  const [bookingError, setBookingError] = useState<string | null>(null);
  // Глобальный тик времени - обновляется каждую секунду для пересчета таймеров и карточек
  const [now, setNow] = useState(() => new Date());
  
  // Тестовый режим времени для отладки и тестирования
  const [isTestTimeMode, setIsTestTimeMode] = useState(() => {
    try {
      const saved = localStorage.getItem('isTestTimeMode');
      return saved === 'true';
    } catch (e) {
      return false;
    }
  });
  const [testTime, setTestTime] = useState(() => {
    try {
      const saved = localStorage.getItem('testTime');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.date && parsed.time) {
          return parsed;
        }
      }
    } catch (e) {
      // Игнорируем ошибку
    }
    const d = new Date();
    return {
      date: d.toISOString().split('T')[0],
      time: `${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`
    };
  });
  
  // Сохраняем тестовое время в localStorage при изменении
  useEffect(() => {
    try {
      localStorage.setItem('isTestTimeMode', isTestTimeMode.toString());
      localStorage.setItem('testTime', JSON.stringify(testTime));
    } catch (e) {
      console.error('Error saving testTime to localStorage:', e);
    }
  }, [isTestTimeMode, testTime]);
  
  // Вычисляем текущее время (реальное или тестовое)
  const currentTime = useMemo(() => {
    if (isTestTimeMode) {
      const [hours, minutes] = testTime.time.split(':').map(Number);
      const date = new Date(testTime.date);
      date.setHours(hours, minutes, seconds % 60, 0);
      return date;
    }
    return now;
  }, [isTestTimeMode, testTime, seconds, now]);
  
  const [viewingBooking, setViewingBooking] = useState<{booking: Booking, pc: PC} | null>(null);

  const [confirmAction, setConfirmAction] = useState<{ pcId: string; field: 'isLocked' | 'isProtected'; value: boolean; buttonPosition?: { x: number; y: number } } | null>(null);
  
  // Состояние загрузки для операций блокировки/разблокировки и защиты
  const [loadingOperations, setLoadingOperations] = useState<Record<string, { field: 'isLocked' | 'isProtected'; loading: boolean }>>({});
  
  // Состояние ошибок (единовременные, не модальные)
  const [errors, setErrors] = useState<Record<string, { field: 'isLocked' | 'isProtected'; message: string }>>({});
  
  // Настройка горизонта удержания (по умолчанию 12 часов = 720 минут)
  const [horizonMinutes, setHorizonMinutes] = useState(() => {
    try {
      const saved = localStorage.getItem('retentionHorizonMinutes');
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

  const [isDragging, setIsDragging] = useState(false);
  const [selectionStart, setSelectionStart] = useState<{ pcId: string; hour: number; isHalf: boolean; date: string; timestamp: number } | null>(null);
  const [selectionEnd, setSelectionEnd] = useState<{ pcId: string; hour: number; isHalf: boolean; timestamp: number } | null>(null);

  const [baseDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    d.setHours(0, 0, 0, 0);
    return d;
  });

  const [renderedHours, setRenderedHours] = useState(240);
  const [nowPosition, setNowPosition] = useState(0);
  
  const timelineRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLDivElement>(null);

  // Глобальный тик времени - обновляется каждую секунду
  // В тестовом режиме время обновляется только для секунд, но не для часов/минут
  useEffect(() => {
    const interval = setInterval(() => {
      setSeconds(s => s + 1);
      if (!isTestTimeMode) {
        setNow(new Date()); // Обновляем реальное время только если не в тестовом режиме
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [isTestTimeMode]);

  useEffect(() => {
    const updateNowPosition = () => {
      const diffMs = currentTime.getTime() - baseDate.getTime();
      const diffHours = diffMs / (1000 * 60 * 60);
      setNowPosition(diffHours * 120);
    };
    updateNowPosition();
    // В тестовом режиме обновляем позицию каждую секунду для плавности
    const interval = setInterval(updateNowPosition, isTestTimeMode ? 1000 : 60000);
    return () => clearInterval(interval);
  }, [baseDate, currentTime, isTestTimeMode]);

  // Автоматическая прокрутка к текущему времени при загрузке страницы
  const [hasScrolledToNow, setHasScrolledToNow] = useState(false);
  
  useEffect(() => {
    if (timelineRef.current && nowPosition > 0 && !hasScrolledToNow) {
      // Небольшая задержка для того, чтобы DOM успел отрендериться
      const timer = setTimeout(() => {
        if (timelineRef.current) {
          const targetScroll = Math.max(0, nowPosition - 240);
          timelineRef.current.scrollTo({ left: targetScroll, behavior: 'smooth' });
          setCurrentDate(new Date().toISOString().split('T')[0]);
          setHasScrolledToNow(true);
        }
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [nowPosition, hasScrolledToNow]);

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

  const handleScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
    const target = e.currentTarget;
    if (headerRef.current) headerRef.current.scrollLeft = target.scrollLeft;
    const scrollRight = target.scrollWidth - target.scrollLeft - target.clientWidth;
    if (scrollRight < 1500) {
      setRenderedHours(prev => prev + 120);
    }
  }, []);

  const scrollToNow = useCallback(() => {
    if (timelineRef.current && nowPosition > 0) {
      const targetScroll = nowPosition - 240;
      timelineRef.current.scrollTo({ left: targetScroll, behavior: 'smooth' });
      setCurrentDate(new Date().toISOString().split('T')[0]);
    }
  }, [nowPosition]);

  const scrollToDate = useCallback((dateStr: string) => {
    if (timelineRef.current) {
      const targetDate = new Date(dateStr);
      const diffMs = targetDate.getTime() - baseDate.getTime();
      const diffHours = diffMs / (1000 * 60 * 60);
      const targetScroll = (diffHours * 120);
      timelineRef.current.scrollTo({ left: targetScroll, behavior: 'smooth' });
    }
  }, [baseDate]);

  const shiftDate = useCallback((days: number) => {
    const current = new Date(currentDate);
    current.setDate(current.getDate() + days);
    const newDateStr = current.toISOString().split('T')[0];
    setCurrentDate(newDateStr);
    scrollToDate(newDateStr);
  }, [currentDate, scrollToDate]);

  const getBookingsForPC = useCallback((pcId: string) => bookings.filter(b => b.pcId === pcId), [bookings]);

  // Получает активный режим ПК (если есть)
  const getActivePcMode = useCallback((pcId: string): PcModePeriod | null => {
    const now = new Date();
    const activePeriod = pcModePeriods.find(period => {
      if (period.pcId !== pcId) return false;
      const from = new Date(period.from);
      const to = new Date(period.to);
      return now.getTime() >= from.getTime() && now.getTime() < to.getTime();
    });
    return activePeriod || null;
  }, [pcModePeriods]);

  // Получает периоды режимов для ПК
  const getPcModePeriods = useCallback((pcId: string) => pcModePeriods.filter(p => p.pcId === pcId), [pcModePeriods]);

  // Константы системы
  const MIN_BUFFER_MINUTES = 10; // Минимальный буфер между сессиями
  const MIN_SESSION_MINUTES = 15; // Минимальная длительность сессии

  // Вычисляет длительность в минутах между двумя временами
  const getDurationMinutes = useCallback((startTime: string, endTime: string): number => {
    if (!startTime || !endTime) return 0;
    const [sh, sm] = startTime.split(':').map(Number);
    const [eh, em] = endTime.split(':').map(Number);
    if (sh === undefined || sm === undefined || eh === undefined || em === undefined) return 0;
    let startMins = sh * 60 + sm;
    let endMins = eh * 60 + em;
    if (endMins < startMins) endMins += 1440;
    return endMins - startMins;
  }, []);
  
  // Вычисляет общую длительность сессии с учетом продлений
  const getTotalDurationMinutes = useCallback((booking: Booking): number => {
    if (!booking.startTime) return 0;
    
    let endTime = booking.endTime || '';
    
    // Если есть продления, берем конец последнего продления
    if (booking.renewals && booking.renewals.length > 0) {
      const lastRenewal = booking.renewals[booking.renewals.length - 1];
      endTime = lastRenewal.endTime || booking.endTime || '';
    }
    
    if (!endTime) return 0;
    return getDurationMinutes(booking.startTime, endTime);
  }, [getDurationMinutes]);
  
  // Сохранение horizonMinutes в localStorage при изменении
  useEffect(() => {
    try {
      localStorage.setItem('retentionHorizonMinutes', horizonMinutes.toString());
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

  // Вычисляет динамический protectedUntil для длительных сессий (безлимит/часовые абонементы/длинные обычные)
  // protectedUntil = min(now + horizonMinutes, nextBookingStart, clubCloseTime)
  // Должен "ехать" вправо с каждым тиком времени
  const getProtectedUntil = useCallback((booking: Booking): Date => {
    if (!booking || !booking.startTime) {
      // Fallback: возвращаем текущее время + 1 час
      return new Date(now.getTime() + 3600000);
    }
    
    // Определяем, является ли сессия длительной
    const totalDuration = getTotalDurationMinutes(booking);
    const isLongSession = booking.isRetention || totalDuration > horizonMinutes;
    
    if (!isLongSession) {
      // Для обычных коротких тарифов возвращаем фиксированное время окончания
      const [eh, em] = (booking.endTime || '').split(':').map(Number);
      const endDate = new Date(currentTime);
      endDate.setHours(eh, em, 0, 0);
      const [sh, sm] = booking.startTime.split(':').map(Number);
      const startDate = new Date(currentTime);
      startDate.setHours(sh, sm, 0, 0);
      if (startDate.getTime() > currentTime.getTime()) {
        startDate.setDate(startDate.getDate() - 1);
      }
      if (endDate.getTime() <= startDate.getTime()) {
        endDate.setDate(endDate.getDate() + 1);
      }
      return endDate;
    }
    
    const [sh, sm] = booking.startTime.split(':').map(Number);
    const startDate = new Date(currentTime);
    startDate.setHours(sh, sm, 0, 0);
    if (startDate.getTime() > currentTime.getTime()) {
      startDate.setDate(startDate.getDate() - 1);
    }
    
    // Если бронь еще не началась, возвращаем сохраненное время окончания
    if (currentTime.getTime() < startDate.getTime()) {
      const [eh, em] = (booking.endTime || '').split(':').map(Number);
      const endDate = new Date(currentTime);
      endDate.setHours(eh, em, 0, 0);
      if (endDate.getTime() <= startDate.getTime()) {
        endDate.setDate(endDate.getDate() + 1);
      }
      return endDate;
    }
    
    // ПРАВИЛО СКОЛЬЗЯЩЕГО УДЕРЖАНИЯ:
    // Для всех длинных сессий (безлимит или остаток/длительность > horizonMinutes)
    // удержание всегда строится как скользящее окно от текущего времени:
    // protectedUntilBase = currentTime + horizonMinutes
    // protectedUntil = min(protectedUntilBase, anchorStart)
    
    // Вычисляем базовое время удержания (скользящее окно от currentTime)
    const protectedUntilBase = new Date(currentTime.getTime() + horizonMinutes * 60 * 1000);
    
    // Находим следующую подтверждённую бронь на этом же ПК (якорь)
    // Проверяем будущие брони напрямую, без использования getBookingStatus (избегаем циклической зависимости)
    const pcBookings = bookings.filter(b => {
      if (b.pcId !== booking.pcId || b.id === booking.id || b.isTransferred || b.isCompleted) {
        return false;
      }
      // Проверяем, что бронь будущая
      const [bh, bm] = b.startTime.split(':').map(Number);
      const bStartDate = new Date(currentTime);
      bStartDate.setHours(bh, bm, 0, 0);
      if (bStartDate.getTime() < currentTime.getTime()) {
        bStartDate.setDate(bStartDate.getDate() + 1);
      }
      return bStartDate.getTime() > currentTime.getTime();
    });
    
    // Находим ближайшую следующую бронь (якорь)
    const nextBooking = pcBookings
      .map(b => {
        const [h, m] = b.startTime.split(':').map(Number);
        const bookingStartDate = new Date(currentTime);
        bookingStartDate.setHours(h, m, 0, 0);
        // Если время начала меньше текущего, значит это следующий день
        if (bookingStartDate.getTime() < currentTime.getTime()) {
          bookingStartDate.setDate(bookingStartDate.getDate() + 1);
        }
        return { booking: b, startDate: bookingStartDate };
      })
      .filter(item => item.startDate.getTime() > currentTime.getTime())
      .sort((a, b) => a.startDate.getTime() - b.startDate.getTime())[0];
    
    // TODO: Также нужно учитывать закрытие клуба по расписанию
    // const clubCloseTime = getClubCloseTime(currentTime);
    
    // protectedUntil = min(protectedUntilBase, anchorStart)
    // anchor = ближайшая будущая бронь на этом устройстве (любой тип, кроме текущей)
    let protectedUntil = protectedUntilBase;
    
    // Если есть будущая бронь (anchor), обрезаем удержание до её начала
    if (nextBooking && nextBooking.startDate.getTime() < protectedUntil.getTime()) {
      protectedUntil = nextBooking.startDate;
    }
    
    // TODO: Также нужно учитывать закрытие клуба по расписанию
    // if (clubCloseTime && clubCloseTime.getTime() < protectedUntil.getTime()) {
    //   protectedUntil = clubCloseTime;
    // }
    
    // Финальная проверка: protectedUntil должен быть больше currentTime
    // Если по какой-то причине protectedUntil <= currentTime, используем fallback (currentTime + 1 час)
    if (protectedUntil.getTime() <= currentTime.getTime()) {
      console.warn(`[getProtectedUntil] protectedUntil (${protectedUntil.toISOString()}) <= currentTime (${currentTime.toISOString()}) for booking ${booking.id}, using fallback`);
      protectedUntil = new Date(currentTime.getTime() + 3600000); // +1 час fallback
    }
    
    return protectedUntil;
  }, [bookings, currentTime, horizonMinutes, getTotalDurationMinutes]);

  // Определяет статус брони: 'completed' | 'current' | 'future'
  // Использует currentTime (реальное или тестовое) для консистентности
  // Правило: если бронь/сессия закончилась - она считается завершенной (completed)
  // Бронь не может быть в прошлом - если время начала и окончания в прошлом, это completed
  const getBookingStatus = useCallback((booking: Booking): 'completed' | 'current' | 'future' => {
    if (!booking || !booking.startTime) {
      return 'completed';
    }
    
    // Если явно завершена (но пересаженные сессии показываем на старом ПК)
    if (booking.isCompleted && !booking.isTransferred) {
      return 'completed';
    }
    
    // Пересаженные сессии на старом ПК всегда завершены (они пересажены, значит завершены)
    // НО: они должны отображаться только если они не в будущем
    if (booking.isTransferred) {
      // Пересаженные сессии всегда считаются завершенными
      return 'completed';
    }
    
    const [sh, sm] = booking.startTime.split(':').map(Number);
    if (sh === undefined || sm === undefined) {
      return 'completed';
    }
    
    // Используем сохраненную дату, если она есть, иначе вычисляем относительно текущей даты (для обратной совместимости)
    let startDate: Date;
    if (booking.date) {
      // Используем сохраненную фактическую дату
      const [year, month, day] = booking.date.split('-').map(Number);
      startDate = new Date(year, month - 1, day, sh, sm, 0);
    } else {
      // Обратная совместимость: определяем startDate относительно currentTime (сегодня, вчера или завтра)
      const startDateToday = new Date(currentTime);
      startDateToday.setHours(sh, sm, 0, 0);
      
      const startDateYesterday = new Date(currentTime);
      startDateYesterday.setDate(startDateYesterday.getDate() - 1);
      startDateYesterday.setHours(sh, sm, 0, 0);
      
      const startDateTomorrow = new Date(currentTime);
      startDateTomorrow.setDate(startDateTomorrow.getDate() + 1);
      startDateTomorrow.setHours(sh, sm, 0, 0);
      
      // Выбираем ближайшую дату
      const diffYesterday = Math.abs(currentTime.getTime() - startDateYesterday.getTime());
      const diffToday = Math.abs(currentTime.getTime() - startDateToday.getTime());
      const diffTomorrow = Math.abs(currentTime.getTime() - startDateTomorrow.getTime());
      
      if (diffYesterday <= diffToday && diffYesterday <= diffTomorrow) {
        startDate = startDateYesterday;
      } else if (diffToday <= diffTomorrow) {
        startDate = startDateToday;
      } else {
        startDate = startDateTomorrow;
      }
    }
    
    // Определяем, является ли сессия длительной
    // Длительная = isRetention ИЛИ общая длительность > horizonMinutes
    const totalDuration = getTotalDurationMinutes(booking);
    const isLongSession = booking.isRetention || totalDuration > horizonMinutes;
    
    // Для длительных сессий используем окно удержания для определения статуса
    if (isLongSession) {
      // Сессия началась - вычисляем окно удержания
      const protectedUntil = getProtectedUntil(booking);
      
      // ПЕРВЫЙ ПРИОРИТЕТ: Если protectedUntil в прошлом - сессия завершена (completed)
      // Это главное правило: если бронь закончилась, она считается завершенной, НЕВЗИРАЯ на startDate
      if (currentTime.getTime() >= protectedUntil.getTime()) {
        return 'completed';
      }
      
      // ВТОРОЙ ПРИОРИТЕТ: Если startDate в будущем - сессия будущая (future)
      if (currentTime.getTime() < startDate.getTime()) {
        return 'future';
      }
      
      // ТРЕТИЙ ПРИОРИТЕТ: Если startDate <= currentTime < protectedUntil - сессия текущая (current)
      return 'current';
    }
    
    // Для обычных коротких сессий используем фиксированное время окончания
    if (booking.endTime) {
      const [eh, em] = booking.endTime.split(':').map(Number);
      if (eh === undefined || em === undefined) {
        return 'completed';
      }
      
      let endDate: Date;
      if (booking.date) {
        // Используем сохраненную дату для endTime, учитывая переход через полночь
        const [year, month, day] = booking.date.split('-').map(Number);
        endDate = new Date(year, month - 1, day, eh, em, 0);
        if (endDate.getTime() <= startDate.getTime()) {
          endDate.setDate(endDate.getDate() + 1);
        }
      } else {
        // Для обратной совместимости: если даты нет, вычисляем относительно currentTime
        endDate = new Date(currentTime);
        endDate.setHours(eh, em, 0, 0);
        if (endDate.getTime() <= startDate.getTime()) {
          endDate.setDate(endDate.getDate() + 1);
        }
      }
      
      // Если endDate в прошлом - сессия завершена
      if (currentTime.getTime() >= endDate.getTime()) {
        return 'completed';
      }
      
      // Если startDate в будущем - сессия будущая
      if (currentTime.getTime() < startDate.getTime()) {
        return 'future';
      }
      
      // Если startDate <= currentTime < endDate - сессия текущая
      return 'current';
    }
    
    // Если нет endTime и не retention - считаем завершенной
    return 'completed';
  }, [currentTime, getTotalDurationMinutes, getProtectedUntil, horizonMinutes]);

  // Проверяет пересечение времени новой брони с существующими активными/будущими сессиями на том же ПК
  const checkTimeOverlap = useCallback((newBooking: {
    pcId: string;
    startTime: string;
    endTime?: string;
    date?: string;
    isRetention?: boolean;
  }): { hasOverlap: boolean; conflictingBooking?: Booking } => {
    // Получаем все активные и будущие сессии на том же ПК
    const pcBookings = bookings.filter(b => {
      if (b.pcId !== newBooking.pcId) return false;
      if (b.isCompleted && !b.isTransferred) return false; // Игнорируем завершенные (кроме пересаженных)
      if (b.isTransferred) return false; // Игнорируем пересаженные на старом ПК
      const status = getBookingStatus(b);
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
    if (newBooking.isRetention) {
      // Для retention используем protectedUntil (но это динамическое, поэтому используем большое значение)
      // В реальности нужно будет проверять динамически, но для проверки пересечения используем конец дня
      newEndDate = new Date(newStartDate);
      newEndDate.setHours(23, 59, 59, 999);
    } else if (newBooking.endTime) {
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
      if (existingBooking.isRetention) {
        // Для retention используем protectedUntil
        existingEndDate = getProtectedUntil(existingBooking);
      } else if (existingBooking.endTime) {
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
  
  // Вычисляет динамическое окончание для гибкой брони (удержания) - для обратной совместимости
  const getRetentionEndTime = useCallback((booking: Booking): string => {
    const protectedUntil = getProtectedUntil(booking);
    return `${protectedUntil.getHours().toString().padStart(2, '0')}:${protectedUntil.getMinutes().toString().padStart(2, '0')}`;
  }, [getProtectedUntil]);

  // Проверяет доступность слота с учетом буфера 10 минут
  // Завершенные сессии не влияют на доступность (только просмотр)
  const isSlotAvailable = useCallback((pcId: string, startTs: number, endTs: number) => {
    const pc = pcs.find(p => p.id === pcId);
    
    // Проверяем периоды обслуживания с удержанием
    const pcPeriods = getPcModePeriods(pcId);
    const now = new Date();
    const nowTime = now.getTime();
    
    // Проверяем пересечение с периодами обслуживания и их удержанием
    const intersectsMaintenance = pcPeriods.some(period => {
      if (period.type !== 'maintenance') return false;
      const periodFrom = new Date(period.from);
      const periodTo = new Date(period.to);
      
      // Проверяем пересечение с самим периодом обслуживания
      const intersectsPeriod = startTs < periodTo.getTime() && endTs > periodFrom.getTime();
      if (intersectsPeriod) return true;
      
      // Проверяем удержание для активного периода обслуживания (скользящее окно от текущего времени)
      // Удержание работает только пока период активен, всегда отсчитывается от текущего времени (линия "сейчас")
      const isPeriodActive = nowTime >= periodFrom.getTime() && nowTime < periodTo.getTime();
      
      if (isPeriodActive) {
        // Удержание: от текущего времени (линия "сейчас") до (текущее время + protectionDisableMaintenanceMinutes)
        // Это скользящее окно - всегда отсчитывается от текущего момента, а не от начала/окончания периода
        const retentionEnd = nowTime + protectionDisableMaintenanceMinutes * 60 * 1000;
        // Проверяем пересечение выбранного периода с окном удержания
        const intersectsRetention = startTs < retentionEnd && endTs > nowTime;
        if (intersectsRetention) return true;
      }
      // Если период обслуживания уже закончился - удержание не действует (прошедшее время)
      
      return false;
    });
    
    if (intersectsMaintenance) {
      return false; // Слот недоступен из-за обслуживания или удержания
    }
    
    const pcBookings = getBookingsForPC(pcId);
    
    // Проверяем все текущие длительные сессии (безлимитные и длительные обычные)
    // Для них проверяем только окно удержания, а не весь период сессии
    return !pcBookings.some(b => {
      const status = getBookingStatus(b);
      
      // Завершенные сессии не влияют на доступность
      if (status === 'completed') {
        return false;
      }
      
      // Определяем, является ли сессия длительной
      const totalDuration = getTotalDurationMinutes(b);
      const isLongSession = b.isRetention || totalDuration > horizonMinutes;
      
      if (isLongSession && status === 'current') {
        // Для длительных текущих сессий проверяем только окно удержания
        // Окно удержания: от now до protectedUntil
        const protectedUntil = getProtectedUntil(b);
        const nowTime = now.getTime();
        const protectedUntilTime = protectedUntil.getTime();
        
        // ДИАГНОСТИКА: выводим информацию о расчете удержания (только в режиме разработки)
        if (process.env.NODE_ENV === 'development') {
          const retentionHours = horizonMinutes / 60;
          const retentionMinutesUsed = Math.round((protectedUntilTime - nowTime) / 60000);
          console.log(`[RETENTION DEBUG] PC ${b.pcId}, Booking ${b.id}:`, {
            retentionSettingHours: retentionHours,
            retentionMinutesUsed,
            protectedUntil: protectedUntil.toISOString(),
            now: now.toISOString()
          });
        }
        
        // Проверяем пересечение выбранного периода с окном удержания
        // Окно удержания: [nowTime, protectedUntilTime]
        // Выбранный период: [startTs, endTs]
        // Пересечение: startTs < protectedUntilTime && endTs > nowTime
        // Если выбранный период полностью после окна удержания (startTs >= protectedUntilTime) - разрешаем
        // Если выбранный период полностью до окна удержания (endTs <= nowTime) - разрешаем
        // Только если есть пересечение - блокируем
        const intersectsHold = startTs < protectedUntilTime && endTs > nowTime;
        
        // Если пересекается с окном удержания - блокируем (возвращаем true)
        // Если НЕ пересекается - разрешаем (возвращаем false, сессия не блокирует)
        return intersectsHold;
      }
      
      // Для обычных коротких сессий или будущих сессий проверяем стандартным способом
      const [sh, sm] = b.startTime.split(':').map(Number);
      const bDate = new Date();
      let bStart = new Date(bDate);
      bStart.setHours(sh, sm, 0, 0);
      if (bStart.getTime() < now.getTime()) {
        bStart.setDate(bStart.getDate() + 1);
      }
      const bStartTime = bStart.getTime();
      
      // Для будущих длительных сессий используем их startTime как начало блокировки
      // Для обычных сессий используем endTime
      let endTimeStr = b.endTime || '';
      if (b.actualEndTime) {
        endTimeStr = b.actualEndTime;
      } else if (isLongSession && status === 'future') {
        // Для будущих длительных сессий используем protectedUntil как конец блокировки
        const protectedUntil = getProtectedUntil(b);
        endTimeStr = `${protectedUntil.getHours().toString().padStart(2, '0')}:${protectedUntil.getMinutes().toString().padStart(2, '0')}`;
      }
      
      if (!endTimeStr) return false;
      
      const [eh, em] = endTimeStr.split(':').map(Number);
      let bEnd = new Date(bDate);
      bEnd.setHours(eh, em, 0, 0);
      if (bEnd.getTime() <= bStartTime) {
        bEnd.setDate(bEnd.getDate() + 1);
      }
      const bEndTime = bEnd.getTime();
      
      // Добавляем буфер 10 минут после окончания сессии
      const bEndWithBuffer = bEndTime + (MIN_BUFFER_MINUTES * 60 * 1000);
      
      // Проверяем пересечение с учетом буфера
      return (startTs < bEndWithBuffer && endTs > bStartTime);
    });
  }, [pcs, getBookingsForPC, getBookingStatus, getProtectedUntil, getTotalDurationMinutes, horizonMinutes, now, getPcModePeriods, protectionDisableMaintenanceMinutes]);

  // Определяет причину недоступности устройства
  // Возвращает: 'active_session' | 'retention' | 'future_booking' | 'buffer' | 'club_closed' | 'no_permission' | null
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
      const status = getBookingStatus(b);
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
        status: getBookingStatus(b),
        isRetention: b.isRetention,
        renewals: b.renewals,
        packageName: b.packageName
      })));
      console.log(`[DEBUG PC ${pcId}] Активная бронь:`, activeBooking ? {
        id: activeBooking.id,
        customerName: activeBooking.customerName,
        startTime: activeBooking.startTime,
        endTime: activeBooking.endTime,
        status: getBookingStatus(activeBooking),
        segments: getCardSegments(activeBooking)
      } : null);
    }
    
    if (activeBooking) {
      if (activeBooking.isRetention) {
        return 'retention';
      }
      return 'active_session';
    }
    
    // Проверяем будущие брони
    const futureBooking = pcBookings.find(b => getBookingStatus(b) === 'future');
    if (futureBooking) {
      return 'future_booking';
    }
    
    // Проверяем буфер (последняя завершенная сессия)
    const recentCompleted = pcBookings
      .filter(b => getBookingStatus(b) === 'completed')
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

  const handleMouseDown = (pcId: string, hourData: any, isHalf: boolean) => {
    const pc = pcs.find(p => p.id === pcId);
    const pcIdx = pcs.indexOf(pc!);
    const { isOnline, isRebooting } = getPcOnlineStatus(pcId, pcIdx + 1);
    if (!isOnline || isRebooting) return; 

    const cellTime = new Date(hourData.timestamp);
    if (isHalf) cellTime.setMinutes(30);
    const now = new Date();
    
    // Прошлое: нельзя выбирать или создавать брони
    // Прошлое никогда не влияет на текущую или будущую доступность устройства
    if (cellTime.getTime() < now.getTime()) return;

    // Проверяем, попадает ли время ячейки в период обслуживания
    const periods = getPcModePeriods(pcId);
    const isInMaintenance = periods.some(period => {
      if (period.type !== 'maintenance') return false;
      const periodFrom = new Date(period.from);
      const periodTo = new Date(period.to);
      // Проверяем, пересекается ли ячейка с периодом обслуживания
      // Ячейка начинается в cellTime и заканчивается через 30 минут
      const cellEndTime = new Date(cellTime.getTime() + 30 * 60 * 1000);
      return cellTime.getTime() < periodTo.getTime() && cellEndTime.getTime() > periodFrom.getTime();
    });
    
    if (isInMaintenance) return; // Не разрешаем выделение в период обслуживания

    if (openMenuId) setOpenMenuId(null);
    setIsDragging(true);
    setSelectionStart({ pcId, hour: hourData.hour, isHalf, date: hourData.fullDate.toISOString().split('T')[0], timestamp: cellTime.getTime() });
    setSelectionEnd({ pcId, hour: hourData.hour, isHalf, timestamp: cellTime.getTime() });
  };

  const handleMouseEnter = (pcId: string, hourData: any, isHalf: boolean) => {
    if (isDragging && selectionStart && selectionStart.pcId === pcId) {
      const cellTime = new Date(hourData.timestamp);
      if (isHalf) cellTime.setMinutes(30);
      setSelectionEnd({ pcId, hour: hourData.hour, isHalf, timestamp: cellTime.getTime() });
    }
  };

  const handleMouseUp = () => {
    if (isDragging && selectionStart && selectionEnd) {
      const now = new Date();
      const rawStart = Math.min(selectionStart.timestamp, selectionEnd.timestamp);
      const rawEnd = Math.max(selectionStart.timestamp, selectionEnd.timestamp) + 1800000;
      const startTs = Math.max(rawStart, now.getTime());
      
      if (isSlotAvailable(selectionStart.pcId, startTs, rawEnd)) {
        const startD = new Date(startTs);
        const endD = new Date(rawEnd);
        const duration = Math.round((rawEnd - startTs) / 60000);
        
        setSelectedCell({
          pcId: selectionStart.pcId,
          startTime: `${startD.getHours().toString().padStart(2,'0')}:${startD.getMinutes().toString().padStart(2,'0')}`,
          endTime: `${endD.getHours().toString().padStart(2,'0')}:${endD.getMinutes().toString().padStart(2,'0')}`,
          date: startD.toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric' }),
          durationMinutes: duration > 0 ? duration : 30
        });
        setIsModalOpen(true);
      }
    }
    setIsDragging(false);
    setSelectionStart(null);
    setSelectionEnd(null);
  };

  useEffect(() => {
    window.addEventListener('mouseup', handleMouseUp);
    const closeMenu = (e: MouseEvent) => {
      if (!(e.target as HTMLElement).closest('.gear-menu-container')) {
        setOpenMenuId(null);
      }
    };
    window.addEventListener('click', closeMenu);
    return () => {
      window.removeEventListener('mouseup', handleMouseUp);
      window.removeEventListener('click', closeMenu);
    };
  }, [isDragging, selectionStart, selectionEnd]);

  const isCellSelected = (pcId: string, hour: number, isHalf: boolean, timestamp: number) => {
    if (!selectionStart || !selectionEnd || selectionStart.pcId !== pcId) return false;
    const currentTs = timestamp + (isHalf ? 1800000 : 0);
    const minTs = Math.min(selectionStart.timestamp, selectionEnd.timestamp);
    const maxTs = Math.max(selectionStart.timestamp, selectionEnd.timestamp);
    return currentTs >= minTs && currentTs <= maxTs;
  };

  const zones: { name: ZoneType; label: string }[] = [
    { name: 'VIP', label: 'VIP LOUNGE' },
    { name: 'Normal', label: 'ОСНОВНОЙ ЗАЛ' },
    { name: 'Bootcamp', label: 'BOOTCAMP' }
  ];
  
  // Функция для определения статуса ПК для фильтрации
  const getPcStatusForFilter = useCallback((pc: PC, pcNumber: number, isOccupied: boolean, activeMode: PcModePeriod | null, isRebooting: boolean, isOnline: boolean): string => {
    if (isRebooting) return 'Перезагрузка';
    if (!isOnline) return 'Отключен';
    if (activeMode) {
      return activeMode.type === 'maintenance' ? 'Обслуживание' : 'Резерв';
    }
    if (isOccupied) return 'Занят';
    return 'Свободен';
  }, []);
  
  const getPositionForBooking = (booking: Booking) => {
    const [h, m] = booking.startTime.split(':').map(Number);
    const startPos = ((24 + h) * 120) + (m * 2);
    
    // Для безлимита используем динамическое окончание
    let endTime = booking.endTime;
    if (booking.isRetention) {
      const now = new Date();
      const [sh, sm] = booking.startTime.split(':').map(Number);
      const startDate = new Date();
      startDate.setHours(sh, sm, 0, 0);
      if (now.getTime() >= startDate.getTime()) {
        endTime = getRetentionEndTime(booking);
      }
    }
    
    const [eh, em] = endTime.split(':').map(Number);
    let dur = (eh * 60 + em) - (h * 60 + m);
    if (dur <= 0) dur += 1440; 
    // Ограничиваем безлимит до горизонта удержания (для визуального отображения)
    if (booking.isRetention) {
      dur = Math.min(dur, horizonMinutes);
    }
    return { left: `${startPos}px`, width: `${dur * 2}px` };
  };

  const getSecondsUntilNextBooking = (pcId: string) => {
    const pcBookings = getBookingsForPC(pcId);
    
    // Находим все будущие брони (не завершенные, не пересаженные)
    const futureBookings = pcBookings
      .map(b => {
        // Пропускаем завершенные и пересаженные брони
        if (b.isCompleted || b.isTransferred) return null;
        
        const status = getBookingStatus(b);
        if (status !== 'future') return null;
        
        // Вычисляем дату начала брони
        const [sh, sm] = b.startTime.split(':').map(Number);
        let startDate: Date;
        
        if (b.date) {
          // Используем сохраненную фактическую дату
          const [year, month, day] = b.date.split('-').map(Number);
          startDate = new Date(year, month - 1, day, sh, sm, 0);
        } else {
          // Обратная совместимость: определяем startDate относительно currentTime
          const startDateToday = new Date(currentTime);
          startDateToday.setHours(sh, sm, 0, 0);
          
          const startDateTomorrow = new Date(currentTime);
          startDateTomorrow.setDate(startDateTomorrow.getDate() + 1);
          startDateTomorrow.setHours(sh, sm, 0, 0);
          
          // Выбираем ближайшую будущую дату
          if (startDateToday.getTime() > currentTime.getTime()) {
            startDate = startDateToday;
          } else {
            startDate = startDateTomorrow;
          }
        }
        
        return { booking: b, startDate };
      })
      .filter((item): item is { booking: Booking; startDate: Date } => item !== null)
      .filter(item => item.startDate.getTime() > currentTime.getTime())
      .sort((a, b) => a.startDate.getTime() - b.startDate.getTime());
    
    if (futureBookings.length === 0) return null;
    
    const nextBooking = futureBookings[0];
    const secondsUntil = Math.floor((nextBooking.startDate.getTime() - currentTime.getTime()) / 1000);
    
    // Показываем таймер только если до следующей брони в пределах порога для "Свободен на"
    const thresholdSeconds = freeStatusThresholdMinutes * 60;
    return secondsUntil > 0 && secondsUntil <= thresholdSeconds ? secondsUntil : null;
  };

  // Получает ближайший будущий период обслуживания или резерва для ПК
  const getSecondsUntilNextPcModePeriod = (pcId: string): number | null => {
    const now = currentTime.getTime();
    const periods = getPcModePeriods(pcId);
    
    // Находим все будущие периоды
    const futurePeriods = periods
      .map(period => {
        const from = new Date(period.from).getTime();
        return { period, from };
      })
      .filter(({ from }) => from > now)
      .sort((a, b) => a.from - b.from);
    
    if (futurePeriods.length === 0) return null;
    
    // Возвращаем время до ближайшего периода в секундах
    const secondsUntil = Math.floor((futurePeriods[0].from - now) / 1000);
    const thresholdSeconds = freeStatusThresholdMinutes * 60;
    // Показываем таймер только если до периода в пределах порога для "Свободен на"
    return secondsUntil <= thresholdSeconds ? secondsUntil : null;
  };

  // Вычисляет позицию времени в пикселях относительно baseDate (2px на минуту)
  // Если booking.date указан, использует его для вычисления позиции
  // Если booking не указан, использует текущую дату (для nowStr, protectedUntilStr и т.д.)
  const getTimePosition = (timeStr: string, booking?: Booking, dateOverride?: Date): number => {
    if (!timeStr) return 0;
    const [h, m] = timeStr.split(':').map(Number);
    if (h === undefined || m === undefined) return 0;
    
    // Определяем дату для вычисления позиции
    let targetDate: Date;
    if (dateOverride) {
      // Явно указанная дата (например, для currentTime)
      targetDate = new Date(dateOverride);
      targetDate.setHours(h, m, 0, 0);
    } else if (booking?.date) {
      // Используем сохраненную дату сессии
      const [year, month, day] = booking.date.split('-').map(Number);
      targetDate = new Date(year, month - 1, day, h, m, 0);
    } else {
      // Для обратной совместимости: используем текущую дату (для nowStr, protectedUntilStr)
      targetDate = new Date(currentTime);
      targetDate.setHours(h, m, 0, 0);
      // Если время в прошлом (раньше текущего времени), значит это вчера
      if (targetDate.getTime() < currentTime.getTime() - 12 * 60 * 60 * 1000) {
        targetDate.setDate(targetDate.getDate() + 1);
      }
    }
    
    // Вычисляем разницу в миллисекундах от baseDate
    const diffMs = targetDate.getTime() - baseDate.getTime();
    const diffHours = diffMs / (1000 * 60 * 60);
    
    // Конвертируем в пиксели: 120px на час, 2px на минуту
    return diffHours * 120;
  };

  // Вычисляет общую длительность сессии с учетом продлений

  // Типы сегментов карточки
  type SegmentType = 'base' | 'extension' | 'played' | 'hold' | 'transfer';

  interface CardSegment {
    type: SegmentType;
    startTime: string;
    endTime: string;
    left: number; // Позиция относительно начала карточки в px
    width: number; // Ширина в px
    packageName?: string;
    transferPcId?: string; // ID ПК для пересадки (для сегментов типа 'transfer')
    isTransferStart?: boolean; // Начало пересадки (true) или конец (false)
  }

  // Вычисляет сегменты для карточки
  const getCardSegments = (booking: Booking): { segments: CardSegment[], cardStart: number, cardWidth: number } => {
    if (!booking || !booking.startTime) {
      return { segments: [], cardStart: 0, cardWidth: 0 };
    }

    const segments: CardSegment[] = [];
    const cardStart = getTimePosition(booking.startTime, booking);
    
    // Отладка для ПК 3 и 4
    if (booking.pcId === 'pc-n-3' || booking.pcId === 'pc-n-4') {
      console.log(`[DEBUG getCardSegments PC ${booking.pcId}] Booking:`, {
        id: booking.id,
        customerName: booking.customerName,
        startTime: booking.startTime,
        endTime: booking.endTime,
        isRetention: booking.isRetention,
        renewals: booking.renewals,
        packageName: booking.packageName,
        status: getBookingStatus(booking)
      });
    }
    
    // Для retention/безлимита: played + hold
    if (booking.isRetention) {
      const bookingStatus = getBookingStatus(booking);
      const protectedUntil = getProtectedUntil(booking);
      const protectedUntilStr = `${protectedUntil.getHours().toString().padStart(2, '0')}:${protectedUntil.getMinutes().toString().padStart(2, '0')}`;
      const nowStr = `${currentTime.getHours().toString().padStart(2, '0')}:${currentTime.getMinutes().toString().padStart(2, '0')}`;
      
      if (bookingStatus === 'current') {
        // Активная retention: played + hold
        // played: от start до currentTime (если start < currentTime)
        const playedStart = getTimePosition(booking.startTime, booking);
        const playedEnd = getTimePosition(nowStr, undefined, currentTime);
        const playedWidth = Math.max(0, playedEnd - playedStart);
        
        if (playedWidth > 0) {
          segments.push({
            type: 'played',
            startTime: booking.startTime,
            endTime: nowStr,
            left: 0,
            width: playedWidth,
            packageName: booking.packageName
          });
        }
        
        // hold: от currentTime до protectedUntil (ОБЯЗАТЕЛЕН для current retention)
        // Проверяем, что protectedUntil > currentTime
        const protectedUntilTime = protectedUntil.getTime();
        const nowTime = currentTime.getTime();
        
        if (protectedUntilTime <= nowTime) {
          console.warn(`[Retention Hold] protectedUntil (${protectedUntilStr}) <= now (${nowStr}) for booking ${booking.id}`);
        }
        
        const holdStartPos = playedEnd;
        const holdEndPos = getTimePosition(protectedUntilStr, undefined, protectedUntil);
        let holdWidth = Math.max(0, holdEndPos - holdStartPos);
        
        // Если protectedUntil находится в следующем дне, вычисляем ширину через разницу времени
        if (holdWidth === 0 && protectedUntilTime > nowTime) {
          const holdDurationMs = protectedUntilTime - nowTime;
          const holdDurationMinutes = Math.floor(holdDurationMs / 60000);
          // Конвертируем минуты в пиксели: 1 минута = 2px (120px на час)
          holdWidth = holdDurationMinutes * 2;
        }
        
        // Минимальная видимая ширина для hold (fallback)
        const MIN_HOLD_WIDTH = 20; // 20px = 10 минут визуально
        if (holdWidth === 0 && protectedUntilTime > nowTime) {
          // Если ширина все еще 0, но protectedUntil > now, используем минимальную ширину
          holdWidth = MIN_HOLD_WIDTH;
          console.warn(`[Retention Hold] holdWidth was 0, using fallback ${MIN_HOLD_WIDTH}px for booking ${booking.id}`);
        }
        
        // Всегда добавляем hold для current retention, если protectedUntil > now
        if (protectedUntilTime > nowTime) {
            segments.push({
              type: 'hold',
            startTime: nowStr,
            endTime: protectedUntilStr,
              left: playedWidth,
              width: holdWidth,
            packageName: booking.packageName
          });
        } else {
          console.warn(`[Retention Hold] hold NOT added for booking ${booking.id}: protectedUntil (${protectedUntilStr}) <= now (${nowStr})`);
        }
        
        // Вычисляем ширину карточки: от start до protectedUntil (или до конца hold)
        const cardEndPos = Math.max(holdEndPos, playedEnd + holdWidth);
        const cardWidth = Math.max(cardEndPos - playedStart, playedWidth + holdWidth, MIN_HOLD_WIDTH);
        
        // Проверка: если retention current, но hold не добавлен - это ошибка
        const hasHold = segments.some(s => s.type === 'hold');
        if (!hasHold) {
          console.warn(`[Retention Hold] ERROR: current retention booking ${booking.id} has no hold segment! segments:`, segments);
        }
        
        return { segments, cardStart, cardWidth };
      } else if (bookingStatus === 'future') {
        // Будущая retention: только hold от start до protectedUntil
        const holdStart = getTimePosition(booking.startTime, booking);
        const holdEnd = getTimePosition(protectedUntilStr, undefined, protectedUntil);
        const holdWidth = Math.max(0, holdEnd - holdStart);
        
        if (holdWidth > 0) {
          segments.push({
            type: 'hold',
            startTime: booking.startTime,
            endTime: protectedUntilStr,
            left: 0,
            width: holdWidth,
            packageName: booking.packageName
          });
        }
        
        const cardWidth = holdWidth;
        return { segments, cardStart, cardWidth };
      } else {
        // Завершенная retention: только played
        const playedStart = getTimePosition(booking.startTime, booking);
        const playedEnd = getTimePosition(protectedUntilStr, undefined, protectedUntil);
        const playedWidth = Math.max(0, playedEnd - playedStart);
        
        if (playedWidth > 0) {
          segments.push({
            type: 'played',
            startTime: booking.startTime,
            endTime: protectedUntilStr,
            left: 0,
            width: playedWidth,
            packageName: booking.packageName
          });
        }
        
        const cardWidth = playedWidth;
        return { segments, cardStart, cardWidth };
      }
    }
    
    // Для обычных сессий: base + extension (если есть продления)
    const totalDuration = getTotalDurationMinutes(booking);
    const bookingStatus = getBookingStatus(booking);
    const nowStr = `${currentTime.getHours().toString().padStart(2, '0')}:${currentTime.getMinutes().toString().padStart(2, '0')}`;
    
    // Вычисляем остаток времени для определения режима
    let remainingMinutes = 0;
    if (bookingStatus === 'current' && booking.endTime) {
      remainingMinutes = getDurationMinutes(nowStr, booking.endTime);
    }
    
    // Определяем, нужно ли показывать played/hold
    // Для длинных сессий (остаток/общая длительность > horizonMinutes) показываем played/hold
    // Для безлимита всегда показываем played/hold
    const shouldShowPlayedHold = booking.isRetention || totalDuration > horizonMinutes || (bookingStatus === 'current' && remainingMinutes > horizonMinutes);
    
    let currentStart = booking.startTime;
    let currentLeft = 0;
    
    // Определяем конец базового периода
    // ВАЖНО: Base сегмент ОБЯЗАТЕЛЕН для всех сессий - продления не могут существовать без основной сессии
    let baseEndTime = booking.endTime || '';
        if (booking.renewals && booking.renewals.length > 0) {
      // Если есть продления, baseEndTime = начало первого продления
      baseEndTime = booking.renewals[0].startTime;
    }
    
    // Создаем base сегмент ВСЕГДА, если есть baseEndTime или endTime
    if (baseEndTime) {
      let baseWidth = getDurationMinutes(currentStart, baseEndTime) * 2;
      
      // Если baseWidth = 0 (baseEndTime = startTime) и есть endTime - используем endTime
      if (baseWidth === 0 && booking.endTime) {
        const totalWidth = getDurationMinutes(currentStart, booking.endTime) * 2;
        if (totalWidth > 0) {
          baseEndTime = booking.endTime;
          baseWidth = totalWidth;
        }
      }
      
      // ВАЖНО: Если baseWidth = 0, но есть renewals - это ошибка данных (продления начинаются сразу)
      // Если baseWidth = 0 и есть endTime - используем endTime для создания base сегмента
      // Это гарантирует, что base сегмент всегда создается для сессий с endTime
      if (baseWidth === 0 && booking.endTime) {
        // Используем endTime для создания base сегмента, даже если есть renewals
        // Это предотвращает ситуацию, когда продления начинаются сразу, но base сегмент не создается
        baseEndTime = booking.endTime;
        baseWidth = getDurationMinutes(currentStart, booking.endTime) * 2;
      }
      
      // Создаем base сегмент только если baseWidth > 0
      // Если baseWidth = 0 даже после использования endTime, но статус current - создаем минимальный base сегмент
        if (baseWidth > 0) {
          segments.push({
            type: 'base',
          startTime: currentStart,
            endTime: baseEndTime,
          left: currentLeft,
            width: baseWidth,
          packageName: booking.packageName
        });
        currentLeft += baseWidth;
        currentStart = baseEndTime;
      } else if (bookingStatus === 'current') {
        // Если baseWidth = 0, но статус current - создаем минимальный base сегмент для отображения карточки
        // Это предотвращает ситуацию, когда статус current, но карточка не отображается
        const minWidth = 40; // 40px = 20 минут
        segments.push({
          type: 'base',
          startTime: currentStart,
          endTime: baseEndTime || currentStart,
          left: currentLeft,
          width: minWidth,
          packageName: booking.packageName
        });
        currentLeft += minWidth;
        currentStart = baseEndTime || currentStart;
      }
    } else if (booking.endTime) {
      // Если нет renewals, но есть endTime - создаем base сегмент
      const baseWidth = getDurationMinutes(currentStart, booking.endTime) * 2;
      if (baseWidth > 0) {
        segments.push({
          type: 'base',
          startTime: currentStart,
          endTime: booking.endTime,
          left: currentLeft,
          width: baseWidth,
          packageName: booking.packageName
        });
        currentLeft += baseWidth;
        currentStart = booking.endTime;
      }
            } else {
      // Если нет baseEndTime и нет endTime - создаем минимальный base сегмент для текущих сессий
      // Это предотвращает ситуацию, когда статус current, но карточка не отображается
      if (bookingStatus === 'current') {
        const nowStr = `${currentTime.getHours().toString().padStart(2, '0')}:${currentTime.getMinutes().toString().padStart(2, '0')}`;
        const minEndTime = nowStr;
        const minWidth = getDurationMinutes(currentStart, minEndTime) * 2;
        if (minWidth > 0) {
          segments.push({
            type: 'base',
            startTime: currentStart,
            endTime: minEndTime,
            left: currentLeft,
            width: minWidth,
            packageName: booking.packageName
          });
          currentLeft += minWidth;
          currentStart = minEndTime;
        } else {
          // Если minWidth = 0, создаем минимальный base сегмент
          segments.push({
            type: 'base',
            startTime: currentStart,
            endTime: minEndTime,
            left: currentLeft,
            width: 40, // 40px = 20 минут
            packageName: booking.packageName
          });
          currentLeft += 40;
          currentStart = minEndTime;
        }
      }
    }
    
    // Extension сегменты (продления) - только если base сегмент существует
    // Продления не могут существовать без основной сессии
    const hasBaseSegment = segments.some(s => s.type === 'base');
    if (hasBaseSegment && booking.renewals && booking.renewals.length > 0) {
      booking.renewals.forEach((renewal, idx) => {
        const renewalEnd = booking.renewals?.[idx + 1]?.startTime || booking.endTime || '';
        if (renewalEnd) {
          const extensionWidth = getDurationMinutes(renewal.startTime, renewalEnd) * 2;
          if (extensionWidth > 0) {
            const segmentLeft = getTimePosition(renewal.startTime, booking) - cardStart;
              segments.push({
                type: 'extension',
              startTime: renewal.startTime,
              endTime: renewalEnd,
              left: segmentLeft,
              width: extensionWidth,
              packageName: renewal.packageName
            });
          }
        }
      });
    }
    
    // Если нужно показать played/hold для длинных сессий
    if (shouldShowPlayedHold && bookingStatus === 'current') {
      // Для длинных сессий используем скользящее удержание от now
      const protectedUntil = getProtectedUntil(booking);
      const protectedUntilStr = `${protectedUntil.getHours().toString().padStart(2, '0')}:${protectedUntil.getMinutes().toString().padStart(2, '0')}`;
      
      // played: от start до now (перекрывает base/extension)
      const playedStart = getTimePosition(booking.startTime, booking);
      const playedEnd = getTimePosition(nowStr, undefined, currentTime);
      const playedWidth = Math.max(0, playedEnd - playedStart);
      
      if (playedWidth > 0) {
      segments.push({
          type: 'played',
        startTime: booking.startTime,
          endTime: nowStr,
          left: 0,
          width: playedWidth,
          packageName: booking.packageName
        });
      }
      
      // hold: от now до protectedUntil (скользящее удержание)
      // Для не-безлимита: если остаток <= horizonMinutes, hold ограничивается реальным endTime
      const holdStart = playedEnd;
      let holdEndTime = protectedUntilStr;
      
      if (!booking.isRetention && booking.endTime) {
        // Для обычных длинных сессий: если остаток <= horizonMinutes, ограничиваем hold реальным endTime
        if (remainingMinutes > 0 && remainingMinutes <= horizonMinutes) {
          // Режим "обычный" - hold ограничен реальным endTime, но не может быть больше protectedUntil
          const realEndPos = getTimePosition(booking.endTime, booking);
          const protectedUntilPos = getTimePosition(protectedUntilStr, undefined, protectedUntil);
          holdEndTime = realEndPos <= protectedUntilPos ? booking.endTime : protectedUntilStr;
        }
      }
      
      const holdEnd = getTimePosition(holdEndTime, booking.endTime ? booking : undefined, holdEndTime === protectedUntilStr ? protectedUntil : undefined);
      let holdWidth = Math.max(0, holdEnd - holdStart);
      
      // Минимальная видимая ширина для hold (fallback)
      const MIN_HOLD_WIDTH = 20; // 20px = 10 минут визуально
      if (holdWidth === 0 && protectedUntil.getTime() > currentTime.getTime()) {
        holdWidth = MIN_HOLD_WIDTH;
      }
      
      // Всегда добавляем hold для длинных сессий, если protectedUntil > currentTime
      if (protectedUntil.getTime() > currentTime.getTime()) {
        segments.push({
          type: 'hold',
          startTime: nowStr,
          endTime: holdEndTime,
          left: playedWidth,
          width: holdWidth,
          packageName: booking.packageName
        });
      }
    }
    
    // Добавляем элементы пересадки ПЕРЕД вычислением ширины карточки, чтобы они учитывались
    // Пересадка на новом ПК: начинается специальным элементом
    if (booking.transferFromPcId) {
      // ВАЖНО: Transfer сегмент не должен влиять на позиционирование других сегментов
      // Он отображается отдельно как значок, а не как часть временной линии
      // Поэтому НЕ сдвигаем сегменты, transfer сегмент не добавляем в массив segments
      // Значок пересадки будет отображаться отдельно в JSX
    }
    
    // Пересадка на старом ПК: обрывается специальным элементом
    // ВАЖНО: Transfer сегмент не должен влиять на ширину карточки
    // Он отображается отдельно как значок в конце карточки
    // Поэтому НЕ добавляем transfer сегмент в массив segments
    // Значок пересадки будет отображаться отдельно в JSX
    
    // Вычисляем ширину карточки с учетом всех сегментов (включая элементы пересадки)
    // Вычисляем ширину карточки на основе реальных сегментов (исключая transfer)
    // Transfer сегменты не влияют на ширину, так как они отображаются отдельно как значки
    let cardEnd = cardStart;
    const nonTransferSegments = segments.filter(s => s.type !== 'transfer');
    
    if (nonTransferSegments.length > 0) {
      // Находим максимальную правую границу всех сегментов (без transfer)
      const maxSegmentEnd = Math.max(...nonTransferSegments.map(s => s.left + s.width));
      cardEnd = cardStart + maxSegmentEnd;
    } else if (booking.endTime) {
      // Если сегментов нет, используем endTime
      cardEnd = getTimePosition(booking.endTime, booking);
    } else if (bookingStatus === 'current') {
      // Если нет сегментов и нет endTime, но статус current - создаем минимальную карточку
      const nowStr = `${currentTime.getHours().toString().padStart(2, '0')}:${currentTime.getMinutes().toString().padStart(2, '0')}`;
      cardEnd = getTimePosition(nowStr, undefined, currentTime);
      // Минимальная ширина для текущей сессии
      if (cardEnd <= cardStart) {
        cardEnd = cardStart + 60; // Минимальная ширина 60px
      }
    }
    
    // ВАЖНО: Убеждаемся, что карточка достаточно широкая для отображения таймера и значка пересадки
    // Для пересаженных сессий на старом ПК добавляем дополнительное пространство справа (для значка пересадки)
    const minCardWidth = booking.isTransferred && booking.transferToPcId ? 80 : 60;
    const cardWidth = Math.max(cardEnd - cardStart, minCardWidth);
    
    // Отладка для ПК 3 и 4
    if (booking.pcId === 'pc-n-3' || booking.pcId === 'pc-n-4') {
      console.log(`[DEBUG getCardSegments PC ${booking.pcId}] Result:`, {
        segments: segments.map(s => ({ type: s.type, startTime: s.startTime, endTime: s.endTime, width: s.width, left: s.left })),
        cardStart,
        cardWidth,
        cardEnd,
        bookingStatus
      });
    }
    
    return { segments, cardStart, cardWidth };
  };
  
  // Мемоизированные данные для каждого ПК (вычисляются один раз)
  // Должно быть создано перед getAvailableStatuses и getAvailableLockStates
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
        const status = getBookingStatus(b);
        if (status !== 'current') continue;
        const { cardWidth, segments } = getCardSegments(b);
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
        effectiveIsLocked = true;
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
  }, [pcs, getPcOnlineStatus, getBookingsForPC, getBookingStatus, getCardSegments, getActivePcMode, currentTime]);

  // Функции для определения доступных вариантов в фильтрах
  const getAvailableZones = useMemo(() => {
    const availableZones = new Set<ZoneType>();
    pcs.forEach(pc => {
      availableZones.add(pc.zone);
    });
    return Array.from(availableZones);
  }, [pcs]);

  const getAvailableStatuses = useMemo(() => {
    const availableStatuses = new Set<string>();
    pcs.forEach(pc => {
      const data = pcDataMap.get(pc.id);
      if (!data) return;
      const pcStatus = getPcStatusForFilter(pc, data.pcNumber, data.isOccupied, data.activeMode, data.isRebooting, data.isOnline);
      availableStatuses.add(pcStatus);
    });
    return Array.from(availableStatuses);
  }, [pcs, pcDataMap, getPcStatusForFilter]);

  const getAvailableLockStates = useMemo(() => {
    const availableLockStates = new Set<boolean>();
    pcs.forEach(pc => {
      const data = pcDataMap.get(pc.id);
      if (!data) return;
      availableLockStates.add(data.effectiveIsLocked);
    });
    return Array.from(availableLockStates);
  }, [pcs, pcDataMap]);

  const getAvailableProtectionStates = useMemo(() => {
    const availableProtectionStates = new Set<boolean>();
    pcs.forEach(pc => {
      availableProtectionStates.add(pc.isProtected);
    });
    return Array.from(availableProtectionStates);
  }, [pcs]);

  // Функция фильтрации ПК (определена после getAvailable* переменных)
  const filterPc = useCallback((pc: PC, pcNumber: number, isOccupied: boolean, activeMode: PcModePeriod | null, isRebooting: boolean, isOnline: boolean, effectiveIsLocked: boolean): boolean => {
    // Фильтр по зонам
    // Пустой массив = все выбрано (показать все) - фильтр не применяется
    // Массив со всеми зонами = все выбраны (показать все) - фильтр не применяется
    // Иначе - показываем только выбранные зоны
    if (filterZones.length > 0) {
      const allZonesSelected = filterZones.length === getAvailableZones.length && 
        getAvailableZones.every(z => filterZones.includes(z));
      if (!allZonesSelected && !filterZones.includes(pc.zone)) {
        return false;
      }
    }
    
    // Фильтр по статусам
    // Пустой массив = все выбрано (показать все) - фильтр не применяется
    // Массив со всеми статусами = все выбраны (показать все) - фильтр не применяется
    // Иначе - показываем только выбранные статусы
    if (filterStatuses.length > 0) {
      const allStatusesSelected = filterStatuses.length === getAvailableStatuses.length && 
        getAvailableStatuses.every(s => filterStatuses.includes(s));
      if (!allStatusesSelected) {
        const pcStatus = getPcStatusForFilter(pc, pcNumber, isOccupied, activeMode, isRebooting, isOnline);
        if (!filterStatuses.includes(pcStatus)) {
          return false;
        }
      }
    }
    
    // Фильтр по состоянию замочка
    // Пустой массив = все выбрано (показать все) - фильтр не применяется
    // Массив со всеми состояниями = все выбраны (показать все) - фильтр не применяется
    // Иначе - показываем только выбранные состояния
    if (filterLockStates.length > 0) {
      const allLockStatesSelected = filterLockStates.length === getAvailableLockStates.length && 
        getAvailableLockStates.every(s => filterLockStates.includes(s));
      if (!allLockStatesSelected && !filterLockStates.includes(effectiveIsLocked)) {
        return false;
      }
    }
    
    // Фильтр по состоянию защиты
    // Пустой массив = все выбрано (показать все) - фильтр не применяется
    // Массив со всеми состояниями = все выбраны (показать все) - фильтр не применяется
    // Иначе - показываем только выбранные состояния
    if (filterProtectionStates.length > 0) {
      const allProtectionStatesSelected = filterProtectionStates.length === getAvailableProtectionStates.length && 
        getAvailableProtectionStates.every(s => filterProtectionStates.includes(s));
      if (!allProtectionStatesSelected && !filterProtectionStates.includes(pc.isProtected)) {
        return false;
      }
    }
    
    return true;
  }, [filterZones, filterStatuses, filterLockStates, filterProtectionStates, getPcStatusForFilter, getAvailableZones, getAvailableStatuses, getAvailableLockStates, getAvailableProtectionStates]);

  // Refs для кнопок фильтров для расчета позиции выпадающих списков
  const filterButtonRefs = useRef<{ [key: string]: HTMLButtonElement | null }>({});

  // Мемоизированные отфильтрованные ПК по зонам
  const filteredPcsByZone = useMemo(() => {
    const result = new Map<ZoneType, PC[]>();
    
    zones.forEach(zone => {
      const filtered = pcs
        .filter(p => p.zone === zone.name)
        .filter(pc => {
          const data = pcDataMap.get(pc.id);
          if (!data) return false;
          return filterPc(
            pc,
            data.pcNumber,
            data.isOccupied,
            data.activeMode,
            data.isRebooting,
            data.isOnline,
            data.effectiveIsLocked
          );
        });
      result.set(zone.name, filtered);
    });
    
    return result;
  }, [pcs, zones, pcDataMap, filterPc]);

  // Вспомогательная функция для проверки фильтра ПК (используется для счетчика)
  const checkPcFilter = useCallback((pc: PC): boolean => {
    const data = pcDataMap.get(pc.id);
    if (!data) return false;
    return filterPc(
      pc,
      data.pcNumber,
      data.isOccupied,
      data.activeMode,
      data.isRebooting,
      data.isOnline,
      data.effectiveIsLocked
    );
  }, [pcDataMap, filterPc]);

  const openQuickBooking = (pcId: string) => {
    const pc = pcs.find(p => p.id === pcId);
    
    setSelectedCell({
      pcId,
      startTime: `${currentTime.getHours().toString().padStart(2,'0')}:${currentTime.getMinutes().toString().padStart(2,'0')}`,
      date: currentTime.toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric' }),
      durationMinutes: 60
    });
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
      
      // Для V11 (pc-v-1) всегда возвращаем ошибку
      const pc = pcs.find(p => p.id === confirmAction.pcId);
      if (pc && pc.name === 'V11') {
        throw new Error('Не удалось выполнить операцию. Устройство не отвечает.');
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
                // При переключении на "Центр управления" сбрасываем дату на текущую, чтобы показать ситуацию "сейчас"
                if (tab === 'Центр управления') {
                  const today = new Date().toISOString().split('T')[0];
                  setCurrentDate(today);
                  scrollToDate(today);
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
            
            {/* Иконка Архива */}
            <button className="w-10 h-10 flex items-center justify-center text-red-500 hover:bg-red-50 rounded-xl transition-colors border border-gray-200">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4" />
              </svg>
            </button>
            
            {/* Кнопка бронирования - справа */}
            <div className="flex-1"></div>
            <button 
              onClick={() => setIsModalOpen(true)}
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

      <div className="flex-1 flex flex-col min-h-0 border-t border-gray-100 overflow-hidden">
        <div className="flex shrink-0 border-b border-gray-200 bg-white z-[60]">
           <div className="w-[480px] border-r border-gray-200 bg-white shrink-0 z-[70] overflow-y-auto" style={{ overflowX: 'visible' }}>
             {/* Иконка Архива и Фильтры */}
             <div className="px-4 py-3 border-b border-gray-200 flex items-center justify-between gap-3">
               {/* Фильтры */}
               <div className="flex-1 filter-dropdown-container" style={{ overflow: 'visible' }}>
               <div className="relative flex-shrink-0">
                 <button
                   ref={(el) => { filterButtonRefs.current['filters'] = el; }}
                   onClick={(e) => {
                     e.stopPropagation();
                     setIsFiltersMenuOpen(!isFiltersMenuOpen);
                   }}
                   className="flex items-center justify-between px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg hover:bg-gray-100 transition-colors whitespace-nowrap"
                 >
                   <span className="text-[11px] font-semibold text-gray-700">
                     Фильтры
                     {(filterZones.length > 0 || filterStatuses.length > 0 || filterLockStates.length > 0 || filterProtectionStates.length > 0) && (
                       <span className="ml-1 text-blue-600">
                         ({[filterZones.length, filterStatuses.length, filterLockStates.length, filterProtectionStates.length].filter(c => c > 0).length})
                       </span>
                     )}
                   </span>
                   <svg className={`w-4 h-4 text-gray-500 transition-transform ${isFiltersMenuOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                     <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                   </svg>
                 </button>
                 {isFiltersMenuOpen && (() => {
                   const buttonRect = filterButtonRefs.current['filters']?.getBoundingClientRect();
                   return buttonRect ? (
                     <div 
                       onClick={(e) => e.stopPropagation()}
                       className="filters-menu fixed bg-white border border-gray-200 rounded-lg shadow-lg z-[100] min-w-[280px] max-w-[400px] max-h-[80vh] overflow-y-auto"
                       style={{
                         top: `${buttonRect.bottom + 4}px`,
                         left: `${buttonRect.left}px`
                       }}
                     >
                      {/* Фильтр по зонам */}
                      <div className="px-4 py-3 border-b border-gray-100">
                        <div className="flex items-center justify-between mb-2">
                          <div className="text-[12px] font-bold text-gray-700">Зоны</div>
                          <button
                            onClick={() => {
                              // Пустой массив или массив со всеми элементами = все выбрано
                              const allSelected = filterZones.length === 0 || 
                                (filterZones.length === getAvailableZones.length && 
                                 getAvailableZones.every(z => filterZones.includes(z)));
                              if (allSelected) {
                                // Если все выбраны, оставляем как есть (пустой массив или массив со всеми)
                                // Ничего не делаем, так как оба состояния означают "показать все"
                              } else {
                                // Если не все выбраны, выбираем все доступные
                                setFilterZones([...getAvailableZones]);
                              }
                            }}
                            className="text-[10px] text-blue-600 hover:text-blue-800 font-medium"
                          >
                            {(() => {
                              // Пустой массив или массив со всеми элементами = все выбрано
                              const allSelected = filterZones.length === 0 || 
                                (filterZones.length === getAvailableZones.length && 
                                 getAvailableZones.every(z => filterZones.includes(z)));
                              return allSelected ? 'Снять все' : 'Выбрать все';
                            })()}
                          </button>
                        </div>
                         <div className="space-y-1">
                           {zones.map(zone => {
                             const isAvailable = getAvailableZones.includes(zone.name);
                             // Пустой массив = ничего не выбрано (все галочки сняты)
                             // Массив со всеми зонами = все выбраны (все галочки отмечены)
                             // Иначе = только выбранные зоны отмечены
                             const allZonesSelected = filterZones.length === getAvailableZones.length && 
                               getAvailableZones.every(z => filterZones.includes(z));
                             // Пустой массив = все выбрано, поэтому показываем галочку
                             const isSelected = filterZones.length === 0 ? true : filterZones.includes(zone.name);
                             return (
                               <label
                                 key={zone.name}
                                 className={`flex items-center gap-2 px-2 py-1.5 rounded ${isAvailable ? 'hover:bg-gray-50 cursor-pointer' : 'opacity-50 cursor-not-allowed'}`}
                               >
                                 <input
                                   type="checkbox"
                                   checked={isSelected}
                                   disabled={!isAvailable}
                                   onChange={() => {
                                     if (!isAvailable) return;
                                     if (filterZones.length === 0) {
                                       // Если все выбраны (пустой массив), снимаем галочку с этой зоны
                                       // Устанавливаем массив со всеми зонами кроме этой
                                       const newZones = getAvailableZones.filter(z => z !== zone.name);
                                       setFilterZones(newZones);
                                     } else if (filterZones.includes(zone.name)) {
                                       // Если зона выбрана, снимаем её
                                       const newZones = filterZones.filter(z => z !== zone.name);
                                       // Если осталось 0 зон, устанавливаем пустой массив (все выбраны)
                                       setFilterZones(newZones.length === 0 ? [] : newZones);
                                     } else {
                                       // Если зона не выбрана, добавляем её
                                       setFilterZones([...filterZones, zone.name]);
                                     }
                                   }}
                                   className="w-4 h-4 text-slate-700 border-gray-300 rounded focus:ring-slate-500 disabled:opacity-50 disabled:cursor-not-allowed"
                                 />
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
                          <button
                            onClick={() => {
                              // Пустой массив или массив со всеми элементами = все выбрано
                              const allSelected = filterStatuses.length === 0 || 
                                (filterStatuses.length === getAvailableStatuses.length && 
                                 getAvailableStatuses.every(s => filterStatuses.includes(s)));
                              if (allSelected) {
                                // Если все выбраны, оставляем как есть (пустой массив или массив со всеми)
                                // Ничего не делаем, так как оба состояния означают "показать все"
                              } else {
                                // Если не все выбраны, выбираем все доступные
                                setFilterStatuses([...getAvailableStatuses]);
                              }
                            }}
                            className="text-[10px] text-blue-600 hover:text-blue-800 font-medium"
                          >
                            {(() => {
                              // Пустой массив или массив со всеми элементами = все выбрано
                              const allSelected = filterStatuses.length === 0 || 
                                (filterStatuses.length === getAvailableStatuses.length && 
                                 getAvailableStatuses.every(s => filterStatuses.includes(s)));
                              return allSelected ? 'Снять все' : 'Выбрать все';
                            })()}
                          </button>
                        </div>
                         <div className="space-y-1">
                           {['Свободен', 'Занят', 'Обслуживание', 'Резерв', 'Отключен'].map(status => {
                             const isAvailable = getAvailableStatuses.includes(status);
                             // Пустой массив = ничего не выбрано (все галочки сняты)
                             // Массив со всеми статусами = все выбраны (все галочки отмечены)
                             // Иначе = только выбранные статусы отмечены
                             const allStatusesSelected = filterStatuses.length === getAvailableStatuses.length && 
                               getAvailableStatuses.every(s => filterStatuses.includes(s));
                             // Пустой массив = все выбрано, поэтому показываем галочку
                             const isSelected = filterStatuses.length === 0 ? true : filterStatuses.includes(status);
                             return (
                               <label
                                 key={status}
                                 className={`flex items-center gap-2 px-2 py-1.5 rounded ${isAvailable ? 'hover:bg-gray-50 cursor-pointer' : 'opacity-50 cursor-not-allowed'}`}
                               >
                                 <input
                                   type="checkbox"
                                   checked={isSelected}
                                   disabled={!isAvailable}
                                   onChange={() => {
                                     if (!isAvailable) return;
                                     if (filterStatuses.length === 0) {
                                       // Если все выбраны (пустой массив), снимаем галочку с этого статуса
                                       // Устанавливаем массив со всеми статусами кроме этого
                                       const newStatuses = getAvailableStatuses.filter(s => s !== status);
                                       setFilterStatuses(newStatuses);
                                     } else if (filterStatuses.includes(status)) {
                                       // Если статус выбран, снимаем его
                                       const newStatuses = filterStatuses.filter(s => s !== status);
                                       // Если осталось 0 статусов, устанавливаем пустой массив (все выбраны)
                                       setFilterStatuses(newStatuses.length === 0 ? [] : newStatuses);
                                     } else {
                                       // Если статус не выбран, добавляем его
                                       setFilterStatuses([...filterStatuses, status]);
                                     }
                                   }}
                                   className="w-4 h-4 text-slate-700 border-gray-300 rounded focus:ring-slate-500 disabled:opacity-50 disabled:cursor-not-allowed"
                                 />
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
                          <button
                            onClick={() => {
                              // Пустой массив или массив со всеми элементами = все выбрано
                              const allSelected = filterLockStates.length === 0 || 
                                (filterLockStates.length === getAvailableLockStates.length && 
                                 getAvailableLockStates.every(s => filterLockStates.includes(s)));
                              if (allSelected) {
                                // Если все выбраны, оставляем как есть (пустой массив или массив со всеми)
                                // Ничего не делаем, так как оба состояния означают "показать все"
                              } else {
                                // Если не все выбраны, выбираем все доступные
                                setFilterLockStates([...getAvailableLockStates]);
                              }
                            }}
                            className="text-[10px] text-blue-600 hover:text-blue-800 font-medium"
                          >
                            {(() => {
                              // Пустой массив или массив со всеми элементами = все выбрано
                              const allSelected = filterLockStates.length === 0 || 
                                (filterLockStates.length === getAvailableLockStates.length && 
                                 getAvailableLockStates.every(s => filterLockStates.includes(s)));
                              return allSelected ? 'Снять все' : 'Выбрать все';
                            })()}
                          </button>
                        </div>
                         <div className="space-y-1">
                           {[
                             { label: 'Заблокирован', value: true },
                             { label: 'Разблокирован', value: false }
                           ].map(lock => {
                             const isAvailable = getAvailableLockStates.includes(lock.value);
                             // Пустой массив = ничего не выбрано (все галочки сняты)
                             // Массив со всеми состояниями = все выбраны (все галочки отмечены)
                             // Иначе = только выбранные состояния отмечены
                             const allLockStatesSelected = filterLockStates.length === getAvailableLockStates.length && 
                               getAvailableLockStates.every(s => filterLockStates.includes(s));
                             // Пустой массив = все выбрано, поэтому показываем галочку
                             const isSelected = filterLockStates.length === 0 ? true : filterLockStates.includes(lock.value);
                             return (
                               <label
                                 key={lock.value.toString()}
                                 className={`flex items-center gap-2 px-2 py-1.5 rounded ${isAvailable ? 'hover:bg-gray-50 cursor-pointer' : 'opacity-50 cursor-not-allowed'}`}
                               >
                                 <input
                                   type="checkbox"
                                   checked={isSelected}
                                   disabled={!isAvailable}
                                   onChange={() => {
                                     if (!isAvailable) return;
                                     if (filterLockStates.length === 0) {
                                       // Если все выбраны (пустой массив), снимаем галочку с этого состояния
                                       // Устанавливаем массив со всеми состояниями кроме этого
                                       const newStates = getAvailableLockStates.filter(s => s !== lock.value);
                                       setFilterLockStates(newStates);
                                     } else if (filterLockStates.includes(lock.value)) {
                                       // Если состояние выбрано, снимаем его
                                       const newStates = filterLockStates.filter(s => s !== lock.value);
                                       // Если осталось 0 состояний, устанавливаем пустой массив (все выбраны)
                                       setFilterLockStates(newStates.length === 0 ? [] : newStates);
                                     } else {
                                       // Если состояние не выбрано, добавляем его
                                       setFilterLockStates([...filterLockStates, lock.value]);
                                     }
                                   }}
                                   className="w-4 h-4 text-slate-700 border-gray-300 rounded focus:ring-slate-500 disabled:opacity-50 disabled:cursor-not-allowed"
                                 />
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
                          <button
                            onClick={() => {
                              // Пустой массив или массив со всеми элементами = все выбрано
                              const allSelected = filterProtectionStates.length === 0 || 
                                (filterProtectionStates.length === getAvailableProtectionStates.length && 
                                 getAvailableProtectionStates.every(s => filterProtectionStates.includes(s)));
                              if (allSelected) {
                                // Если все выбраны, оставляем как есть (пустой массив или массив со всеми)
                                // Ничего не делаем, так как оба состояния означают "показать все"
                              } else {
                                // Если не все выбраны, выбираем все доступные
                                setFilterProtectionStates([...getAvailableProtectionStates]);
                              }
                            }}
                            className="text-[10px] text-blue-600 hover:text-blue-800 font-medium"
                          >
                            {(() => {
                              // Пустой массив или массив со всеми элементами = все выбрано
                              const allSelected = filterProtectionStates.length === 0 || 
                                (filterProtectionStates.length === getAvailableProtectionStates.length && 
                                 getAvailableProtectionStates.every(s => filterProtectionStates.includes(s)));
                              return allSelected ? 'Снять все' : 'Выбрать все';
                            })()}
                          </button>
                        </div>
                         <div className="space-y-1">
                           {[
                             { label: 'Включена', value: true },
                             { label: 'Выключена', value: false }
                           ].map(protection => {
                             const isAvailable = getAvailableProtectionStates.includes(protection.value);
                             // Пустой массив = ничего не выбрано (все галочки сняты)
                             // Массив со всеми состояниями = все выбраны (все галочки отмечены)
                             // Иначе = только выбранные состояния отмечены
                             const allProtectionStatesSelected = filterProtectionStates.length === getAvailableProtectionStates.length && 
                               getAvailableProtectionStates.every(s => filterProtectionStates.includes(s));
                             // Пустой массив = все выбрано, поэтому показываем галочку
                             const isSelected = filterProtectionStates.length === 0 ? true : filterProtectionStates.includes(protection.value);
                             return (
                               <label
                                 key={protection.value.toString()}
                                 className={`flex items-center gap-2 px-2 py-1.5 rounded ${isAvailable ? 'hover:bg-gray-50 cursor-pointer' : 'opacity-50 cursor-not-allowed'}`}
                               >
                                 <input
                                   type="checkbox"
                                   checked={isSelected}
                                   disabled={!isAvailable}
                                  onChange={() => {
                                    if (!isAvailable) return;
                                    if (filterProtectionStates.length === 0) {
                                      // Если все выбраны (пустой массив), снимаем галочку с этого состояния
                                      // Устанавливаем массив со всеми состояниями кроме этого
                                      const newStates = getAvailableProtectionStates.filter(s => s !== protection.value);
                                      setFilterProtectionStates(newStates);
                                    } else if (filterProtectionStates.includes(protection.value)) {
                                      // Если состояние выбрано, снимаем его
                                      const newStates = filterProtectionStates.filter(s => s !== protection.value);
                                      // Если осталось 0 состояний, устанавливаем пустой массив (все выбраны)
                                      setFilterProtectionStates(newStates.length === 0 ? [] : newStates);
                                    } else {
                                      // Если состояние не выбрано, добавляем его
                                      setFilterProtectionStates([...filterProtectionStates, protection.value]);
                                    }
                                  }}
                                   className="w-4 h-4 text-slate-700 border-gray-300 rounded focus:ring-slate-500 disabled:opacity-50 disabled:cursor-not-allowed"
                                 />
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
            <div className="w-[480px] sticky left-0 z-[50] bg-white border-r border-gray-200 shadow-[6px_0_12px_-6px_rgba(0,0,0,0.1)]">
              {zones.map(zone => (
                <div key={zone.name}>
                  <div className="h-10 bg-[#F1F3F5] border-b border-gray-200 flex items-center px-8 justify-between">
                    <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">{zone.label}</span>
                    <span className="text-[10px] text-gray-400 font-bold">{filteredPcsByZone.get(zone.name)?.length || 0}</span>
                  </div>
                  {(filteredPcsByZone.get(zone.name) || []).map((pc) => {
                    const data = pcDataMap.get(pc.id)!;
                    const pcNumber = data.pcNumber;
                    const { isOnline, isRebooting } = { isOnline: data.isOnline, isRebooting: data.isRebooting }; 
                    const pcBookings = getBookingsForPC(pc.id);
                    // Используем currentTime (реальное или тестовое) для консистентности
                    const nowMin = currentTime.getHours() * 60 + currentTime.getMinutes();
                    
                    // Используем мемоизированные данные вместо повторных вычислений
                    const validActiveBooking = data.validActiveBooking;
                    
                    let statusLabel: string;
                    let statusColor: string;
                    let isOccupied: boolean = data.isOccupied;
                    let remainingSeconds: number | null = null;

                    // Используем мемоизированный активный режим ПК
                    const activeMode = data.activeMode;

                    if (isRebooting) {
                      // ПК перезагружается - серый статус (не показываем верхнюю строку, только нижнюю)
                      statusLabel = "";
                      statusColor = "text-gray-400/70";
                    } else if (!isOnline) {
                      // ПК отключен (не показываем верхнюю строку, только нижнюю)
                      statusLabel = "";
                      statusColor = "text-red-500/70";
                    } else if (activeMode) {
                      // Режим ПК активен - показываем тип режима
                      statusLabel = activeMode.type === 'maintenance' ? 'Обслуживание' : 'Резерв';
                      statusColor = activeMode.type === 'maintenance' ? 'text-amber-600/80' : 'text-blue-600/80';
                    } else if (validActiveBooking != null) {
                      // ЕСТЬ активная сессия - вычисляем статусы и таймеры
                      isOccupied = true;
                      const isRetention = validActiveBooking.isRetention || false;
                      
                      // Определяем режим для длинных обычных сессий
                      const totalDuration = getTotalDurationMinutes(validActiveBooking);
                      const nowStr = `${currentTime.getHours().toString().padStart(2, '0')}:${currentTime.getMinutes().toString().padStart(2, '0')}`;
                      const remainingMinutes = validActiveBooking.endTime ? getDurationMinutes(nowStr, validActiveBooking.endTime) : 0;
                      
                      // Определяем статус и таймер
                      if (isRetention) {
                        // Безлимит / retention: "Длительность" - показывает сколько времени прошло (сколько клиент уже отыграл)
                        statusLabel = "Длительность";
                        statusColor = "text-blue-600/80";
                        
                        // Для retention: сколько прошло времени (длительность сессии)
                        if (validActiveBooking.startTime) {
                          const [sh, sm] = validActiveBooking.startTime.split(':').map(Number);
                          if (sh !== undefined && sm !== undefined) {
                            const startDate = new Date(currentTime);
                        startDate.setHours(sh, sm, 0, 0);
                            if (startDate.getTime() > currentTime.getTime()) {
                          startDate.setDate(startDate.getDate() - 1);
                        }
                            remainingSeconds = Math.floor((currentTime.getTime() - startDate.getTime()) / 1000);
                          }
                        }
                      } else if (totalDuration > horizonMinutes && remainingMinutes > horizonMinutes) {
                        // Длинная обычная сессия (>12 часов) с остатком >12 часов: "Длительность"
                        statusLabel = "Длительность";
                        statusColor = "text-blue-600/80";
                        
                        // Сколько прошло
                        if (validActiveBooking.startTime) {
                          const [sh, sm] = validActiveBooking.startTime.split(':').map(Number);
                          if (sh !== undefined && sm !== undefined) {
                            const startDate = new Date(currentTime);
                            startDate.setHours(sh, sm, 0, 0);
                            if (startDate.getTime() > currentTime.getTime()) {
                              startDate.setDate(startDate.getDate() - 1);
                            }
                            remainingSeconds = Math.floor((currentTime.getTime() - startDate.getTime()) / 1000);
                          }
                        }
                      } else {
                        // Обычная сессия (≤12 часов или остаток ≤12 часов): "Остаток"
                        statusLabel = "Остаток";
                        statusColor = "text-blue-600/80";
                        
                        // Для обычных: сколько осталось
                        if (validActiveBooking.endTime && validActiveBooking.startTime) {
                          const [eh, em] = validActiveBooking.endTime.split(':').map(Number);
                          const [sh, sm] = validActiveBooking.startTime.split(':').map(Number);
                          if (eh !== undefined && em !== undefined && sh !== undefined && sm !== undefined) {
                            const endDate = new Date(currentTime);
                        endDate.setHours(eh, em, 0, 0);
                            const startDate = new Date(currentTime);
                        startDate.setHours(sh, sm, 0, 0);
                            if (startDate.getTime() > currentTime.getTime()) {
                          startDate.setDate(startDate.getDate() - 1);
                        }
                        if (endDate.getTime() <= startDate.getTime()) {
                          endDate.setDate(endDate.getDate() + 1);
                        }
                            remainingSeconds = Math.max(0, Math.floor((endDate.getTime() - currentTime.getTime()) / 1000));
                          }
                        }
                      }
                    } else {
                      // НЕТ активной сессии - проверяем следующую бронь и ближайший период обслуживания/резерва
                      isOccupied = false;
                      const secondsToNextBooking = getSecondsUntilNextBooking(pc.id);
                      const secondsToNextPeriod = getSecondsUntilNextPcModePeriod(pc.id);
                      
                      // Выбираем ближайшее событие (бронь или период обслуживания/резерва)
                      let secondsToNext: number | null = null;
                      if (secondsToNextBooking !== null && secondsToNextPeriod !== null) {
                        // Если есть и бронь, и период, выбираем ближайший
                        secondsToNext = Math.min(secondsToNextBooking, secondsToNextPeriod);
                      } else if (secondsToNextBooking !== null) {
                        secondsToNext = secondsToNextBooking;
                      } else if (secondsToNextPeriod !== null) {
                        secondsToNext = secondsToNextPeriod;
                      }
                      
                      if (secondsToNext !== null && secondsToNext !== undefined) {
                        // Свободен на - не показываем верхнюю строку, только нижнюю
                        statusLabel = "";
                        statusColor = "text-amber-500/80";
                        remainingSeconds = secondsToNext;
                      } else {
                        // Свободен - не показываем верхнюю строку, только нижнюю
                        statusLabel = "";
                        statusColor = "text-green-500/80";
                      }
                    }
                    
                    // Логика замка:
                    // - По умолчанию замок всегда заблокирован и не может быть разблокирован (disabled, серый)
                    // - Если есть активная сессия - замок всегда разблокирован (effectiveIsLocked = false)
                    // - Если ПК в активном режиме обслуживания - замок доступен для переключения (показываем реальное состояние pc.isLocked)
                    let effectiveIsLocked: boolean;
                    if (isOccupied) {
                      // Если есть активная сессия - замок всегда разблокирован
                      effectiveIsLocked = false;
                    } else if (activeMode && activeMode.type === 'maintenance') {
                      // Если ПК в режиме обслуживания - показываем реальное состояние
                      effectiveIsLocked = pc.isLocked;
                    } else {
                      // По умолчанию - всегда заблокирован
                      effectiveIsLocked = true;
                    }
                    
                    // Кнопка доступна только если:
                    // - ПК онлайн И (есть активная сессия ИЛИ есть активный режим обслуживания)
                    const isLockButtonEnabled = isOnline && (isOccupied || (activeMode && activeMode.type === 'maintenance'));

                    return (
                      <div key={pc.id} className="h-[56px] border-b border-gray-100 flex items-center px-6 bg-white group hover:bg-gray-50 transition-colors relative">
                        <div className="flex items-center gap-2 mr-3 shrink-0">
                          <div onClick={() => isOnline && !isRebooting && openQuickBooking(pc.id)} className={`w-12 h-10 flex items-center justify-center rounded-lg text-[13px] font-black border cursor-pointer transition-transform hover:scale-105 ${!isOnline || isRebooting ? 'bg-red-50/60 text-red-500/60 border-red-100/50 opacity-60' : 'bg-slate-100/80 text-slate-700 border-slate-200/60 shadow-sm'}`}>
                            {pc.name}
                        </div>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              if (!isRebooting) {
                                setSelectedPcForMode(pc.id);
                                setShowPcModeModal(true);
                              }
                            }}
                            disabled={isRebooting}
                            className="w-8 h-8 rounded-lg flex items-center justify-center transition-all text-gray-400 hover:text-gray-600 hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed"
                            title="Режим ПК"
                          >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
                            </svg>
                          </button>
                        </div>
                        <div className="flex flex-col flex-1 min-w-0 justify-center gap-0">
                          {statusLabel && <span className={`text-[10px] font-black uppercase tracking-tighter leading-[1.1] ${statusColor}`}>{statusLabel}</span>}
                          <span className={`text-[12px] font-bold leading-[1.1] ${!isOnline ? 'text-red-500/70' : isRebooting ? 'text-gray-400/70' : statusLabel === '' && remainingSeconds !== null ? 'text-amber-500/80' : statusLabel === '' ? 'text-green-500/80' : 'text-slate-900'}`}>
                            {isRebooting ? "Перезагрузка" : !isOnline ? "Отключен" : isOccupied && remainingSeconds !== null ? (
                              formatTimerFull(Math.abs(remainingSeconds))
                            ) : (remainingSeconds !== null && remainingSeconds !== undefined ? formatTimerFull(remainingSeconds) : "Свободен")}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 justify-end">
                          <button disabled={!isOnline || isRebooting} onClick={(e) => { e.stopPropagation(); if (isOnline && !isRebooting) setRemoteAccessPcId(pc.id); }} className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all ${isOnline && !isRebooting ? 'bg-[#D7FF3B]/15 text-[#a8cc24] hover:bg-[#D7FF3B]/30' : 'text-red-300/50 cursor-not-allowed opacity-50'}`}>
                            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M20 18c1.1 0 1.99-.9 1.99-2L22 6c0-1.1-.9-2-2-2H4c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2H0v2h24v-2h-4zM4 6h16v10H4V6z"/></svg>
                          </button>
                          <div className="flex items-center gap-1 ml-1">
                            {(() => {
                              const lockOperationKey = `${pc.id}-isLocked`;
                              const lockLoading = loadingOperations[lockOperationKey]?.loading || false;
                              const lockError = errors[lockOperationKey];
                              
                              return (
                                <div className="relative">
                                  <button 
                                    disabled={!isLockButtonEnabled || lockLoading || isRebooting} 
                                    onClick={(e) => {
                                      e.stopPropagation(); 
                                      if (isLockButtonEnabled && !lockLoading && !isRebooting) {
                                        handleToggleAttempt(pc.id, 'isLocked', pc.isLocked, e);
                                      }
                                    }} 
                                    className={`p-1 transition-all relative ${
                                      !isLockButtonEnabled || lockLoading
                                        ? 'text-gray-400 cursor-not-allowed opacity-50' 
                                        : isRebooting || !isOnline
                                          ? 'text-red-500 hover:scale-110' 
                                          : effectiveIsLocked 
                                            ? 'text-[#a8cc24] hover:scale-110' 
                                            : 'text-red-400/70 hover:scale-110'
                                    }`}
                                  >
                                    {lockLoading ? (
                                      <svg className="w-6 h-6 animate-spin" fill="none" viewBox="0 0 24 24">
                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                      </svg>
                                    ) : (
                                      <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">{effectiveIsLocked ? <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" /> : <path d="M10 2a5 5 0 00-5 5v2a2 2 0 00-2 2v5a2 2 0 002 2h10a2 2 0 002-2v-5a2 2 0 00-2-2H7V7a3 3 0 015.905-.75 1 1 0 001.937-.5A5 5 0 0010 2z" />}</svg>
                                    )}
                                  </button>
                                  {lockError && (
                                    <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-3 py-2 bg-red-500 text-white text-xs font-semibold rounded-lg shadow-lg whitespace-nowrap z-50 animate-in fade-in slide-in-from-bottom-2">
                                      {lockError.message}
                                      <div className="absolute top-full left-1/2 -translate-x-1/2 -mt-1">
                                        <div className="w-2 h-2 bg-red-500 rotate-45"></div>
                                      </div>
                                    </div>
                                  )}
                                </div>
                              );
                            })()}
                            {(() => {
                              const protectionOperationKey = `${pc.id}-isProtected`;
                              const protectionLoading = loadingOperations[protectionOperationKey]?.loading || false;
                              const protectionError = errors[protectionOperationKey];
                              
                              return (
                                <div className="relative">
                                  <button 
                                    disabled={!isOnline || protectionLoading || isRebooting} 
                                    onClick={(e) => {
                                      e.stopPropagation(); 
                                      if (isOnline && !protectionLoading && !isRebooting) {
                                        handleToggleAttempt(pc.id, 'isProtected', pc.isProtected, e);
                                      }
                                    }} 
                                    className={`p-1 transition-all relative ${
                                      !isOnline || protectionLoading || isRebooting
                                        ? 'text-red-400/60 cursor-not-allowed opacity-50' 
                                        : pc.isProtected 
                                          ? 'text-[#a8cc24] hover:scale-110' 
                                          : 'text-red-400/70 hover:scale-110'
                                    }`}
                                  >
                                    {protectionLoading ? (
                                      <svg className="w-6 h-6 animate-spin" fill="none" viewBox="0 0 24 24">
                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                      </svg>
                                    ) : (
                                      <div className="relative">
                                        <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 1.944A11.947 11.947 0 012.183 5c.1 2.307.444 4.593.991 6.804 1.34 5.43 5.407 8.356 6.826 9.196a1 1 0 001 0c1.419-.84 5.486-3.766 6.826-9.196.547-2.21.89-4.497.99-6.804A11.944 11.944 0 0110 1.944z" clipRule="evenodd" /></svg>
                                        {!pc.isProtected && isOnline && <div className="absolute inset-0 flex items-center justify-center"><div className="w-[120%] h-[3px] bg-red-400/70 rotate-[-45deg] rounded-full border-2 border-white"></div></div>}
                                      </div>
                                    )}
                                  </button>
                                  {protectionError && (
                                    <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-3 py-2 bg-red-500 text-white text-xs font-semibold rounded-lg shadow-lg whitespace-nowrap z-50 animate-in fade-in slide-in-from-bottom-2">
                                      {protectionError.message}
                                      <div className="absolute top-full left-1/2 -translate-x-1/2 -mt-1">
                                        <div className="w-2 h-2 bg-red-500 rotate-45"></div>
                                      </div>
                                    </div>
                                  )}
                                </div>
                              );
                            })()}
                            <div className="relative ml-1 gear-menu-container">
                              <button 
                                onClick={(e) => { 
                                  e.stopPropagation(); 
                                  setOpenMenuId(openMenuId === pc.id ? null : pc.id);
                                }} 
                                className={`w-8 h-8 flex items-center justify-center rounded-lg transition-all ${openMenuId === pc.id ? 'bg-gray-800 text-white shadow-md' : 'text-gray-400 hover:text-black hover:bg-gray-200'}`}
                              >
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"/><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/></svg>
                              </button>
                              {openMenuId === pc.id && (
                                <div 
                                  ref={(el) => {
                                    if (el) {
                                      menuRefs.current[pc.id] = el;
                                      // Проверяем позицию и корректируем при необходимости
                                      setTimeout(() => {
                                        const buttonRect = el.parentElement?.querySelector('button')?.getBoundingClientRect();
                                        if (!buttonRect) return;
                                        
                                        const menuWidth = 200;
                                        const menuMargin = 12; // mr-3 = 12px
                                        const viewportWidth = window.innerWidth;
                                        const viewportHeight = window.innerHeight;
                                        
                                        // Проверяем, достаточно ли места справа
                                        const spaceOnRight = viewportWidth - buttonRect.right;
                                        const spaceOnLeft = buttonRect.left;
                                        
                                        // Определяем горизонтальное выравнивание
                                        const align = spaceOnRight < menuWidth + menuMargin && spaceOnLeft >= menuWidth + menuMargin ? 'left' : 'right';
                                        
                                        // Проверяем вертикальное позиционирование
                                        const menuHeight = el.offsetHeight || 300; // Примерная высота
                                        const vertical = buttonRect.bottom + menuHeight > viewportHeight ? 'bottom' : 'top';
                                        
                                        setMenuPosition(prev => ({
                                          ...prev,
                                          [pc.id]: { align, vertical }
                                        }));
                                      }, 10);
                                    }
                                  }}
                                  className={`absolute ${menuPosition[pc.id]?.align === 'left' ? 'left-full ml-3' : 'right-full mr-3'} ${menuPosition[pc.id]?.vertical === 'bottom' ? 'bottom-0' : 'top-0'} w-[200px] bg-white rounded-xl shadow-2xl border border-gray-100 z-[100] py-2 animate-in fade-in ${menuPosition[pc.id]?.align === 'left' ? 'slide-in-from-left-4' : 'slide-in-from-right-4'} duration-300 ${menuPosition[pc.id]?.align === 'left' ? 'origin-left' : 'origin-right'}`}
                                  style={{ maxHeight: 'calc(100vh - 20px)', overflowY: 'auto' }}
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
                                    <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/></svg> Ребут
                                  </button>
                                  <div className="h-px bg-gray-50 my-1"></div>
                                  <div className="px-4 py-2 text-[10px] font-bold text-gray-400 uppercase tracking-widest border-b border-gray-50 mb-1">Действия</div>
                                  <button 
                                    onClick={() => {
                                      // Сохраняем текущее имя ПК точно как есть
                                      const currentPcName = pc.name;
                                      setEditingPc(pc);
                                      setEditPcName(currentPcName);
                                      setEditPcZone(pc.zone);
                                      setShowEditPcModal(true);
                                      setOpenMenuId(null);
                                    }}
                                    disabled={isRebooting} 
                                    className="w-full px-4 py-2.5 flex items-center gap-3 text-gray-700 hover:bg-gray-50 text-[13px] font-medium transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                                  >
                                    <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"/></svg> Редактировать
                                  </button>
                                  <button disabled={isRebooting} className="w-full px-4 py-2.5 flex items-center gap-3 text-red-500 hover:bg-red-50 text-[13px] font-medium transition-colors disabled:opacity-30 disabled:cursor-not-allowed"><svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg> Архив</button>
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

            <div className="flex-1 relative flex flex-col">
                <div className="absolute top-0 bottom-0 w-[1px] bg-red-500/60 z-[35] pointer-events-none" style={{ left: `${nowPosition}px` }}><div className="w-2.5 h-2.5 bg-red-500/70 rounded-full -ml-[4px] -mt-1 shadow-md border border-white/50"></div></div>
                {zones.map(zone => (
                  <div key={zone.name}>
                    <div className="h-10 border-b border-gray-200 bg-[#F1F3F5]/30 flex" />
                    {(filteredPcsByZone.get(zone.name) || []).map(pc => {
                      const data = pcDataMap.get(pc.id)!;
                      const pcNum = data.pcNumber;
                      const { isOnline: pcOnline, isRebooting: pcRebooting } = { isOnline: data.isOnline, isRebooting: data.isRebooting }; 
                      const nowTs = new Date().getTime();
                      const pcBookingsForTimeline = getBookingsForPC(pc.id);
                      
                      // Определяем активную бронь для статуса на карте
                      const activeBookingOnTimeline = pcBookingsForTimeline.find(b => {
                        return getBookingStatus(b) === 'current' && !b.isTransferred;
                      });
                      const pcOccupied = pcOnline && !!activeBookingOnTimeline;

                      return (
                        <div key={pc.id} className="h-[56px] border-b border-gray-200 flex relative group/row">
                          {hoursArray.map((item, idx) => {
                            const periods = getPcModePeriods(pc.id);
                              // Прошлое: нельзя выбирать или создавать брони
                              // Прошлое никогда не влияет на текущую или будущую доступность устройства
                              const isPast = item.timestamp + 1800000 < nowTs;
                              
                              // Проверяем, попадает ли время ячейки в период обслуживания
                              // Для первой половины часа (начало часа)
                              const cellTime = new Date(item.timestamp);
                              const isInMaintenance = periods.some(period => {
                                if (period.type !== 'maintenance') return false;
                                const periodFrom = new Date(period.from);
                                const periodTo = new Date(period.to);
                                // Проверяем, пересекается ли ячейка с периодом обслуживания
                                // Ячейка заблокирована, если период обслуживания пересекается с ней
                                // Ячейка начинается в cellTime и заканчивается через 30 минут
                                const cellEndTime = new Date(cellTime.getTime() + 30 * 60 * 1000);
                                return cellTime.getTime() < periodTo.getTime() && cellEndTime.getTime() > periodFrom.getTime();
                              });
                              
                              // Для второй половины часа (30 минут) проверяем независимо
                              const cellTimeHalf = new Date(item.timestamp);
                              cellTimeHalf.setMinutes(30);
                              const isInMaintenanceHalf = periods.some(period => {
                                if (period.type !== 'maintenance') return false;
                                const periodFrom = new Date(period.from);
                                const periodTo = new Date(period.to);
                                // Проверяем, пересекается ли ячейка с периодом обслуживания
                                // Ячейка начинается в cellTimeHalf и заканчивается через 30 минут
                                const cellHalfEndTime = new Date(cellTimeHalf.getTime() + 30 * 60 * 1000);
                                return cellTimeHalf.getTime() < periodTo.getTime() && cellHalfEndTime.getTime() > periodFrom.getTime();
                              });
                              
                              const isDisabled = isPast || !pcOnline || isInMaintenance;
                              const isDisabledHalf = isPast || !pcOnline || isInMaintenanceHalf;
                              return (
                              <React.Fragment key={idx}>
                                <div 
                                  onMouseDown={() => !isDisabled && handleMouseDown(pc.id, item, false)} 
                                  onMouseEnter={() => !isDisabled && handleMouseEnter(pc.id, item, false)}
                                  className={`w-[60px] border-r border-gray-100 h-full shrink-0 ${isDisabled ? 'bg-gray-50/20 cursor-not-allowed' : 'cursor-pointer hover:bg-blue-50/40'} ${isCellSelected(pc.id, item.hour, false, item.timestamp) ? 'bg-blue-100/50' : ''}`} 
                                />
                                <div 
                                  onMouseDown={() => !isDisabledHalf && handleMouseDown(pc.id, item, true)} 
                                  onMouseEnter={() => !isDisabledHalf && handleMouseEnter(pc.id, item, true)}
                                  className={`w-[60px] border-r border-gray-200 h-full shrink-0 ${isDisabledHalf ? 'bg-gray-50/20 cursor-not-allowed' : 'cursor-pointer hover:bg-blue-50/40'} ${isCellSelected(pc.id, item.hour, true, item.timestamp) ? 'bg-blue-100/50' : ''}`} 
                                />
                              </React.Fragment>
                             );
                          })}
                          <div className="absolute inset-0 flex items-center px-6 pointer-events-none opacity-0 group-hover/row:opacity-100 transition-opacity">
                            {pcRebooting ? (
                              <span className="text-[11px] font-black text-gray-400 uppercase">ПК ПЕРЕЗАГРУЗКА</span>
                            ) : !pcOnline ? (
                              <span className="text-[11px] font-black text-red-200 uppercase">ПК ОТКЛЮЧЕН</span>
                            ) : !pcOccupied ? (
                              <span className="text-[11px] font-black uppercase text-gray-300">ПК Свободен</span>
                            ) : null}
                          </div>
                          
                          {/* Рендер периодов режимов ПК на таймлайне */}
                          {(() => {
                            const periods = getPcModePeriods(pc.id);
                            if (periods.length === 0) return null;
                            
                            return periods.map(period => {
                              try {
                                const periodFrom = new Date(period.from);
                                const periodTo = new Date(period.to);
                                
                                // Извлекаем время начала и конца
                                const fromTimeStr = `${periodFrom.getHours().toString().padStart(2, '0')}:${periodFrom.getMinutes().toString().padStart(2, '0')}`;
                                const toTimeStr = `${periodTo.getHours().toString().padStart(2, '0')}:${periodTo.getMinutes().toString().padStart(2, '0')}`;
                                
                                // Вычисляем позиции на таймлайне
                                const startPos = getTimePosition(fromTimeStr, undefined, periodFrom);
                                const endPos = getTimePosition(toTimeStr, undefined, periodTo);
                                
                                // Если период не попадает в видимую область таймлайна, не рендерим
                                // Проверяем, что период пересекается с видимой областью (от 0 до конца hoursArray)
                                const timelineEnd = hoursArray.length * 120;
                                if (endPos < 0 || startPos > timelineEnd) return null;
                                
                                const periodWidth = Math.max(0, endPos - startPos);
                                if (periodWidth <= 0) return null;
                                
                                const isMaintenance = period.type === 'maintenance';
                                const isActive = currentTime.getTime() >= periodFrom.getTime() && currentTime.getTime() < periodTo.getTime();
                                const isFuture = currentTime.getTime() < periodFrom.getTime();
                                const isCompleted = currentTime.getTime() >= periodTo.getTime();
                                
                                // Для активного периода обслуживания показываем прошедшую часть и удержание
                                if (isMaintenance && isActive) {
                                  const nowPos = getTimePosition(
                                    `${currentTime.getHours().toString().padStart(2, '0')}:${currentTime.getMinutes().toString().padStart(2, '0')}`,
                                    undefined,
                                    currentTime
                                  );
                                  
                                  // Прошедшая часть (от начала периода до текущего времени)
                                  const pastWidth = Math.max(0, nowPos - startPos);
                                  
                                  // Удержание: используем большее значение из:
                                  // 1. Текущее время + protectionDisableMaintenanceMinutes (стандартное удержание)
                                  // 2. period.to (если период был продлен)
                                  const standardRetentionEnd = new Date(currentTime.getTime() + protectionDisableMaintenanceMinutes * 60 * 1000);
                                  const actualRetentionEnd = periodTo.getTime() > standardRetentionEnd.getTime() ? periodTo : standardRetentionEnd;
                                  const retentionEndTimeStr = `${actualRetentionEnd.getHours().toString().padStart(2, '0')}:${actualRetentionEnd.getMinutes().toString().padStart(2, '0')}`;
                                  const retentionEndPos = getTimePosition(retentionEndTimeStr, undefined, actualRetentionEnd);
                                  const retentionWidth = Math.max(0, retentionEndPos - nowPos);
                                  
                                  return (
                                    <React.Fragment key={`mode-period-${period.id}-${period.to}`}>
                                      {/* Прошедшая часть - серым */}
                                      {pastWidth > 0 && (
                                        <div
                                          key={`mode-period-past-${period.id}-${period.to}`}
                                          className="absolute top-0 bottom-0 z-[23] cursor-pointer"
                                          style={{
                                            left: `${startPos}px`,
                                            width: `${pastWidth}px`
                                          }}
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            const rect = e.currentTarget.getBoundingClientRect();
                                            setPeriodModalPosition({
                                              x: rect.left + rect.width / 2,
                                              y: rect.top + rect.height / 2
                                            });
                                            setSelectedPeriod(period);
                                            setShowPeriodModal(true);
                                          }}
                                        >
                                          <div
                                            className="absolute inset-0 bg-gray-400/30 border-2 border-gray-400/50 border-dashed rounded-sm"
                                            style={{
                                              backgroundImage: `repeating-linear-gradient(45deg, transparent, transparent 8px, rgba(156, 163, 175, 0.2) 8px, rgba(156, 163, 175, 0.2) 16px)`
                                            }}
                                          />
                                        </div>
                                      )}
                                      
                                      {/* Удержание - активным цветом */}
                                      {retentionWidth > 0 && (
                                        <div
                                          key={`mode-period-retention-${period.id}-${period.to}`}
                                          className="absolute top-0 bottom-0 z-[23] cursor-pointer"
                                          style={{
                                            left: `${nowPos}px`,
                                            width: `${retentionWidth}px`
                                          }}
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            const rect = e.currentTarget.getBoundingClientRect();
                                            setPeriodModalPosition({
                                              x: rect.left + rect.width / 2,
                                              y: rect.top + rect.height / 2
                                            });
                                            setSelectedPeriod(period);
                                            setShowPeriodModal(true);
                                          }}
                                        >
                                          <div
                                            className="absolute inset-0 bg-amber-500/25 border-2 border-amber-500/50 border-dashed rounded-sm hover:bg-amber-500/35 transition-colors"
                                            style={{
                                              backgroundImage: `repeating-linear-gradient(45deg, transparent, transparent 8px, rgba(245, 158, 11, 0.15) 8px, rgba(245, 158, 11, 0.15) 16px)`
                                            }}
                                          />
                                        </div>
                                      )}
                                    </React.Fragment>
                                  );
                                }
                                
                                // Для завершенного периода обслуживания - полностью серым
                                if (isMaintenance && isCompleted) {
                                  return (
                                    <div
                                      key={`mode-period-${period.id}-${period.to}`}
                                      className="absolute top-0 bottom-0 z-[23] cursor-pointer"
                                      style={{
                                        left: `${startPos}px`,
                                        width: `${periodWidth}px`
                                      }}
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setSelectedPeriod(period);
                                        setShowPeriodModal(true);
                                      }}
                                    >
                                      <div
                                        className="absolute inset-0 bg-gray-400/30 border-2 border-gray-400/50 border-dashed rounded-sm"
                                        style={{
                                          backgroundImage: `repeating-linear-gradient(45deg, transparent, transparent 8px, rgba(156, 163, 175, 0.2) 8px, rgba(156, 163, 175, 0.2) 16px)`
                                        }}
                                      />
                                    </div>
                                  );
                                }
                                
                                // Для завершенного резерва - полностью серым
                                if (!isMaintenance && isCompleted) {
                                  return (
                                    <div
                                      key={`mode-period-${period.id}-${period.to}`}
                                      className="absolute top-0 bottom-0 z-[23] cursor-pointer"
                                      style={{
                                        left: `${startPos}px`,
                                        width: `${periodWidth}px`
                                      }}
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setSelectedPeriod(period);
                                        setShowPeriodModal(true);
                                      }}
                                    >
                                      <div
                                        className="absolute inset-0 bg-gray-400/30 border-2 border-gray-400/50 border-dashed rounded-sm"
                                        style={{
                                          backgroundImage: `repeating-linear-gradient(45deg, transparent, transparent 8px, rgba(156, 163, 175, 0.2) 8px, rgba(156, 163, 175, 0.2) 16px)`
                                        }}
                                      />
                                    </div>
                                  );
                                }
                                
                                // Для будущих периодов и активного резерва - стандартное отображение
                                return (
                                  <div
                                    key={`mode-period-${period.id}`}
                                    className="absolute top-0 bottom-0 z-[23] cursor-pointer"
                                    style={{
                                      left: `${startPos}px`,
                                      width: `${periodWidth}px`
                                    }}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      const rect = e.currentTarget.getBoundingClientRect();
                                      setPeriodModalPosition({
                                        x: rect.left + rect.width / 2,
                                        y: rect.top + rect.height / 2
                                      });
                                      setSelectedPeriod(period);
                                      setShowPeriodModal(true);
                                    }}
                                  >
                                    <div
                                      className={`absolute inset-0 ${isMaintenance ? 'bg-amber-500/25' : 'bg-blue-500/25'} border-2 ${isMaintenance ? 'border-amber-500/50' : 'border-blue-500/50'} border-dashed rounded-sm hover:${isMaintenance ? 'bg-amber-500/35' : 'bg-blue-500/35'} transition-colors`}
                                      style={{
                                        backgroundImage: `repeating-linear-gradient(45deg, transparent, transparent 8px, ${isMaintenance ? 'rgba(245, 158, 11, 0.15)' : 'rgba(59, 130, 246, 0.15)'} 8px, ${isMaintenance ? 'rgba(245, 158, 11, 0.15)' : 'rgba(59, 130, 246, 0.15)'} 16px)`
                                      }}
                                    />
                                  </div>
                                );
                              } catch (e) {
                                console.error('Error rendering mode period:', e, period);
                                return null;
                              }
                            }).filter(Boolean);
                          })()}
                          
                          {/* Рендер карточек сессий с сегментами */}
                          {pcBookingsForTimeline
                            .filter(b => {
                              // Пересаженные сессии показываем на старом ПК (они завершены в момент пересадки, но должны быть видны)
                              if (b.isTransferred) {
                                // Проверяем статус - пересаженные сессии не должны быть в будущем
                                const status = getBookingStatus(b);
                                if (status === 'future') return false;
                                return true;
                              }
                              
                              // ПРАВИЛО СИСТЕМЫ: Завершенные сессии НЕ должны отображаться
                              if (b.isCompleted) {
                                const status = getBookingStatus(b);
                                // Если статус future - НЕ показываем (завершенные не могут быть в будущем)
                                if (status === 'future') return false;
                                // Обычные завершенные сессии не показываем
                                return false;
                              }
                              
                              return true;
                            })
                            .map(booking => {
                              const { segments, cardStart, cardWidth } = getCardSegments(booking);
                              if (cardWidth <= 0) return null;
                              
                              const bookingStatus = getBookingStatus(booking);
                              const isLive = bookingStatus === 'current';
                              const isFuture = bookingStatus === 'future';
                              const nowStr = `${currentTime.getHours().toString().padStart(2, '0')}:${currentTime.getMinutes().toString().padStart(2, '0')}`;
                              
                              // Вычисляем таймер согласно правилам
                              let timerText = '';
                              let timerLabel = '';
                              
                              if (bookingStatus === 'completed') {
                                // completed: показывать время начала и конца (start — end), без таймера
                                timerText = `${booking.startTime} — ${booking.endTime || ''}`;
                                timerLabel = '';
                              } else if (bookingStatus === 'future') {
                                // future: показывать только время начала, без таймера
                                timerText = booking.startTime;
                                timerLabel = '';
                              } else if (bookingStatus === 'current') {
                                // current: определяем режим таймера
                                const totalDuration = getTotalDurationMinutes(booking);
                                const remainingMinutes = booking.endTime ? getDurationMinutes(nowStr, booking.endTime) : 0;
                                
                                          if (booking.isRetention) {
                                  // Безлимит / retention: таймер показывает длительность (сколько прошло времени)
                                            const [sh, sm] = booking.startTime.split(':').map(Number);
                                  const startDate = new Date(currentTime);
                                            startDate.setHours(sh, sm, 0, 0);
                                  if (startDate.getTime() > currentTime.getTime()) {
                                              startDate.setDate(startDate.getDate() - 1);
                                            }
                                  const elapsedSeconds = Math.floor((currentTime.getTime() - startDate.getTime()) / 1000);
                                  timerText = formatTimerFull(Math.abs(elapsedSeconds));
                                  timerLabel = ''; // Убрали "Длительность:"
                                } else if (totalDuration > horizonMinutes) {
                                  // Длинная обычная сессия (>horizonMinutes)
                                  if (remainingMinutes > horizonMinutes) {
                                    // Режим "длительная": таймер = "Длительность"
                                    const [sh, sm] = booking.startTime.split(':').map(Number);
                                    const startDate = new Date(currentTime);
                                    startDate.setHours(sh, sm, 0, 0);
                                    if (startDate.getTime() > currentTime.getTime()) {
                                      startDate.setDate(startDate.getDate() - 1);
                                    }
                                    const elapsedSeconds = Math.floor((currentTime.getTime() - startDate.getTime()) / 1000);
                                    timerText = formatTimerFull(Math.abs(elapsedSeconds));
                                    timerLabel = ''; // Убрали "Длительность:"
                                  } else {
                                    // Режим "обычный": таймер = "Осталось"
                                    const endTime = booking.endTime || '';
                                    if (endTime) {
                                      const [eh, em] = endTime.split(':').map(Number);
                                      const endDate = new Date(currentTime);
                                            endDate.setHours(eh, em, 0, 0);
                                            const [sh, sm] = booking.startTime.split(':').map(Number);
                                      const startDate = new Date(currentTime);
                                            startDate.setHours(sh, sm, 0, 0);
                                      if (startDate.getTime() > currentTime.getTime()) {
                                              startDate.setDate(startDate.getDate() - 1);
                                            }
                                            if (endDate.getTime() <= startDate.getTime()) {
                                              endDate.setDate(endDate.getDate() + 1);
                                            }
                                      const remainingSeconds = Math.max(0, Math.floor((endDate.getTime() - currentTime.getTime()) / 1000));
                                      timerText = formatTimerFull(remainingSeconds);
                                      timerLabel = ''; // Убрали "Осталось:"
                                    }
                                  }
                                } else {
                                  // Обычная сессия (≤ 12 часов): таймер "Осталось"
                                  const endTime = booking.endTime || '';
                                  if (endTime) {
                                    const [eh, em] = endTime.split(':').map(Number);
                                    const endDate = new Date(currentTime);
                                          endDate.setHours(eh, em, 0, 0);
                                          const [sh, sm] = booking.startTime.split(':').map(Number);
                                    const startDate = new Date(currentTime);
                                          startDate.setHours(sh, sm, 0, 0);
                                    if (startDate.getTime() > currentTime.getTime()) {
                                            startDate.setDate(startDate.getDate() - 1);
                                          }
                                          if (endDate.getTime() <= startDate.getTime()) {
                                            endDate.setDate(endDate.getDate() + 1);
                                          }
                                    const remainingSeconds = Math.max(0, Math.floor((endDate.getTime() - currentTime.getTime()) / 1000));
                                    timerText = formatTimerFull(remainingSeconds);
                                    timerLabel = ''; // Убрали "Осталось:"
                                  }
                                }
                              }
                              
                              // Определяем цвет на основе статуса (не тарифа)
                              const getCardColor = () => {
                                if (bookingStatus === 'completed') return '#94a3b8'; // slate-400 (приглушенный)
                                if (bookingStatus === 'current') return '#10b981'; // emerald-500 (единый для всех текущих)
                                return '#f59e0b'; // amber-500 (менее яркий для будущих, но читаемый)
                              };
                              
                              const cardColor = getCardColor();
                                            
                                            return (
                                <div
                                  key={booking.id}
                                  className="absolute top-0 bottom-0 pointer-events-none z-[30]"
                                  style={{
                                    position: 'absolute',
                                    left: `${cardStart}px`,
                                    width: `${cardWidth}px`,
                                    overflow: 'hidden', // Предотвращаем выход элементов за границы карточки
                                    borderRadius: '6px', // Единое скругление для всей карточки
                                    backgroundColor: cardColor, // Фон всей карточки
                                    opacity: bookingStatus === 'current' ? 1.0 : bookingStatus === 'future' ? 0.65 : 0.6
                                  }}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    // При клике на пересаженную сессию открываем именно её, а не связанную новую
                                    setViewingBooking({ booking, pc });
                                  }}
                                  onMouseEnter={(e) => {
                                    // Используем позицию курсора мыши в момент наведения (статично)
                                    setHoveredBooking({ booking, pc, x: e.clientX, y: e.clientY });
                                  }}
                                  onMouseLeave={() => setHoveredBooking(null)}
                                >
                                  {/* Сегменты карточки - внутри единой карточки */}
                                  {segments.length > 0 ? segments.map((segment, idx) => {
                                    // Проверяем, есть ли следующий сегмент extension после base
                                    const nextSegment = segments[idx + 1];
                                    // Проверяем, нужно ли показывать стрелку продления
                                    const showConnector = segment.type === 'base' && nextSegment?.type === 'extension';
                                    // Проверяем, есть ли пересадка сразу после extension
                                    const showTransferAfterExtension = segment.type === 'extension' && nextSegment?.type === 'transfer';
                                    
                                    const getSegmentStyle = () => {
                                      // Минимальная ширина для видимости сегмента
                                      const minWidth = Math.max(segment.width, 2);
                                      const baseStyle: React.CSSProperties = {
                                        position: 'absolute',
                                        top: '0',
                                        bottom: '0',
                                        left: `${segment.left}px`,
                                        width: `${minWidth}px`,
                                        borderRadius: '0', // Убираем скругления у сегментов - они внутри единой карточки
                                        pointerEvents: 'auto',
                                        cursor: 'pointer',
                                        transition: 'all 0.2s ease'
                                      };
                                      
                                      // Все сегменты одинаковой высоты, отличаются только стилем заливки
                                      switch (segment.type) {
                                        case 'base':
                                        case 'played':
                                          return {
                                            ...baseStyle,
                                            backgroundColor: cardColor,
                                            opacity: bookingStatus === 'current' ? 1.0 : bookingStatus === 'future' ? 0.65 : 0.6
                                          };
                                        case 'extension':
                                          return {
                                            ...baseStyle,
                                            backgroundColor: cardColor,
                                            opacity: bookingStatus === 'current' ? 0.75 : bookingStatus === 'future' ? 0.55 : 0.45,
                                            backgroundImage: 'repeating-linear-gradient(45deg, transparent, transparent 4px, rgba(255,255,255,0.3) 4px, rgba(255,255,255,0.3) 8px)'
                                          };
                                        case 'hold':
                                          return {
                                            ...baseStyle,
                                            backgroundColor: cardColor,
                                            opacity: bookingStatus === 'current' ? 0.7 : 0.5,
                                            backgroundImage: 'repeating-linear-gradient(90deg, transparent, transparent 3px, rgba(0,0,0,0.2) 3px, rgba(0,0,0,0.2) 6px)'
                                          };
                                        case 'transfer':
                                          return {
                                            ...baseStyle,
                                            backgroundColor: 'transparent',
                                            width: '16px',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            zIndex: 10
                                          };
                                        default:
                                          return baseStyle;
                                      }
                                    };
                                          
                                          // Пропускаем transfer сегменты - они отображаются отдельно под таймером
                                    if (segment.type === 'transfer') {
                                          return null;
                                    }
                                    
                                    return (
                                      <React.Fragment key={idx}>
                                        <div
                                          style={getSegmentStyle()}
                                          onClick={(e) => {
                                            e.stopPropagation(); // Предотвращаем всплытие события
                                            setViewingBooking({ booking, pc });
                                          }}
                                          onMouseEnter={(e) => {
                                            // Используем позицию курсора мыши в момент наведения (статично)
                                            setHoveredBooking({ booking, pc, x: e.clientX, y: e.clientY });
                                          }}
                                          onMouseLeave={() => setHoveredBooking(null)}
                                          className="hover:opacity-100 transition-opacity"
                                        />
                                        {/* Визуальный связующий элемент между base и extension - крупная контрастная стрелка (продление) */}
                                        {showConnector && (
                                          <div
                                            style={{
                                              position: 'absolute',
                                              left: `${segment.left + segment.width - 24}px`, // 4px отступ от правого края сегмента (20px иконка + 4px отступ)
                                              bottom: '4px', // Единый отступ снизу для всех значков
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
                                  }) : (
                                    // Fallback: если segments пустой, показываем базовый фон карточки
                                    <div
                                      style={{
                                        position: 'absolute',
                                        top: '0',
                                        bottom: '0',
                                        left: '0',
                                        width: '100%',
                                        backgroundColor: cardColor,
                                        opacity: bookingStatus === 'current' ? 1.0 : bookingStatus === 'future' ? 0.65 : 0.6,
                                        borderRadius: '6px',
                                        pointerEvents: 'auto',
                                        cursor: 'pointer'
                                      }}
                                      onClick={(e) => {
                                    e.stopPropagation();
                                    // При клике на пересаженную сессию открываем именно её, а не связанную новую
                                    setViewingBooking({ booking, pc });
                                  }}
                                    />
                                  )}
                                  
                                  {/* Единый информационный блок слева: таймер/время - всегда на одном месте, строго внутри карточки */}
                                  {timerText && (
                                    <div 
                                      className="absolute top-1 pointer-events-none z-[31]" 
                                      style={{ 
                                        left: '4px', // Отступ от левого края карточки
                                        maxWidth: `calc(${cardWidth}px - 8px)`, // Учитываем ширину карточки и отступы (4px слева + 4px справа)
                                        overflow: 'hidden'
                                      }}
                                    >
                                      {/* Компактная плашка времени: единые размеры для всех типов сессий (current, future, completed) */}
                                      <div className={`inline-block px-2.5 py-1 rounded-md backdrop-blur-sm shadow-lg max-w-full overflow-hidden text-ellipsis whitespace-nowrap ${
                                        bookingStatus === 'current' 
                                          ? 'bg-black/80 text-white' // Текущая - самый насыщенный
                                          : bookingStatus === 'future' 
                                            ? 'bg-black/60 text-white/90' // Будущая - чуть светлее
                                            : 'bg-black/50 text-white/70' // Прошедшая - нейтральный/приглушенный
                                      }`} style={{ minHeight: '24px', display: 'inline-flex', alignItems: 'center' }}>
                                        <div className="text-[13px] font-black tracking-tight" style={{ lineHeight: '1.2' }}>
                                          {timerText}
                                        </div>
                                      </div>
                                    </div>
                                  )}
                                    
                                  {/* Значок пересадки: в начале на новом ПК, в конце на старом ПК */}
                                  {booking.transferFromPcId && cardWidth >= 50 && (
                                    // Пересадка на новом ПК - значок в начале (слева, единый отступ снизу и слева)
                                    <div
                                      style={{
                                        position: 'absolute',
                                        left: '4px', // Единый отступ от левого края карточки
                                        bottom: '4px', // Единый отступ снизу для всех значков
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
                                          {/* Иконка пересадки: две стрелки по кругу (иконка обновления) */}
                                          <path 
                                            d="M3.5 6C3.5 4 5 2.5 8 2.5C11 2.5 12.5 4 12.5 6M12.5 10C12.5 12 11 13.5 8 13.5C5 13.5 3.5 12 3.5 10" 
                                            stroke={cardColor} 
                                            strokeWidth="2" 
                                            strokeLinecap="round" 
                                            strokeLinejoin="round" 
                                            fill="none"
                                          />
                                          <path 
                                            d="M2 6L3.5 4.5L5 6M11 10L12.5 11.5L14 10" 
                                            stroke={cardColor} 
                                            strokeWidth="2" 
                                            strokeLinecap="round" 
                                            strokeLinejoin="round" 
                                            fill="none"
                                          />
                                        </svg>
                                      </div>
                                    </div>
                                  )}
                                  {booking.isTransferred && booking.transferToPcId && cardWidth >= 50 && (
                                    // Пересадка на старом ПК - значок в конце (справа, единый отступ снизу и справа)
                                    <div
                                      style={{
                                        position: 'absolute',
                                        right: '4px', // Единый отступ от правого края карточки
                                        bottom: '4px', // Единый отступ снизу для всех значков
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
                                          {/* Иконка пересадки: две стрелки по кругу (иконка обновления) */}
                                          <path 
                                            d="M3.5 6C3.5 4 5 2.5 8 2.5C11 2.5 12.5 4 12.5 6M12.5 10C12.5 12 11 13.5 8 13.5C5 13.5 3.5 12 3.5 10" 
                                            stroke={cardColor} 
                                            strokeWidth="2" 
                                            strokeLinecap="round" 
                                            strokeLinejoin="round" 
                                            fill="none"
                                          />
                                          <path 
                                            d="M2 6L3.5 4.5L5 6M11 10L12.5 11.5L14 10" 
                                            stroke={cardColor} 
                                            strokeWidth="2" 
                                            strokeLinecap="round" 
                                            strokeLinejoin="round" 
                                            fill="none"
                                          />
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
      </div>

      {/* Tooltip при наведении на сессию - история сессии в формате временной линии */}
      {hoveredBooking && (() => {
        // Вычисляем позицию tooltip с учетом границ экрана
        const tooltipWidth = 330; // Примерная ширина tooltip
        const tooltipHeight = 400; // Примерная высота tooltip
        const offset = 15; // Отступ от курсора
        
        // Строим историю сессии
        const historyItems: Array<{
          type: 'base' | 'extension' | 'transfer';
          time: string;
          title: string;
          details: string;
          duration?: number;
          isTransfer?: boolean;
          transferFrom?: string;
          transferTo?: string;
        }> = [];
        
        // Извлекает длительность из названия пакета
        const extractDuration = (packageName: string): number | null => {
          if (!packageName) return null;
          const hourMatch = packageName.match(/(\d+(?:\.\d+)?)\s*час/i);
          const minuteMatch = packageName.match(/(\d+)\s*мин/i);
          let totalMinutes = 0;
          if (hourMatch) totalMinutes += Math.floor(parseFloat(hourMatch[1]) * 60);
          if (minuteMatch) totalMinutes += parseInt(minuteMatch[1]);
          return totalMinutes > 0 ? totalMinutes : null;
        };
        
        // Начальная сессия
        const baseDuration = extractDuration(hoveredBooking.booking.packageName || '');
        historyItems.push({
          type: 'base',
          time: hoveredBooking.booking.startTime,
          title: `"${hoveredBooking.booking.packageName || 'Тариф'}"`,
          details: `ПАКЕТ${baseDuration ? ` • ${baseDuration} мин` : ''}`,
          duration: baseDuration || undefined
        });
        
        // Продления
        if (hoveredBooking.booking.renewals && hoveredBooking.booking.renewals.length > 0) {
          hoveredBooking.booking.renewals.forEach((renewal) => {
            const renewalDuration = extractDuration(renewal.packageName);
            historyItems.push({
              type: 'extension',
              time: renewal.startTime,
              title: 'Продление',
              details: `+ ПАКЕТ${renewalDuration ? ` • ${renewalDuration} мин` : ''}`,
              duration: renewalDuration || undefined
            });
          });
        }
        
        // Пересадки
        if (hoveredBooking.booking.transferFromPcId) {
          const fromPc = pcs.find(p => p.id === hoveredBooking.booking.transferFromPcId);
          const toPc = hoveredBooking.pc;
          historyItems.push({
            type: 'transfer',
            time: hoveredBooking.booking.startTime,
            title: fromPc?.zone !== toPc.zone ? 'Смена зоны' : 'Смена места',
            details: 'ПЕРЕСАДКА',
            isTransfer: true,
            transferFrom: fromPc?.name,
            transferTo: toPc.name
          });
        }
        
        if (hoveredBooking.booking.isTransferred && hoveredBooking.booking.transferToPcId) {
          const fromPc = hoveredBooking.pc;
          const toPc = pcs.find(p => p.id === hoveredBooking.booking.transferToPcId);
          historyItems.push({
            type: 'transfer',
            time: hoveredBooking.booking.endTime || hoveredBooking.booking.startTime,
            title: fromPc.zone !== toPc?.zone ? 'Смена зоны' : 'Смена места',
            details: 'ПЕРЕСАДКА',
            isTransfer: true,
            transferFrom: fromPc.name,
            transferTo: toPc?.name
          });
        }
        
        // Сортируем по времени
        historyItems.sort((a, b) => {
          const [ah, am] = a.time.split(':').map(Number);
          const [bh, bm] = b.time.split(':').map(Number);
          return (ah * 60 + am) - (bh * 60 + bm);
        });
        
        // Вычисляем позицию tooltip с учетом границ экрана (используем уже объявленные переменные)
        let left = hoveredBooking.x;
        let top = hoveredBooking.y - offset;
        let transform = 'translate(-50%, -100%)';
        let arrowDirection = 'down'; // Направление стрелки
        
        // Проверяем, не выходит ли tooltip за правый край экрана
        if (left + tooltipWidth / 2 > window.innerWidth) {
          left = window.innerWidth - tooltipWidth / 2 - 10;
        }
        // Проверяем, не выходит ли tooltip за левый край экрана
        if (left - tooltipWidth / 2 < 0) {
          left = tooltipWidth / 2 + 10;
        }
        
        // Проверяем, не выходит ли tooltip за верхний край экрана
        if (top - tooltipHeight < 0) {
          top = hoveredBooking.y + offset;
          transform = 'translate(-50%, 0)';
          arrowDirection = 'up';
        }
        
        return (
          <div
            className="fixed z-[100] bg-white rounded-xl shadow-2xl p-4 pointer-events-none border border-gray-200"
            style={{
              left: `${left}px`,
              top: `${top}px`,
              transform: transform,
              minWidth: '300px',
              maxWidth: '360px',
              maxHeight: '80vh',
              overflowY: 'hidden'
            }}
          >
            {/* Клиент */}
            <div className="mb-3 pb-3 border-b border-gray-200">
              <div className="font-bold text-gray-900 text-base">{hoveredBooking.booking.customerName || 'Гость'}</div>
              <div className="text-sm text-gray-500">{hoveredBooking.booking.customerPhone || 'Не указан'}</div>
              {/* Статус */}
              <div className="flex items-center gap-2 mt-2 pt-2 border-t border-gray-100">
                {(() => {
                  const now = new Date();
                  const [sh, sm] = hoveredBooking.booking.startTime.split(':').map(Number);
                  const [eh, em] = (hoveredBooking.booking.endTime || '').split(':').map(Number);
                  const startDate = new Date();
                  startDate.setHours(sh, sm, 0, 0);
                  const endDate = new Date();
                  if (eh !== undefined && em !== undefined) {
                    endDate.setHours(eh, em, 0, 0);
                    if (endDate.getTime() <= startDate.getTime()) {
                      endDate.setDate(endDate.getDate() + 1);
                    }
                  }
                  const isCompleted = hoveredBooking.booking.isCompleted || (hoveredBooking.booking.isTransferred && now.getTime() > endDate.getTime());
                  const isLive = hoveredBooking.booking.isRetention 
                    ? (now.getTime() >= startDate.getTime())
                    : (now.getTime() >= startDate.getTime() && now.getTime() < endDate.getTime());
                  const isFuture = now.getTime() < startDate.getTime();
                  
                  if (isLive) {
                    return (
                      <>
                        <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                        <span className="text-xs font-bold text-green-600">Активная</span>
                      </>
                    );
                  }
                  if (isFuture) {
                    return (
                      <>
                        <div className="w-2 h-2 bg-amber-500 rounded-full"></div>
                        <span className="text-xs font-bold text-amber-600">Будущая</span>
                      </>
                    );
                  }
                  if (isCompleted) {
                    return (
                      <>
                        <div className="w-2 h-2 bg-gray-500 rounded-full"></div>
                        <span className="text-xs font-bold text-gray-600">Завершена</span>
                      </>
                    );
                  }
                  return null;
                })()}
              </div>
                                      </div>
            
            {/* История сессии */}
            <div className="space-y-1">
              <div className="flex items-center gap-2 mb-3">
                <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span className="text-xs text-gray-400 uppercase tracking-wider font-semibold">ИСТОРИЯ СЕССИИ</span>
                                      </div>
              
              {/* Временная линия */}
              <div className="relative pl-6">
                {/* Вертикальная линия */}
                <div className="absolute left-2 top-0 bottom-0 w-0.5 bg-gray-300"></div>
                
                {/* События */}
                {historyItems.map((item, idx) => (
                  <div key={idx} className="relative mb-4 last:mb-0">
                    {/* Точка на линии */}
                    <div className={`absolute left-2 top-1.5 transform -translate-x-1/2 w-3 h-3 rounded-full ${
                      item.isTransfer 
                        ? 'bg-black border-2 border-white' 
                        : item.type === 'extension'
                        ? 'bg-gray-400 border-2 border-white'
                        : 'bg-gray-400'
                    }`}>
                      {item.isTransfer && (
                        <div className="absolute inset-0 flex items-center justify-center">
                          <svg width="12" height="12" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <path 
                              d="M3.5 6C3.5 4 5 2.5 8 2.5C11 2.5 12.5 4 12.5 6M12.5 10C12.5 12 11 13.5 8 13.5C5 13.5 3.5 12 3.5 10" 
                              stroke="white" 
                              strokeWidth="1.5" 
                              strokeLinecap="round" 
                              strokeLinejoin="round" 
                              fill="none"
                            />
                            <path 
                              d="M2 6L3.5 4.5L5 6M11 10L12.5 11.5L14 10" 
                              stroke="white" 
                              strokeWidth="1.5" 
                              strokeLinecap="round" 
                              strokeLinejoin="round" 
                              fill="none"
                            />
                          </svg>
                                      </div>
                                    )}
                      {item.type === 'extension' && (
                        <div className="absolute inset-0 flex items-center justify-center">
                          <svg width="8" height="8" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <path d="M6 4L10 8L6 12" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
                          </svg>
                        </div>
                      )}
                                  </div>
                    
                    {/* Контент события */}
                    <div className="pl-3">
                      <div className="font-bold text-gray-900 text-sm mb-0.5">{item.title}</div>
                      <div className="text-xs text-gray-500 mb-1">
                        {item.time} • {item.details}
                      </div>
                      {item.isTransfer && item.transferFrom && item.transferTo && (
                        <div className="text-xs text-gray-400 bg-gray-50 px-2 py-1 rounded inline-block">
                          {item.transferFrom} ⇄ {item.transferTo}
                                </div>
                              )}
                            </div>
                  </div>
                ))}
            </div>
          </div>
            
            {/* Стрелка вниз (только если tooltip сверху) */}
            {arrowDirection === 'down' && (
              <div className="absolute left-1/2 bottom-0 transform -translate-x-1/2 translate-y-full w-0 h-0 border-l-4 border-r-4 border-t-8 border-transparent border-t-white"></div>
            )}
            {/* Стрелка вверх (если tooltip снизу) */}
            {arrowDirection === 'up' && (
              <div className="absolute left-1/2 top-0 transform -translate-x-1/2 -translate-y-full w-0 h-0 border-l-4 border-r-4 border-b-8 border-transparent border-b-white"></div>
            )}
          </div>
        );
      })()}

      {viewingBooking && (
        <SessionDetailsModal 
          booking={viewingBooking.booking} 
          pc={viewingBooking.pc} 
          onClose={() => setViewingBooking(null)} 
          seconds={seconds}
          allPcs={pcs}
          onTransfer={onTransferBooking}
          onCancel={onRemoveBooking}
          onChangePc={onChangePcBooking}
              horizonMinutes={horizonMinutes}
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
        <div className="flex-1 flex flex-col min-h-0 overflow-auto bg-gray-50">
          <div className="max-w-2xl mx-auto w-full p-8">
            <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-8">
              <h2 className="text-2xl font-black text-gray-900 mb-2">Настройки</h2>
              <p className="text-sm text-gray-500 mb-8">Управление параметрами системы</p>
              
              <div className="space-y-6">
                <div className="border-b border-gray-100 pb-6">
                  <h3 className="text-lg font-bold text-gray-900 mb-4">Удержание сессий</h3>
                  <p className="text-sm text-gray-600 mb-4">Установите горизонт удержания для длинных сессий (безлимит и абонементы)</p>
                  <button 
                    onClick={() => {
                      setHorizonHours(Math.floor(horizonMinutes / 60));
                      setHorizonMins(horizonMinutes % 60);
                      setShowHorizonModal(true);
                    }}
                    className="px-6 py-3 bg-gray-50 text-gray-700 border border-gray-200 rounded-xl text-[14px] font-bold hover:bg-gray-100 transition-all shadow-sm"
                  >
                    Удержание: {Math.floor(horizonMinutes / 60)}ч{horizonMinutes % 60 > 0 ? ` ${horizonMinutes % 60}мин` : ''}
                  </button>
                </div>
                
                <div className="border-b border-gray-100 pb-6">
                  <h3 className="text-lg font-bold text-gray-900 mb-4">Статус "Свободен на"</h3>
                  <p className="text-sm text-gray-600 mb-4">Установите порог времени до следующей брони, при котором будет показываться статус "Свободен на" с обратным отсчетом</p>
                  <button 
                    onClick={() => {
                      setFreeStatusHours(Math.floor(freeStatusThresholdMinutes / 60));
                      setFreeStatusMins(freeStatusThresholdMinutes % 60);
                      setShowFreeStatusModal(true);
                    }}
                    className="px-6 py-3 bg-gray-50 text-gray-700 border border-gray-200 rounded-xl text-[14px] font-bold hover:bg-gray-100 transition-all shadow-sm"
                  >
                    Порог: {Math.floor(freeStatusThresholdMinutes / 60)}ч{freeStatusThresholdMinutes % 60 > 0 ? ` ${freeStatusThresholdMinutes % 60}мин` : ''}
                  </button>
                </div>
                
                <div className="border-b border-gray-100 pb-6">
                  <h3 className="text-lg font-bold text-gray-900 mb-4">Обслуживание при отключении защиты</h3>
                  <p className="text-sm text-gray-600 mb-4">Установите длительность периода обслуживания, который будет создаваться автоматически при отключении защиты ПК</p>
                  <button 
                    onClick={() => {
                      const hours = Math.floor(protectionDisableMaintenanceMinutes / 60);
                      const mins = protectionDisableMaintenanceMinutes % 60;
                      setProtectionDisableHours(hours);
                      setProtectionDisableMins(mins);
                      setShowProtectionDisableModal(true);
                    }}
                    className="px-6 py-3 bg-gray-50 text-gray-700 border border-gray-200 rounded-xl text-[14px] font-bold hover:bg-gray-100 transition-all shadow-sm"
                  >
                    Длительность: {Math.floor(protectionDisableMaintenanceMinutes / 60)}ч{protectionDisableMaintenanceMinutes % 60 > 0 ? ` ${protectionDisableMaintenanceMinutes % 60}мин` : ''}
                  </button>
                </div>
              </div>
             </div>
           </div>
        </div>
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

      {/* Модальное окно легенды карты бронирования */}
      {showLegendModal && (
        <div className="fixed inset-0 z-[600] flex items-center justify-center bg-black/70 backdrop-blur-md p-4 animate-in fade-in duration-200" onClick={() => setShowLegendModal(false)}>
          <div className="bg-white w-full max-w-2xl rounded-[32px] shadow-2xl overflow-hidden flex flex-col max-h-[90vh] scale-in-center" onClick={(e) => e.stopPropagation()}>
            <div className="px-8 py-6 border-b border-gray-100 flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-black text-gray-900">Легенда карты бронирования</h2>
                <p className="text-sm text-gray-500 mt-1">Статусы сессий и их визуальное представление</p>
              </div>
              <button
                onClick={() => setShowLegendModal(false)}
                className="w-10 h-10 flex items-center justify-center text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-xl transition-all"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            
            <div className="px-8 py-6 overflow-y-auto flex-1 space-y-6">
              {/* Статусы сессий */}
              <div>
                <h3 className="text-lg font-bold text-gray-900 mb-4">Статусы сессий</h3>
                <div className="space-y-3">
                  {/* Текущая сессия */}
                  <div className="flex items-start gap-4 p-4 bg-gray-50 rounded-xl border border-gray-200">
                    <div className="w-16 h-12 rounded-lg shrink-0" style={{ backgroundColor: '#10b981', opacity: 1.0 }}></div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-base font-bold text-gray-900">Текущая сессия</span>
                        <span className="px-2 py-0.5 bg-green-100 text-green-700 text-xs font-bold rounded">Активная</span>
                      </div>
                      <p className="text-sm text-gray-600 mb-2">Сессия идет прямо сейчас. Цвет: <span className="font-bold">зеленый (emerald-500)</span></p>
                      <ul className="text-xs text-gray-500 space-y-1">
                        <li>• Отображает таймер: "Осталось" (для обычных) или "Длительность" (для безлимитных/длинных)</li>
                        <li>• Время начала сессии отображается слева вверху</li>
                        <li>• Может содержать сегменты: базовый период (solid), продление (hatched), прошедшее время (solid), удержание (dotted)</li>
                      </ul>
                    </div>
                  </div>

                  {/* Будущая сессия */}
                  <div className="flex items-start gap-4 p-4 bg-gray-50 rounded-xl border border-gray-200">
                    <div className="w-16 h-12 rounded-lg shrink-0" style={{ backgroundColor: '#f59e0b', opacity: 0.65 }}></div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-base font-bold text-gray-900">Будущая сессия</span>
                        <span className="px-2 py-0.5 bg-amber-100 text-amber-700 text-xs font-bold rounded">Запланирована</span>
                      </div>
                      <p className="text-sm text-gray-600 mb-2">Сессия запланирована на будущее. Цвет: <span className="font-bold">оранжевый (amber-500)</span></p>
                      <ul className="text-xs text-gray-500 space-y-1">
                        <li>• Отображает только время начала (без таймера)</li>
                        <li>• Более приглушенный цвет (opacity: 0.65)</li>
                        <li>• Та же высота, что и текущие сессии</li>
                      </ul>
                    </div>
                  </div>

                  {/* Завершенная сессия */}
                  <div className="flex items-start gap-4 p-4 bg-gray-50 rounded-xl border border-gray-200">
                    <div className="w-16 h-12 rounded-lg shrink-0" style={{ backgroundColor: '#94a3b8', opacity: 0.6 }}></div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-base font-bold text-gray-900">Завершенная сессия</span>
                        <span className="px-2 py-0.5 bg-gray-100 text-gray-700 text-xs font-bold rounded">История</span>
                      </div>
                      <p className="text-sm text-gray-600 mb-2">Сессия уже завершилась. Цвет: <span className="font-bold">серый (slate-400)</span></p>
                      <ul className="text-xs text-gray-500 space-y-1">
                        <li>• Отображает время начала и окончания: "начало — конец"</li>
                        <li>• Нейтральный приглушенный цвет (opacity: 0.6)</li>
                        <li>• Визуально читается как история</li>
                      </ul>
                    </div>
                  </div>
                </div>
              </div>

              {/* Сегменты карточек */}
              <div>
                <h3 className="text-lg font-bold text-gray-900 mb-4">Сегменты карточек</h3>
                <div className="space-y-3">
                  {/* Base сегмент */}
                  <div className="flex items-start gap-4 p-4 bg-gray-50 rounded-xl border border-gray-200">
                    <div className="w-16 h-12 rounded-lg shrink-0 bg-gradient-to-r from-emerald-400 to-emerald-600"></div>
                    <div className="flex-1">
                      <span className="text-base font-bold text-gray-900 block mb-1">Base (Основной период)</span>
                      <p className="text-sm text-gray-600 mb-2">Сплошная заливка. Купленный базовый тариф.</p>
                    </div>
                  </div>

                  {/* Extension сегмент */}
                  <div className="flex items-start gap-4 p-4 bg-gray-50 rounded-xl border border-gray-200">
                    <div className="w-16 h-12 rounded-lg shrink-0" style={{
                      backgroundImage: 'repeating-linear-gradient(45deg, transparent, transparent 4px, rgba(255,255,255,0.3) 4px, rgba(255,255,255,0.3) 8px)',
                      backgroundColor: '#10b981',
                      opacity: 0.75
                    }}></div>
                    <div className="flex-1">
                      <span className="text-base font-bold text-gray-900 block mb-1">Extension (Продление)</span>
                      <p className="text-sm text-gray-600 mb-2">Диагональная штриховка. Продление базового тарифа. Соединяется с base стрелкой.</p>
                    </div>
                  </div>

                  {/* Played сегмент */}
                  <div className="flex items-start gap-4 p-4 bg-gray-50 rounded-xl border border-gray-200">
                    <div className="w-16 h-12 rounded-lg shrink-0 bg-gradient-to-r from-emerald-400 to-emerald-600"></div>
                    <div className="flex-1">
                      <span className="text-base font-bold text-gray-900 block mb-1">Played (Прошедшее время)</span>
                      <p className="text-sm text-gray-600 mb-2">Сплошная заливка. Время, которое клиент уже отыграл. Используется для безлимитных и длинных сессий.</p>
                    </div>
                  </div>

                  {/* Hold сегмент */}
                  <div className="flex items-start gap-4 p-4 bg-gray-50 rounded-xl border border-gray-200">
                    <div className="w-16 h-12 rounded-lg shrink-0" style={{
                      backgroundImage: 'repeating-linear-gradient(90deg, transparent, transparent 3px, rgba(0,0,0,0.2) 3px, rgba(0,0,0,0.2) 6px)',
                      backgroundColor: '#10b981',
                      opacity: 0.7
                    }}></div>
                    <div className="flex-1">
                      <span className="text-base font-bold text-gray-900 block mb-1">Hold (Окно удержания)</span>
                      <p className="text-sm text-gray-600 mb-2">Вертикальная штриховка. Скользящее окно удержания (по умолчанию 12 часов от текущего времени). Применяется для безлимитных и длинных сессий (&gt;12 часов).</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Особенности */}
              <div>
                <h3 className="text-lg font-bold text-gray-900 mb-4">Особенности системы</h3>
                <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 space-y-2">
                  <div className="flex items-start gap-2">
                    <svg className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <p className="text-sm text-blue-900"><span className="font-bold">Скользящее удержание:</span> Окно удержания всегда отсчитывается от текущего времени (now + N часов), а не от начала сессии. Это позволяет динамически обрезать удержание при появлении будущих броней.</p>
                  </div>
                  <div className="flex items-start gap-2">
                    <svg className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <p className="text-sm text-blue-900"><span className="font-bold">Одна карточка на сессию:</span> Все продления и сегменты отображаются внутри одной карточки. Продления визуально соединяются стрелкой, а не отображаются как отдельные карточки.</p>
                  </div>
                  <div className="flex items-start gap-2">
                    <svg className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <p className="text-sm text-blue-900"><span className="font-bold">Цвет зависит от статуса:</span> Цвет карточки определяется только статусом во времени (current / future / completed), а не типом тарифа. Все текущие сессии имеют одинаковый зеленый цвет.</p>
                  </div>
                  <div className="flex items-start gap-2">
                    <svg className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <p className="text-sm text-blue-900"><span className="font-bold">Единая высота:</span> Все карточки (текущие, будущие, завершенные) и все сегменты имеют одинаковую высоту. Отличия только в стиле заливки и opacity.</p>
                  </div>
                </div>
              </div>

              {/* Линия "сейчас" */}
              <div>
                <h3 className="text-lg font-bold text-gray-900 mb-4">Элементы таймлайна</h3>
                <div className="space-y-3">
                  <div className="flex items-start gap-4 p-4 bg-gray-50 rounded-xl border border-gray-200">
                    <div className="w-16 h-12 relative shrink-0">
                      <div className="absolute top-0 bottom-0 left-1/2 w-[1px] bg-red-500/60"></div>
                      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-2.5 h-2.5 bg-red-500/70 rounded-full border border-white/50"></div>
                    </div>
                    <div className="flex-1">
                      <span className="text-base font-bold text-gray-900 block mb-1">Линия "Сейчас"</span>
                      <p className="text-sm text-gray-600">Тонкая красная вертикальная линия с точкой указывает текущее время на таймлайне. Обновляется в реальном времени.</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            
            <div className="px-8 py-4 border-t border-gray-100 bg-gray-50">
              <button
                onClick={() => setShowLegendModal(false)}
                className="w-full px-6 py-3 bg-gray-900 text-white rounded-xl text-[14px] font-black hover:bg-gray-800 transition-all"
              >
                Закрыть
              </button>
            </div>
          </div>
        </div>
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
          // Определяем цвет на основе времени (будущие - оранжеватые)
          const now = new Date();
          const [sh, sm] = data.startTime.split(':').map(Number);
          const startDate = new Date();
          startDate.setHours(sh, sm, 0, 0);
          const isFuture = now.getTime() < startDate.getTime();
          const bookingColor = isFuture ? 'bg-amber-500' : (data.type === 'Обслуживание' ? 'bg-slate-500' : 'bg-emerald-600');
          
          // Если "удержание", устанавливаем флаг и время окончания далеко вперед
          let endTime = data.endTime;
          let isRetention = false;
          let retentionBufferMinutes = horizonMinutes; // Используем текущее значение настройки удержания
          if (data.retention) {
            // Для удержания устанавливаем время окончания на конец дня, но флаг isRetention покажет, что это удержание
            // Реальное окончание будет вычисляться динамически
            endTime = '23:59';
            isRetention = true;
            retentionBufferMinutes = horizonMinutes; // Используем текущее значение настройки удержания
          }
          
          // Вычисляем правильное время окончания с учетом перехода через полночь
          let finalEndTime = endTime;
          // Для удержания не нужно пересчитывать время, оставляем как есть
          if (!isRetention && endTime !== '23:59' && endTime !== 'бессрочное') {
            const [sh, sm] = data.startTime.split(':').map(Number);
            const [eh, em] = endTime.split(':').map(Number);
            const startMins = sh * 60 + sm;
            let endMins = eh * 60 + em;
            
            // Если время окончания меньше времени начала, значит перешли через полночь
            if (endMins < startMins) {
              // Время окончания в следующем дне - это нормально, оставляем как есть
              finalEndTime = endTime;
            } else {
              // Проверяем, не превышает ли длительность 24 часа
              const durationMins = endMins - startMins;
              if (durationMins >= 1440) {
                // Длительность >= 24 часов, значит окончание в следующем дне
                finalEndTime = endTime;
              } else {
                finalEndTime = endTime;
              }
            }
          }
          
          // Преобразуем дату из формата DD.MM.YYYY в YYYY-MM-DD
          let bookingDate: string | undefined = undefined;
          if (data.date) {
            const [day, month, year] = data.date.split('.');
            bookingDate = `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
          }
          
          const targetPcId = data.pcId || selectedCell?.pcId || 'pc-n-1';
          
          // Проверяем режим ПК: блокируем бронирование в период обслуживания
          // Для резерва администратор может создавать брони (проверка только для обслуживания)
          const pcPeriods = pcModePeriods.filter(p => p.pcId === targetPcId);
          if (pcPeriods.length > 0) {
            // Определяем дату и время начала новой брони
            let newBookingStartDate: Date;
            if (bookingDate) {
              const [year, month, day] = bookingDate.split('-').map(Number);
              const [sh, sm] = data.startTime.split(':').map(Number);
              newBookingStartDate = new Date(year, month - 1, day, sh, sm, 0);
            } else {
              newBookingStartDate = new Date(currentTime);
              const [sh, sm] = data.startTime.split(':').map(Number);
              newBookingStartDate.setHours(sh, sm, 0, 0);
              if (newBookingStartDate.getTime() < currentTime.getTime() - 12 * 60 * 60 * 1000) {
                newBookingStartDate.setDate(newBookingStartDate.getDate() + 1);
              }
            }
            
            // Определяем дату и время окончания новой брони
            let newBookingEndDate: Date;
            if (isRetention) {
              newBookingEndDate = new Date(newBookingStartDate);
              newBookingEndDate.setHours(23, 59, 59, 999);
            } else if (finalEndTime) {
              const [eh, em] = finalEndTime.split(':').map(Number);
              if (bookingDate) {
                const [year, month, day] = bookingDate.split('-').map(Number);
                newBookingEndDate = new Date(year, month - 1, day, eh, em, 0);
                if (newBookingEndDate.getTime() <= newBookingStartDate.getTime()) {
                  newBookingEndDate.setDate(newBookingEndDate.getDate() + 1);
                }
              } else {
                newBookingEndDate = new Date(newBookingStartDate);
                newBookingEndDate.setHours(eh, em, 0, 0);
                if (newBookingEndDate.getTime() <= newBookingStartDate.getTime()) {
                  newBookingEndDate.setDate(newBookingEndDate.getDate() + 1);
                }
              }
            } else {
              newBookingEndDate = new Date(newBookingStartDate);
            }
            
            // Проверяем пересечение с периодами обслуживания (резерв не блокирует для админа)
            // Учитываем удержание после периода обслуживания (скользящее окно от текущего времени)
            const now = new Date();
            const maintenancePeriod = pcPeriods.find(period => {
              if (period.type !== 'maintenance') return false;
              const periodFrom = new Date(period.from);
              const periodTo = new Date(period.to);
              
              // Проверяем пересечение с самим периодом обслуживания
              const intersectsPeriod = newBookingStartDate.getTime() < periodTo.getTime() && newBookingEndDate.getTime() > periodFrom.getTime();
              if (intersectsPeriod) return true;
              
              // Проверяем удержание для активного периода обслуживания (скользящее окно от текущего времени)
              // Удержание работает только пока период активен, всегда отсчитывается от текущего времени (линия "сейчас")
              const isPeriodActive = now.getTime() >= periodFrom.getTime() && now.getTime() < periodTo.getTime();
              
              if (isPeriodActive) {
                // Удержание: от текущего времени (линия "сейчас") до (текущее время + protectionDisableMaintenanceMinutes)
                // Это скользящее окно - всегда отсчитывается от текущего момента, а не от начала/окончания периода
                const retentionEnd = new Date(now.getTime() + protectionDisableMaintenanceMinutes * 60 * 1000);
                // Проверяем пересечение новой брони с окном удержания
                const intersectsRetention = newBookingStartDate.getTime() < retentionEnd.getTime() && newBookingEndDate.getTime() > now.getTime();
                if (intersectsRetention) return true;
              }
              // Если период обслуживания уже закончился - удержание не действует (прошедшее время)
              
              return false;
            });
            
            if (maintenancePeriod) {
              setBookingError('Нельзя создать бронь: устройство находится в режиме обслуживания или в периоде удержания после обслуживания.');
              return;
            }
          }
          
          // Проверяем пересечение времени перед созданием брони
          const overlapCheck = checkTimeOverlap({
            pcId: data.pcId || selectedCell?.pcId || 'pc-n-1',
            startTime: data.startTime,
            endTime: finalEndTime,
            date: bookingDate,
            isRetention: isRetention
          });
          
          if (overlapCheck.hasOverlap && overlapCheck.conflictingBooking) {
            setBookingError(`Время бронирования пересекается с существующей сессией (${overlapCheck.conflictingBooking.customerName}). Выберите другое время.`);
            return;
          }
          
          setBookingError(null);
          onAddBooking({ 
            id: Math.random().toString(36).substr(2, 9), 
            pcId: data.pcId || selectedCell?.pcId || 'pc-n-1', 
            customerName: data.customerName || data.client || 'Гость', 
            customerPhone: data.customerPhone || undefined,
            packageName: data.packageName || 'Пакет 3 часа', 
            startTime: data.startTime, 
            endTime: finalEndTime,
            date: bookingDate,
            color: bookingColor, 
            type: data.type === 'Обслуживание' ? 'Service' : 'Session',
            isRetention: isRetention,
            retentionBufferMinutes: isRetention ? retentionBufferMinutes : undefined
          }); 
          setIsModalOpen(false); 
        }} 
        initialData={selectedCell} 
        allPcs={pcs}
        bookings={bookings}
        freeStatusThresholdMinutes={freeStatusThresholdMinutes}
      />}
      
      {/* Модалка настройки горизонта удержания */}
      {showHorizonModal && (
        <div className="fixed inset-0 z-[400] flex items-center justify-center bg-black/60 backdrop-blur-md p-4 animate-in fade-in duration-200">
          <div className="bg-white w-full max-w-md rounded-[32px] shadow-2xl overflow-hidden flex flex-col scale-in-center">
            <div className="px-8 py-6 border-b border-gray-100">
              <h2 className="text-2xl font-black text-gray-900">Настройка удержания</h2>
              <p className="text-sm text-gray-500 mt-2">Установите горизонт удержания для длинных сессий</p>
            </div>
            
            <div className="px-8 py-6 space-y-6">
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-4 text-center">
                  Горизонт удержания
                </label>
                
                <div className="flex items-center justify-center gap-6">
                  {/* Часы */}
                  <div className="flex flex-col items-center">
                    <label className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Часы</label>
                    <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 flex flex-col items-center gap-2 shadow-sm">
                      <button
                        onClick={() => {
                          if (horizonHours < 24) {
                            setHorizonHours(horizonHours + 1);
                          }
                        }}
                        disabled={horizonHours >= 24}
                        className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-white transition-all disabled:opacity-30 disabled:cursor-not-allowed"
                      >
                        <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 15l7-7 7 7" />
                        </svg>
                      </button>
                      <div className="text-3xl font-black text-gray-900 min-w-[60px] text-center">
                        {horizonHours.toString().padStart(2, '0')}
                      </div>
                      <button
                        onClick={() => {
                          const newHours = Math.max(0, horizonHours - 1);
                          setHorizonHours(newHours);
                          // Если часы стали 0, проверяем минимальное значение
                          if (newHours === 0 && horizonMins < 60) {
                            setHorizonMins(60);
                          }
                        }}
                        disabled={horizonHours === 0 && horizonMins <= 60}
                        className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-white transition-all disabled:opacity-30 disabled:cursor-not-allowed"
                      >
                        <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 9l-7 7-7-7" />
                        </svg>
                      </button>
                    </div>
                  </div>
                  
                  <div className="text-2xl font-black text-gray-400 pt-8">:</div>
                  
                  {/* Минуты */}
                  <div className="flex flex-col items-center">
                    <label className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Минуты</label>
                    <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 flex flex-col items-center gap-2 shadow-sm">
                      <button
                        onClick={() => {
                          let newMins = horizonMins + 15;
                          if (newMins >= 60) {
                            if (horizonHours < 24) {
                              setHorizonHours(horizonHours + 1);
                              newMins = newMins - 60;
                            } else {
                              newMins = 0;
                            }
                          }
                          setHorizonMins(newMins);
                        }}
                        disabled={horizonHours >= 24 && horizonMins >= 45}
                        className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-white transition-all disabled:opacity-30 disabled:cursor-not-allowed"
                      >
                        <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 15l7-7 7 7" />
                        </svg>
                      </button>
                      <div className="text-3xl font-black text-gray-900 min-w-[60px] text-center">
                        {horizonMins.toString().padStart(2, '0')}
                      </div>
                      <button
                        onClick={() => {
                          let newMins = horizonMins - 15;
                          let newHours = horizonHours;
                          
                          if (newMins < 0) {
                            if (newHours > 0) {
                              newHours = newHours - 1;
                              newMins = 60 + newMins;
                            } else {
                              newMins = 0;
                            }
                          }
                          
                          // Проверяем минимальное значение (1 час = 60 минут)
                          const totalMinutes = (newHours * 60) + newMins;
                          if (totalMinutes >= 60) {
                            setHorizonHours(newHours);
                            setHorizonMins(newMins);
                          } else {
                            // Если меньше 60 минут, устанавливаем минимум: 1 час
                            setHorizonHours(1);
                            setHorizonMins(0);
                          }
                        }}
                        disabled={(horizonHours === 0 && horizonMins <= 0) || (horizonHours === 1 && horizonMins === 0)}
                        className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-white transition-all disabled:opacity-30 disabled:cursor-not-allowed"
                      >
                        <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 9l-7 7-7-7" />
                        </svg>
                      </button>
                    </div>
                  </div>
                </div>
                
                <p className="text-xs text-gray-500 mt-4 text-center">
                  Минимум: 1 час, Максимум: 24 часа
                </p>
              </div>
              
              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => {
                    const totalMinutes = horizonHours * 60 + horizonMins;
                    if (totalMinutes >= 60 && totalMinutes <= 1440) {
                      setHorizonMinutes(totalMinutes);
                      setShowHorizonModal(false);
                    } else {
                      alert('Значение должно быть от 60 до 1440 минут');
                    }
                  }}
                  className="flex-1 px-6 py-3 bg-blue-600 text-white rounded-xl text-[14px] font-black hover:bg-blue-700 transition-all"
                >
                  Сохранить
                </button>
                <button
                  onClick={() => {
                    setShowHorizonModal(false);
                  }}
                  className="flex-1 px-6 py-3 bg-gray-100 text-gray-700 rounded-xl text-[14px] font-black hover:bg-gray-200 transition-all"
                >
                  Отмена
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Модалка настройки порога "Свободен на" */}
      {showFreeStatusModal && (
        <div className="fixed inset-0 z-[400] flex items-center justify-center bg-black/60 backdrop-blur-md p-4 animate-in fade-in duration-200">
          <div className="bg-white w-full max-w-md rounded-[32px] shadow-2xl overflow-hidden flex flex-col scale-in-center">
            <div className="px-8 py-6 border-b border-gray-100">
              <h2 className="text-2xl font-black text-gray-900">Настройка статуса "Свободен на"</h2>
              <p className="text-sm text-gray-500 mt-2">Установите порог времени до следующей брони, при котором будет показываться статус "Свободен на" с обратным отсчетом</p>
            </div>
            
            <div className="px-8 py-6 space-y-6">
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-4 text-center">
                  Порог времени
                </label>
                
                <div className="flex items-center justify-center gap-6">
                  {/* Часы */}
                  <div className="flex flex-col items-center">
                    <label className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Часы</label>
                    <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 flex flex-col items-center gap-2 shadow-sm">
                      <button
                        onClick={() => {
                          if (freeStatusHours < 24) {
                            setFreeStatusHours(freeStatusHours + 1);
                          }
                        }}
                        disabled={freeStatusHours >= 24}
                        className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-white transition-all disabled:opacity-30 disabled:cursor-not-allowed"
                      >
                        <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 15l7-7 7 7" />
                        </svg>
                      </button>
                      <div className="text-3xl font-black text-gray-900 min-w-[60px] text-center">
                        {freeStatusHours.toString().padStart(2, '0')}
                      </div>
                      <button
                        onClick={() => {
                          const newHours = Math.max(0, freeStatusHours - 1);
                          setFreeStatusHours(newHours);
                        }}
                        disabled={freeStatusHours === 0 && freeStatusMins === 0}
                        className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-white transition-all disabled:opacity-30 disabled:cursor-not-allowed"
                      >
                        <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 9l-7 7-7-7" />
                        </svg>
                      </button>
                    </div>
                  </div>
                  
                  <div className="text-2xl font-black text-gray-400 pt-8">:</div>
                  
                  {/* Минуты */}
                  <div className="flex flex-col items-center">
                    <label className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Минуты</label>
                    <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 flex flex-col items-center gap-2 shadow-sm">
                      <button
                        onClick={() => {
                          let newMins = freeStatusMins + 15;
                          if (newMins >= 60) {
                            if (freeStatusHours < 24) {
                              setFreeStatusHours(freeStatusHours + 1);
                              newMins = newMins - 60;
                            } else {
                              newMins = 0;
                            }
                          }
                          setFreeStatusMins(newMins);
                        }}
                        disabled={freeStatusHours >= 24 && freeStatusMins >= 45}
                        className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-white transition-all disabled:opacity-30 disabled:cursor-not-allowed"
                      >
                        <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 15l7-7 7 7" />
                        </svg>
                      </button>
                      <div className="text-3xl font-black text-gray-900 min-w-[60px] text-center">
                        {freeStatusMins.toString().padStart(2, '0')}
                      </div>
                      <button
                        onClick={() => {
                          let newMins = freeStatusMins - 15;
                          let newHours = freeStatusHours;
                          
                          if (newMins < 0) {
                            if (newHours > 0) {
                              newHours = newHours - 1;
                              newMins = 60 + newMins;
                            } else {
                              newMins = 0;
                            }
                          }
                          
                          // Проверяем минимальное значение (0 минут - можно отключить)
                          const totalMinutes = (newHours * 60) + newMins;
                          if (totalMinutes >= 0) {
                            setFreeStatusHours(newHours);
                            setFreeStatusMins(newMins);
                          } else {
                            setFreeStatusHours(0);
                            setFreeStatusMins(0);
                          }
                        }}
                        disabled={freeStatusHours === 0 && freeStatusMins <= 0}
                        className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-white transition-all disabled:opacity-30 disabled:cursor-not-allowed"
                      >
                        <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 9l-7 7-7-7" />
                        </svg>
                      </button>
                    </div>
                  </div>
                </div>
                
                <p className="text-xs text-gray-500 mt-4 text-center">
                  Минимум: 0 минут (отключено), Максимум: 24 часа
                </p>
              </div>
              
              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => {
                    const totalMinutes = freeStatusHours * 60 + freeStatusMins;
                    if (totalMinutes >= 0 && totalMinutes <= 1440) {
                      setFreeStatusThresholdMinutes(totalMinutes);
                      setShowFreeStatusModal(false);
                    } else {
                      alert('Значение должно быть от 0 до 1440 минут');
                    }
                  }}
                  className="flex-1 px-6 py-3 bg-blue-600 text-white rounded-xl text-[14px] font-black hover:bg-blue-700 transition-all"
                >
                  Сохранить
                </button>
                <button
                  onClick={() => {
                    setShowFreeStatusModal(false);
                  }}
                  className="flex-1 px-6 py-3 bg-gray-100 text-gray-700 rounded-xl text-[14px] font-black hover:bg-gray-200 transition-all"
                >
                  Отмена
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Модальное окно настройки времени обслуживания при отключении защиты */}
      {showProtectionDisableModal && (
        <div className="fixed inset-0 z-[400] flex items-center justify-center bg-black/60 backdrop-blur-md p-4 animate-in fade-in duration-200">
          <div className="bg-white w-full max-w-md rounded-[32px] shadow-2xl overflow-hidden flex flex-col scale-in-center">
            <div className="px-8 py-6 border-b border-gray-100">
              <h2 className="text-2xl font-black text-gray-900">Настройка обслуживания при отключении защиты</h2>
              <p className="text-sm text-gray-500 mt-2">Установите длительность периода обслуживания, который будет создаваться автоматически при отключении защиты ПК</p>
            </div>
            
            <div className="px-8 py-6 space-y-6">
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-4 text-center">
                  Длительность обслуживания
                </label>
                
                <div className="flex items-center justify-center gap-6">
                  {/* Часы */}
                  <div className="flex flex-col items-center">
                    <label className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Часы</label>
                    <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 flex flex-col items-center gap-2 shadow-sm">
                      <button
                        onClick={() => {
                          if (protectionDisableHours < 24) {
                            setProtectionDisableHours(protectionDisableHours + 1);
                          }
                        }}
                        disabled={protectionDisableHours >= 24}
                        className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-white transition-all disabled:opacity-30 disabled:cursor-not-allowed"
                      >
                        <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 15l7-7 7 7" />
                        </svg>
                      </button>
                      <div className="text-3xl font-black text-gray-900 min-w-[60px] text-center">
                        {protectionDisableHours.toString().padStart(2, '0')}
                      </div>
                      <button
                        onClick={() => {
                          const newHours = Math.max(0, protectionDisableHours - 1);
                          setProtectionDisableHours(newHours);
                          if (newHours === 0 && protectionDisableMins < 15) {
                            setProtectionDisableMins(15); // Minimum 15 minutes if hours is 0
                          }
                        }}
                        disabled={protectionDisableHours === 0 && protectionDisableMins <= 15}
                        className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-white transition-all disabled:opacity-30 disabled:cursor-not-allowed"
                      >
                        <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 9l-7 7-7-7" />
                        </svg>
                      </button>
                    </div>
                  </div>
                  
                  <div className="text-2xl font-black text-gray-400 pt-8">:</div>
                  
                  {/* Минуты */}
                  <div className="flex flex-col items-center">
                    <label className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Минуты</label>
                    <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 flex flex-col items-center gap-2 shadow-sm">
                      <button
                        onClick={() => {
                          let newMins = protectionDisableMins + 15;
                          if (newMins >= 60) {
                            if (protectionDisableHours < 24) {
                              setProtectionDisableHours(protectionDisableHours + 1);
                              newMins = newMins - 60;
                            } else {
                              newMins = 0;
                            }
                          }
                          setProtectionDisableMins(newMins);
                        }}
                        disabled={protectionDisableHours >= 24 && protectionDisableMins >= 45}
                        className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-white transition-all disabled:opacity-30 disabled:cursor-not-allowed"
                      >
                        <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 15l7-7 7 7" />
                        </svg>
                      </button>
                      <div className="text-3xl font-black text-gray-900 min-w-[60px] text-center">
                        {protectionDisableMins.toString().padStart(2, '0')}
                      </div>
                      <button
                        onClick={() => {
                          let newMins = protectionDisableMins - 15;
                          let newHours = protectionDisableHours;
                          
                          if (newMins < 0) {
                            if (newHours > 0) {
                              newHours = newHours - 1;
                              newMins = 60 + newMins;
                            } else {
                              newMins = 0;
                            }
                          }
                          
                          // Проверяем минимальное значение (15 минут)
                          const totalMinutes = (newHours * 60) + newMins;
                          if (totalMinutes >= 15) {
                            setProtectionDisableHours(newHours);
                            setProtectionDisableMins(newMins);
                          } else {
                            setProtectionDisableHours(0);
                            setProtectionDisableMins(15);
                          }
                        }}
                        disabled={protectionDisableHours === 0 && protectionDisableMins <= 15}
                        className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-white transition-all disabled:opacity-30 disabled:cursor-not-allowed"
                      >
                        <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 9l-7 7-7-7" />
                        </svg>
                      </button>
                    </div>
                  </div>
                </div>
                
                <p className="text-xs text-gray-500 mt-4 text-center">
                  Минимум: 15 минут, Максимум: 24 часа
                </p>
              </div>
              
              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => {
                    const totalMinutes = protectionDisableHours * 60 + protectionDisableMins;
                    if (totalMinutes >= 15 && totalMinutes <= 1440) {
                      setProtectionDisableMaintenanceMinutes(totalMinutes);
                      setShowProtectionDisableModal(false);
                    } else {
                      alert('Значение должно быть от 15 до 1440 минут');
                    }
                  }}
                  className="flex-1 px-6 py-3 bg-blue-600 text-white rounded-xl text-[14px] font-black hover:bg-blue-700 transition-all"
                >
                  Сохранить
                </button>
                <button
                  onClick={() => {
                    setShowProtectionDisableModal(false);
                  }}
                  className="flex-1 px-6 py-3 bg-gray-100 text-gray-700 rounded-xl text-[14px] font-black hover:bg-gray-200 transition-all"
                >
                  Отмена
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Модальное окно управления периодом обслуживания/резерва */}
      {showPeriodModal && selectedPeriod && (() => {
        // Получаем актуальные данные периода из состояния, чтобы видеть обновления после продления
        const currentPeriod = pcModePeriods.find(p => p.id === selectedPeriod.id) || selectedPeriod;
        const periodFrom = new Date(currentPeriod.from);
        const periodTo = new Date(currentPeriod.to);
        const now = new Date();
        const isActive = now.getTime() >= periodFrom.getTime() && now.getTime() < periodTo.getTime();
        const isFuture = now.getTime() < periodFrom.getTime();
        const isMaintenance = currentPeriod.type === 'maintenance';
        
        const formatDateTime = (date: Date) => {
          const dateStr = date.toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric' });
          const timeStr = date.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
          return `${dateStr} ${timeStr}`;
        };
        
        // Вычисляем позицию окна относительно клика
        const getModalStyle = (): React.CSSProperties => {
          if (periodModalPosition) {
            const modalWidth = 360;
            const offsetX = modalWidth / 2;
            const offsetY = 12; // Отступ от точки клика
            
            let left = periodModalPosition.x - offsetX;
            let top = periodModalPosition.y + offsetY;
            
            // Проверяем границы экрана
            if (left < 16) left = 16;
            if (left + modalWidth > window.innerWidth - 16) {
              left = window.innerWidth - modalWidth - 16;
            }
            if (top + 300 > window.innerHeight - 16) {
              // Если не помещается снизу, показываем сверху
              top = periodModalPosition.y - 300 - offsetY;
            }
            
            return {
              position: 'fixed',
              left: `${left}px`,
              top: `${top}px`,
              zIndex: 500
            };
          }
          return {
            position: 'fixed',
            left: '50%',
            top: '50%',
            transform: 'translate(-50%, -50%)',
            zIndex: 500
          };
        };

        const modalStyle = getModalStyle();
        
        return (
          <>
            {/* Легкий оверлей только вокруг окна, не на весь экран */}
            <div 
              className="fixed inset-0 z-[499] bg-black/10 backdrop-blur-[0.5px] animate-in fade-in duration-200"
              onClick={() => {
                setShowPeriodModal(false);
                setSelectedPeriod(null);
                setPeriodModalPosition(null);
                setShowInlineExtend(false);
                setExtendHours(0);
                setExtendMinutes(0);
              }}
            />
            <div 
              style={modalStyle}
              className="bg-white rounded-xl shadow-2xl overflow-hidden border border-gray-200 animate-in fade-in zoom-in duration-200 w-[360px] relative"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Стрелка, указывающая на точку клика */}
              {periodModalPosition && (
                <div 
                  className="absolute -top-2 left-1/2 -translate-x-1/2 w-4 h-4 bg-white border-l border-t border-gray-200 rotate-45"
                />
              )}
              
              <div className="p-4">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-base font-bold text-gray-900">{isMaintenance ? 'Обслуживание' : 'Резерв'}</h3>
                  <button
                    onClick={() => {
                      setShowPeriodModal(false);
                      setSelectedPeriod(null);
                      setPeriodModalPosition(null);
                      setShowInlineExtend(false);
                      setExtendHours(0);
                      setExtendMinutes(0);
                    }}
                    className="w-6 h-6 flex items-center justify-center rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition-colors"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
                
                <div className="space-y-2 mb-4">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-gray-600">С:</span>
                    <span className="font-bold text-gray-900">{formatDateTime(periodFrom)}</span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-gray-600">По:</span>
                    <span className="font-bold text-gray-900">{formatDateTime(periodTo)}</span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-gray-600">Статус:</span>
                    <span className={`font-bold ${isActive ? 'text-amber-600' : isFuture ? 'text-blue-600' : 'text-gray-500'}`}>
                      {isActive ? 'Активен' : isFuture ? 'Запланирован' : 'Завершен'}
                    </span>
                  </div>
                </div>
                
                {/* Показываем кнопки только если период не завершен */}
                {!(!isActive && !isFuture) && (
                  <div className="flex flex-col gap-2">
                    {isActive && (
                      <button
                        onClick={() => {
                          onUpdatePcModePeriod(currentPeriod.id, { to: now.toISOString() });
                          // Если обслуживание было создано при отключении защиты, включаем защиту обратно
                          if (currentPeriod.autoRestoreProtection) {
                            const pc = pcs.find(p => p.id === currentPeriod.pcId);
                            if (pc && !pc.isProtected) {
                              onToggleStatus(currentPeriod.pcId, 'isProtected');
                            }
                          }
                          setShowPeriodModal(false);
                          setSelectedPeriod(null);
                          setPeriodModalPosition(null);
                          setShowInlineExtend(false);
                          setExtendHours(0);
                          setExtendMinutes(0);
                        }}
                        className="w-full px-3 py-2 bg-red-500 text-white rounded-lg text-xs font-bold hover:bg-red-600 transition-all"
                      >
                        Завершить
                      </button>
                    )}
                    {isFuture && (
                      <button
                        onClick={() => {
                          onRemovePcModePeriod(currentPeriod.id);
                          setShowPeriodModal(false);
                          setSelectedPeriod(null);
                          setPeriodModalPosition(null);
                          setShowInlineExtend(false);
                          setExtendHours(0);
                          setExtendMinutes(0);
                        }}
                        className="w-full px-3 py-2 bg-red-500 text-white rounded-lg text-xs font-bold hover:bg-red-600 transition-all"
                      >
                        Отменить
                      </button>
                    )}
                    <button
                      onClick={() => {
                        setEditPeriodType(currentPeriod.type);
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
                      className="w-full px-3 py-2 bg-blue-600 text-white rounded-lg text-xs font-bold hover:bg-blue-700 transition-all"
                    >
                      Изменить
                    </button>
                    {isActive && (
                      <>
                        <button
                          onClick={() => {
                            setExtendHours(0);
                            setExtendMinutes(0);
                            setShowInlineExtend(!showInlineExtend);
                          }}
                          className="w-full px-3 py-2 bg-emerald-600 text-white rounded-lg text-xs font-bold hover:bg-emerald-700 transition-all"
                        >
                          Продлить
                        </button>
                        {showInlineExtend && (
                          <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 space-y-3 animate-in fade-in zoom-in duration-200">
                            <div className="text-xs font-semibold text-gray-700 mb-2">Продлить на:</div>
                            <div className="flex items-center justify-center gap-4">
                              {/* Часы */}
                              <div className="flex flex-col items-center">
                                <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">Часы</label>
                                <div className="bg-white border border-gray-200 rounded-lg p-2 flex flex-col items-center gap-1">
                                  <button
                                    onClick={() => {
                                      if (extendHours < 24) {
                                        setExtendHours(extendHours + 1);
                                      }
                                    }}
                                    disabled={extendHours >= 24}
                                    className="w-6 h-6 flex items-center justify-center rounded hover:bg-gray-100 transition-all disabled:opacity-30 disabled:cursor-not-allowed"
                                  >
                                    <svg className="w-3.5 h-3.5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 15l7-7 7 7" />
                                    </svg>
                                  </button>
                                  <div className="text-xl font-black text-gray-900 min-w-[40px] text-center">
                                    {extendHours.toString().padStart(2, '0')}
                                  </div>
                                  <button
                                    onClick={() => {
                                      setExtendHours(Math.max(0, extendHours - 1));
                                    }}
                                    disabled={extendHours === 0 && extendMinutes === 0}
                                    className="w-6 h-6 flex items-center justify-center rounded hover:bg-gray-100 transition-all disabled:opacity-30 disabled:cursor-not-allowed"
                                  >
                                    <svg className="w-3.5 h-3.5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 9l-7 7-7-7" />
                                    </svg>
                                  </button>
                                </div>
                              </div>
                              
                              <div className="text-xl font-black text-gray-400 pt-5">:</div>
                              
                              {/* Минуты */}
                              <div className="flex flex-col items-center">
                                <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">Минуты</label>
                                <div className="bg-white border border-gray-200 rounded-lg p-2 flex flex-col items-center gap-1">
                                  <button
                                    onClick={() => {
                                      let newMins = extendMinutes + 15;
                                      if (newMins >= 60) {
                                        if (extendHours < 24) {
                                          setExtendHours(extendHours + 1);
                                          newMins = newMins - 60;
                                        } else {
                                          newMins = 0;
                                        }
                                      }
                                      setExtendMinutes(newMins);
                                    }}
                                    disabled={extendHours >= 24 && extendMinutes >= 45}
                                    className="w-6 h-6 flex items-center justify-center rounded hover:bg-gray-100 transition-all disabled:opacity-30 disabled:cursor-not-allowed"
                                  >
                                    <svg className="w-3.5 h-3.5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 15l7-7 7 7" />
                                    </svg>
                                  </button>
                                  <div className="text-xl font-black text-gray-900 min-w-[40px] text-center">
                                    {extendMinutes.toString().padStart(2, '0')}
                                  </div>
                                  <button
                                    onClick={() => {
                                      let newMins = extendMinutes - 15;
                                      let newHours = extendHours;
                                      
                                      if (newMins < 0) {
                                        if (newHours > 0) {
                                          newHours = newHours - 1;
                                          newMins = 60 + newMins;
                                        } else {
                                          newMins = 0;
                                        }
                                      }
                                      
                                      setExtendHours(newHours);
                                      setExtendMinutes(newMins);
                                    }}
                                    disabled={extendHours === 0 && extendMinutes <= 0}
                                    className="w-6 h-6 flex items-center justify-center rounded hover:bg-gray-100 transition-all disabled:opacity-30 disabled:cursor-not-allowed"
                                  >
                                    <svg className="w-3.5 h-3.5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 9l-7 7-7-7" />
                                    </svg>
                                  </button>
                                </div>
                              </div>
                            </div>
                            <div className="flex gap-2 pt-1">
                              <button
                                onClick={() => {
                                  setShowInlineExtend(false);
                                  setExtendHours(0);
                                  setExtendMinutes(0);
                                }}
                                className="flex-1 px-3 py-1.5 bg-gray-200 text-gray-700 rounded-lg text-xs font-bold hover:bg-gray-300 transition-all"
                              >
                                Отмена
                              </button>
                              <button
                                onClick={() => {
                                  if (extendHours === 0 && extendMinutes === 0) return;
                                  
                                  const periodTo = new Date(currentPeriod.to);
                                  const totalExtendMinutes = extendHours * 60 + extendMinutes;
                                  const newTo = new Date(periodTo.getTime() + totalExtendMinutes * 60 * 1000);
                                  
                                  // Обновляем период в состоянии
                                  // Это обновит pcModePeriods в App.tsx, что вызовет перерендер таймлайна
                                  onUpdatePcModePeriod(currentPeriod.id, {
                                    to: newTo.toISOString()
                                  });
                                  
                                  // Временно обновляем selectedPeriod для отображения в модальном окне
                                  // useEffect синхронизирует его с актуальными данными из pcModePeriods
                                  setSelectedPeriod({ ...currentPeriod, to: newTo.toISOString() });
                                  
                                  // Скрываем форму и сбрасываем значения
                                  setShowInlineExtend(false);
                                  setExtendHours(0);
                                  setExtendMinutes(0);
                                }}
                                disabled={extendHours === 0 && extendMinutes === 0}
                                className="flex-1 px-3 py-1.5 bg-emerald-600 text-white rounded-lg text-xs font-bold hover:bg-emerald-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                              >
                                Продлить
                              </button>
                            </div>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>
          </>
        );
      })()}

      {/* Модальное окно редактирования периода */}
      {showEditPeriodModal && selectedPeriod && (() => {
        const pc = pcs.find(p => p.id === selectedPeriod.pcId);
        const pcPeriods = pcModePeriods.filter(p => p.pcId === selectedPeriod.pcId);
        
        const checkPeriodOverlap = (fromDate: Date, toDate: Date): boolean => {
          return pcPeriods.some(period => {
            if (period.id === selectedPeriod.id) return false;
            const periodFrom = new Date(period.from);
            const periodTo = new Date(period.to);
            return fromDate.getTime() < periodTo.getTime() && toDate.getTime() > periodFrom.getTime();
          });
        };
        
        const handleSaveEdit = () => {
          const fromDateTime = new Date(`${editPeriodFromDate}T${editPeriodFromTime}`);
          const toDateTime = new Date(`${editPeriodToDate}T${editPeriodToTime}`);
          
          if (toDateTime <= fromDateTime) {
            alert('Дата окончания должна быть позже даты начала');
            return;
          }
          
          if (checkPeriodOverlap(fromDateTime, toDateTime)) {
            alert('Период пересекается с уже заданным режимом');
            return;
          }
          
          onUpdatePcModePeriod(selectedPeriod.id, {
            type: editPeriodType,
            from: fromDateTime.toISOString(),
            to: toDateTime.toISOString()
          });
          
          setShowEditPeriodModal(false);
          setSelectedPeriod(null);
        };
        
        return (
          <div 
            className="fixed inset-0 z-[500] flex items-center justify-center bg-black/60 backdrop-blur-md p-4 animate-in fade-in duration-200"
            onClick={() => {
              setShowEditPeriodModal(false);
              setSelectedPeriod(null);
            }}
          >
            <div 
              className="bg-white w-full max-w-xl rounded-2xl shadow-2xl overflow-hidden flex flex-col scale-in-center max-h-[90vh]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-6 py-4 border-b border-gray-100 flex-shrink-0 flex items-center justify-between">
                <h2 className="text-xl font-black text-gray-900">Изменить период</h2>
                <button
                  onClick={() => {
                    setShowEditPeriodModal(false);
                    setSelectedPeriod(null);
                  }}
                  className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition-colors"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              
              <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
                {/* Тип режима */}
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1.5">Тип режима</label>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setEditPeriodType('maintenance')}
                      className={`flex-1 px-3 py-2 rounded-lg text-xs font-bold transition-all ${
                        editPeriodType === 'maintenance'
                          ? 'bg-amber-600 text-white shadow-sm'
                          : 'bg-white text-gray-700 border border-gray-200 hover:border-amber-300'
                      }`}
                    >
                      Обслуживание
                    </button>
                    <button
                      onClick={() => setEditPeriodType('reserve')}
                      className={`flex-1 px-3 py-2 rounded-lg text-xs font-bold transition-all ${
                        editPeriodType === 'reserve'
                          ? 'bg-blue-600 text-white shadow-sm'
                          : 'bg-white text-gray-700 border border-gray-200 hover:border-blue-300'
                      }`}
                    >
                      Резерв
                    </button>
                  </div>
                </div>
                
                {/* С: дата + время */}
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1.5">С:</label>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="date"
                      value={editPeriodFromDate}
                      onChange={(e) => setEditPeriodFromDate(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg text-[13px] font-medium text-gray-900 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                    />
                    <input
                      type="time"
                      value={editPeriodFromTime}
                      onChange={(e) => setEditPeriodFromTime(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg text-[13px] font-medium text-gray-900 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                    />
                  </div>
                </div>
                
                {/* По: дата + время */}
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1.5">По:</label>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="date"
                      value={editPeriodToDate}
                      onChange={(e) => setEditPeriodToDate(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg text-[13px] font-medium text-gray-900 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                    />
                    <input
                      type="time"
                      value={editPeriodToTime}
                      onChange={(e) => setEditPeriodToTime(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg text-[13px] font-medium text-gray-900 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                    />
                  </div>
                </div>
              </div>
              
              <div className="px-6 py-4 border-t border-gray-100 flex gap-3">
                <button
                  onClick={() => {
                    setShowEditPeriodModal(false);
                    setSelectedPeriod(null);
                  }}
                  className="flex-1 px-4 py-3 bg-gray-100 text-gray-700 rounded-xl text-[14px] font-black hover:bg-gray-200 transition-all"
                >
                  Отмена
                </button>
                <button
                  onClick={handleSaveEdit}
                  className="flex-1 px-4 py-3 bg-blue-600 text-white rounded-xl text-[14px] font-black hover:bg-blue-700 transition-all"
                >
                  Сохранить
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Модальное окно продления периода */}
      {showExtendPeriodModal && selectedPeriod && (() => {
        const handleExtend = () => {
          const periodTo = new Date(selectedPeriod.to);
          const totalExtendMinutes = extendHours * 60 + extendMinutes;
          const newTo = new Date(periodTo.getTime() + totalExtendMinutes * 60 * 1000);
          
          onUpdatePcModePeriod(selectedPeriod.id, {
            to: newTo.toISOString()
          });
          
          setShowExtendPeriodModal(false);
          setSelectedPeriod(null);
          setExtendHours(0);
          setExtendMinutes(0);
        };
        
        return (
          <div 
            className="fixed inset-0 z-[500] flex items-center justify-center bg-black/60 backdrop-blur-md p-4 animate-in fade-in duration-200"
            onClick={() => {
              setShowExtendPeriodModal(false);
              setSelectedPeriod(null);
            }}
          >
            <div 
              className="bg-white w-full max-w-sm rounded-2xl shadow-2xl overflow-hidden flex flex-col scale-in-center"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-6 py-4 border-b border-gray-100 flex-shrink-0 flex items-center justify-between">
                <h2 className="text-xl font-black text-gray-900">Продлить период</h2>
                <button
                  onClick={() => {
                    setShowExtendPeriodModal(false);
                    setSelectedPeriod(null);
                  }}
                  className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition-colors"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              
              <div className="px-6 py-5 space-y-6">
                <div className="flex items-center justify-center gap-6">
                  {/* Часы */}
                  <div className="flex flex-col items-center">
                    <label className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Часы</label>
                    <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 flex flex-col items-center gap-2 shadow-sm">
                      <button
                        onClick={() => {
                          if (extendHours < 24) {
                            setExtendHours(extendHours + 1);
                          }
                        }}
                        disabled={extendHours >= 24}
                        className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-white transition-all disabled:opacity-30 disabled:cursor-not-allowed"
                      >
                        <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 15l7-7 7 7" />
                        </svg>
                      </button>
                      <div className="text-3xl font-black text-gray-900 min-w-[60px] text-center">
                        {extendHours.toString().padStart(2, '0')}
                      </div>
                      <button
                        onClick={() => {
                          setExtendHours(Math.max(0, extendHours - 1));
                        }}
                        disabled={extendHours === 0 && extendMinutes === 0}
                        className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-white transition-all disabled:opacity-30 disabled:cursor-not-allowed"
                      >
                        <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 9l-7 7-7-7" />
                        </svg>
                      </button>
                    </div>
                  </div>
                  
                  <div className="text-2xl font-black text-gray-400 pt-8">:</div>
                  
                  {/* Минуты */}
                  <div className="flex flex-col items-center">
                    <label className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Минуты</label>
                    <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 flex flex-col items-center gap-2 shadow-sm">
                      <button
                        onClick={() => {
                          let newMins = extendMinutes + 15;
                          if (newMins >= 60) {
                            if (extendHours < 24) {
                              setExtendHours(extendHours + 1);
                              newMins = newMins - 60;
                            } else {
                              newMins = 0;
                            }
                          }
                          setExtendMinutes(newMins);
                        }}
                        disabled={extendHours >= 24 && extendMinutes >= 45}
                        className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-white transition-all disabled:opacity-30 disabled:cursor-not-allowed"
                      >
                        <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 15l7-7 7 7" />
                        </svg>
                      </button>
                      <div className="text-3xl font-black text-gray-900 min-w-[60px] text-center">
                        {extendMinutes.toString().padStart(2, '0')}
                      </div>
                      <button
                        onClick={() => {
                          let newMins = extendMinutes - 15;
                          let newHours = extendHours;
                          
                          if (newMins < 0) {
                            if (newHours > 0) {
                              newHours = newHours - 1;
                              newMins = 60 + newMins;
                            } else {
                              newMins = 0;
                            }
                          }
                          
                          setExtendHours(newHours);
                          setExtendMinutes(newMins);
                        }}
                        disabled={extendHours === 0 && extendMinutes <= 0}
                        className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-white transition-all disabled:opacity-30 disabled:cursor-not-allowed"
                      >
                        <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 9l-7 7-7-7" />
                        </svg>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
              
              <div className="px-6 py-4 border-t border-gray-100 flex gap-3">
                <button
                  onClick={() => {
                    setShowExtendPeriodModal(false);
                    setSelectedPeriod(null);
                  }}
                  className="flex-1 px-4 py-3 bg-gray-100 text-gray-700 rounded-xl text-[14px] font-black hover:bg-gray-200 transition-all"
                >
                  Отмена
                </button>
                <button
                  onClick={handleExtend}
                  disabled={extendHours === 0 && extendMinutes === 0}
                  className="flex-1 px-4 py-3 bg-emerald-600 text-white rounded-xl text-[14px] font-black hover:bg-emerald-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Продлить
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Модальное окно настройки минимальных минут для поминутного тарифа */}
      {showMinPerMinuteModal && (
        <div className="fixed inset-0 z-[600] flex items-center justify-center bg-black/70 backdrop-blur-md p-4 animate-in fade-in duration-200" onClick={() => setShowMinPerMinuteModal(false)}>
          <div className="bg-white w-full max-w-md rounded-[32px] shadow-2xl overflow-hidden scale-in-center" onClick={(e) => e.stopPropagation()}>
            <div className="px-8 py-6 border-b border-gray-100 flex items-center justify-between">
              <h2 className="text-xl font-black text-gray-900">Минимальное время поминутного тарифа</h2>
              <button
                onClick={() => setShowMinPerMinuteModal(false)}
                className="w-10 h-10 flex items-center justify-center text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-xl transition-all"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            
            <div className="px-8 py-6">
              <div className="flex items-center justify-center gap-4 mb-6">
                <button
                  onClick={() => setMinPerMinuteValue(Math.max(1, minPerMinuteValue - 1))}
                  className="w-12 h-12 flex items-center justify-center rounded-xl bg-gray-100 hover:bg-gray-200 transition-all"
                >
                  <svg className="w-6 h-6 text-gray-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                  </svg>
                </button>
                <div className="text-4xl font-black text-gray-900 min-w-[80px] text-center">
                  {minPerMinuteValue}
                </div>
                <button
                  onClick={() => setMinPerMinuteValue(minPerMinuteValue + 1)}
                  className="w-12 h-12 flex items-center justify-center rounded-xl bg-gray-100 hover:bg-gray-200 transition-all"
                >
                  <svg className="w-6 h-6 text-gray-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 15l7-7 7 7" />
                  </svg>
                </button>
              </div>
              
              <p className="text-xs text-gray-500 text-center mb-6">
                Минимум: 1 минута
              </p>
              
              <div className="flex gap-3">
                <button
                  onClick={() => {
                    if (minPerMinuteValue >= 1) {
                      setMinPerMinuteMinutes(minPerMinuteValue);
                      try {
                        localStorage.setItem('minPerMinuteMinutes', minPerMinuteValue.toString());
                      } catch (e) {
                        console.error('Error saving minPerMinuteMinutes to localStorage:', e);
                      }
                      setShowMinPerMinuteModal(false);
                    } else {
                      alert('Значение должно быть не менее 1 минуты');
                    }
                  }}
                  className="flex-1 px-6 py-3 bg-blue-600 text-white rounded-xl text-[14px] font-black hover:bg-blue-700 transition-all"
                >
                  Сохранить
                </button>
                <button
                  onClick={() => {
                    setShowMinPerMinuteModal(false);
                  }}
                  className="flex-1 px-6 py-3 bg-gray-100 text-gray-700 rounded-xl text-[14px] font-black hover:bg-gray-200 transition-all"
                >
                  Отмена
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Модалка управления режимами ПК */}
      {showPcModeModal && selectedPcForMode && (() => {
        const pc = pcs.find(p => p.id === selectedPcForMode);
        if (!pc) return null;
        
        const pcPeriods = pcModePeriods.filter(p => p.pcId === selectedPcForMode);
        const now = new Date();
        
        // Определяем активные и запланированные периоды
        const activePeriods = pcPeriods.filter(p => {
          const from = new Date(p.from);
          const to = new Date(p.to);
          return now.getTime() >= from.getTime() && now.getTime() < to.getTime();
        });
        
        const futurePeriods = pcPeriods.filter(p => {
          const from = new Date(p.from);
          return now.getTime() < from.getTime();
        });
        
        // Функция проверки пересечений
        const checkPeriodOverlap = (fromDate: Date, toDate: Date, excludeId?: string): boolean => {
          return pcPeriods.some(period => {
            if (excludeId && period.id === excludeId) return false;
            const periodFrom = new Date(period.from);
            const periodTo = new Date(period.to);
            // Пересечение: (newFrom < periodTo) && (newTo > periodFrom)
            return fromDate.getTime() < periodTo.getTime() && toDate.getTime() > periodFrom.getTime();
          });
        };
        
        const handleAddPeriod = () => {
          const fromDateTime = new Date(`${newModeFromDate}T${newModeFromTime}`);
          const toDateTime = new Date(`${newModeToDate}T${newModeToTime}`);
          
          if (toDateTime <= fromDateTime) {
            alert('Дата окончания должна быть позже даты начала');
            return;
          }
          
          if (checkPeriodOverlap(fromDateTime, toDateTime)) {
            alert('Период пересекается с уже заданным режимом');
            return;
          }
          
          onAddPcModePeriod({
            pcId: selectedPcForMode,
            type: newModeType,
            from: fromDateTime.toISOString(),
            to: toDateTime.toISOString()
          });
          
          // Сброс формы
          const now = new Date();
          setNewModeFromDate(now.toISOString().split('T')[0]);
          setNewModeFromTime(`${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`);
          const tomorrow = new Date();
          tomorrow.setDate(tomorrow.getDate() + 1);
          setNewModeToDate(tomorrow.toISOString().split('T')[0]);
          setNewModeToTime('23:59');
        };
        
        const formatDateTime = (isoString: string) => {
          const date = new Date(isoString);
          const dateStr = date.toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric' });
          const timeStr = date.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
          return `${dateStr} ${timeStr}`;
        };
        
        return (
          <div 
            className="fixed inset-0 z-[500] flex items-center justify-center bg-black/60 backdrop-blur-md p-4 animate-in fade-in duration-200"
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                setShowPcModeModal(false);
                setSelectedPcForMode(null);
              }
            }}
          >
            <div 
              className="bg-white w-full max-w-xl rounded-2xl shadow-2xl overflow-hidden flex flex-col scale-in-center max-h-[90vh]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-6 py-4 border-b border-gray-100 flex-shrink-0 flex items-center justify-between">
                <h2 className="text-xl font-black text-gray-900">Режим ПК - {pc.name}</h2>
                <button
                  onClick={() => {
                    setShowPcModeModal(false);
                    setSelectedPcForMode(null);
                  }}
                  className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition-colors"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              
              <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
                {/* Форма создания нового периода */}
                <div className="bg-gray-50/50 rounded-xl p-4 space-y-3 border border-gray-100">
                  <h3 className="text-base font-bold text-gray-900">Новый период</h3>
                  
                  {/* Тип режима */}
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1.5">Тип режима</label>
                    <div className="flex gap-2">
                      <button
                        onClick={() => setNewModeType('maintenance')}
                        className={`flex-1 px-3 py-2 rounded-lg text-xs font-bold transition-all ${
                          newModeType === 'maintenance'
                            ? 'bg-amber-600 text-white shadow-sm'
                            : 'bg-white text-gray-700 border border-gray-200 hover:border-amber-300'
                        }`}
                      >
                        Обслуживание
                      </button>
                      <button
                        onClick={() => setNewModeType('reserve')}
                        className={`flex-1 px-3 py-2 rounded-lg text-xs font-bold transition-all ${
                          newModeType === 'reserve'
                            ? 'bg-blue-600 text-white shadow-sm'
                            : 'bg-white text-gray-700 border border-gray-200 hover:border-blue-300'
                        }`}
                      >
                        Резерв
                      </button>
                    </div>
                  </div>
                  
                  {/* С: дата + время */}
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1.5">С:</label>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="date"
                        value={newModeFromDate}
                        onChange={(e) => setNewModeFromDate(e.target.value)}
                        className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg text-[13px] font-medium text-gray-900 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                      />
                      <input
                        type="time"
                        value={newModeFromTime}
                        onChange={(e) => setNewModeFromTime(e.target.value)}
                        className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg text-[13px] font-medium text-gray-900 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                      />
                    </div>
                  </div>
                  
                  {/* По: дата + время */}
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1.5">По:</label>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="date"
                        value={newModeToDate}
                        onChange={(e) => setNewModeToDate(e.target.value)}
                        min={newModeFromDate}
                        className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg text-[13px] font-medium text-gray-900 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                      />
                      <input
                        type="time"
                        value={newModeToTime}
                        onChange={(e) => setNewModeToTime(e.target.value)}
                        className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg text-[13px] font-medium text-gray-900 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                      />
                    </div>
                  </div>
                  
                  <div className="flex gap-2 pt-1">
                    <button
                      onClick={() => {
                        setShowPcModeModal(false);
                        setSelectedPcForMode(null);
                      }}
                      className="flex-1 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg text-[13px] font-bold hover:bg-gray-200 transition-colors"
                    >
                      Отмена
                    </button>
                    <button
                      onClick={handleAddPeriod}
                      className="flex-1 px-4 py-2 bg-slate-700 text-white rounded-lg text-[13px] font-bold hover:bg-slate-800 transition-colors"
                    >
                      Добавить
                    </button>
                  </div>
                </div>
                
                {/* Список периодов */}
                {pcPeriods.length > 0 && (
                  <div className="space-y-3">
                    <h3 className="text-base font-bold text-gray-900">Периоды режима</h3>
                    
                    {/* Активные периоды */}
                    {activePeriods.length > 0 && (
                      <div className="space-y-2">
                        {activePeriods.map(period => (
                          <div key={period.id} className="bg-amber-50/80 border border-amber-200 rounded-lg p-3">
                            <div className="flex items-start justify-between mb-2">
                              <div className="flex-1">
                                <div className="flex items-center gap-2 mb-1">
                                  <span className="text-xs font-bold text-amber-900">
                                    {period.type === 'maintenance' ? 'Обслуживание' : 'Резерв'}
                                  </span>
                                  <span className="text-[10px] font-semibold text-amber-700 bg-amber-100 px-1.5 py-0.5 rounded">Активен</span>
                                </div>
                                <div className="text-[12px] text-gray-600">
                                  С {formatDateTime(period.from)}<br />По {formatDateTime(period.to)}
                                </div>
                              </div>
                            </div>
                            <div className="flex gap-2 mt-2">
                              <button
                                onClick={() => {
                                  const now = new Date();
                                  onUpdatePcModePeriod(period.id, { to: now.toISOString() });
                                  // Если обслуживание было создано при отключении защиты, включаем защиту обратно
                                  if (period.autoRestoreProtection) {
                                    const pc = pcs.find(p => p.id === period.pcId);
                                    if (pc && !pc.isProtected) {
                                      onToggleStatus(period.pcId, 'isProtected');
                                    }
                                  }
                                }}
                                className="px-3 py-1.5 bg-amber-600 text-white rounded-lg text-[11px] font-bold hover:bg-amber-700 transition-colors"
                              >
                                Снять
                              </button>
                              <button
                                onClick={() => {
                                  // TODO: Реализовать продление
                                  alert('Функция продления будет реализована');
                                }}
                                className="px-3 py-1.5 bg-amber-500 text-white rounded-lg text-[11px] font-bold hover:bg-amber-600 transition-colors"
                              >
                                Продлить
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                    
                    {/* Запланированные периоды */}
                    {futurePeriods.length > 0 && (
                      <div className="space-y-2">
                        {futurePeriods.map(period => (
                          <div key={period.id} className="bg-blue-50/80 border border-blue-200 rounded-lg p-3">
                            <div className="flex items-start justify-between mb-2">
                              <div className="flex-1">
                                <div className="flex items-center gap-2 mb-1">
                                  <span className="text-xs font-bold text-blue-900">
                                    {period.type === 'maintenance' ? 'Обслуживание' : 'Резерв'}
                                  </span>
                                  <span className="text-[10px] font-semibold text-blue-700 bg-blue-100 px-1.5 py-0.5 rounded">Запланирован</span>
                                </div>
                                <div className="text-[12px] text-gray-600">
                                  С {formatDateTime(period.from)}<br />По {formatDateTime(period.to)}
                                </div>
                              </div>
                            </div>
                            <div className="flex gap-2 mt-2">
                              <button
                                onClick={() => {
                                  // TODO: Реализовать редактирование
                                  alert('Функция редактирования будет реализована');
                                }}
                                className="px-3 py-1.5 bg-blue-600 text-white rounded-lg text-[11px] font-bold hover:bg-blue-700 transition-colors"
                              >
                                Изменить
                              </button>
                              <button
                                onClick={() => onRemovePcModePeriod(period.id)}
                                className="px-3 py-1.5 bg-red-500 text-white rounded-lg text-[11px] font-bold hover:bg-red-600 transition-colors"
                              >
                                Удалить
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })()}

      {/* Модалка редактирования ПК */}
      {showEditPcModal && editingPc && (
        <div 
          className="fixed inset-0 z-[500] flex items-center justify-center bg-black/60 backdrop-blur-md p-4 animate-in fade-in duration-200"
          onClick={() => {
            setShowEditPcModal(false);
            setEditingPc(null);
          }}
        >
          <div 
            className="bg-white w-full max-w-md rounded-2xl shadow-2xl overflow-hidden flex flex-col scale-in-center"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-gray-100 flex-shrink-0 flex items-center justify-between">
              <h2 className="text-xl font-black text-gray-900">Редактировать ПК</h2>
              <button
                onClick={() => {
                  setShowEditPcModal(false);
                  setEditingPc(null);
                }}
                className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition-colors"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
              {/* Номер ПК */}
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1.5">Номер ПК</label>
                <input
                  type="text"
                  value={editPcName}
                  onChange={(e) => setEditPcName(e.target.value)}
                  maxLength={3}
                  className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg text-[13px] font-medium text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Например: V14"
                />
              </div>
              
              {/* Зона */}
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1.5">Зона</label>
                <div className="grid grid-cols-3 gap-2">
                  {zones.map(zone => (
                    <button
                      key={zone.name}
                      onClick={() => setEditPcZone(zone.name)}
                      className={`px-3 py-2 rounded-lg text-xs font-bold transition-all ${
                        editPcZone === zone.name
                          ? 'bg-blue-600 text-white shadow-sm'
                          : 'bg-white text-gray-700 border border-gray-200 hover:border-blue-300'
                      }`}
                    >
                      {zone.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            
            <div className="px-6 py-4 border-t border-gray-100 flex gap-3">
              <button
                onClick={() => {
                  setShowEditPcModal(false);
                  setEditingPc(null);
                }}
                className="flex-1 px-4 py-3 bg-gray-100 text-gray-700 rounded-xl text-[14px] font-black hover:bg-gray-200 transition-all"
              >
                Отмена
              </button>
              <button
                onClick={() => {
                  if (!editPcName || !editPcName.trim()) {
                    alert('Номер ПК не может быть пустым');
                    return;
                  }
                  // ВАЖНО: Сохраняем имя ПК ТОЧНО как введено пользователем
                  // НЕ изменяем имя автоматически при смене зоны
                  // НЕ форматируем имя на основе зоны
                  // НЕ извлекаем номер и не пересоздаем имя
                  const nameToSave = editPcName.trim();
                  
                  // Проверяем, что имя не пустое после trim
                  if (!nameToSave) {
                    alert('Номер ПК не может быть пустым');
                    return;
                  }
                  
                  if (onUpdatePc && editingPc) {
                    // Сохраняем имя точно как введено, без изменений
                    // Например, "V14" должно остаться "V14", а не стать "14"
                    onUpdatePc(editingPc.id, {
                      name: nameToSave, // Сохраняем имя как есть
                      zone: editPcZone
                    });
                  }
                  setShowEditPcModal(false);
                  setEditingPc(null);
                }}
                className="flex-1 px-4 py-3 bg-blue-600 text-white rounded-xl text-[14px] font-black hover:bg-blue-700 transition-all"
              >
                Сохранить
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ControlCenter;



