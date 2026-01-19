import React, { useState, useMemo, useEffect } from 'react';
import { PC, Booking, ZoneType } from '../types';
import EditBookingModal from './modals/EditBookingModal';
import ExtendSessionModal from './modals/ExtendSessionModal';
import TransferSessionModal from './modals/TransferSessionModal';

const TARIFF_CATEGORIES = {
  packages: {
    name: 'Пакеты',
    tariffs: [
      { name: '1 час', minutes: 60, price: '20 AED', expiry: null },
      { name: '2 часа', minutes: 120, price: '35 AED', expiry: null },
      { name: '3 часа', minutes: 180, price: '50 AED', expiry: null },
      { name: '4 часа', minutes: 240, price: '65 AED', expiry: null },
      { name: '5 часов', minutes: 300, price: '80 AED', expiry: null },
      { name: '6 часов', minutes: 360, price: '95 AED', expiry: null },
      { name: '8 часов', minutes: 480, price: '120 AED', expiry: null },
      { name: '12 часов', minutes: 720, price: '180 AED', expiry: null }
    ]
  },
  combo: {
    name: 'Комбо',
    tariffs: [
      { name: 'Комбо 1', minutes: 120, price: '45 AED', bar: 'Напиток', tariff: '2 часа', expiry: null },
      { name: 'Комбо 2', minutes: 180, price: '65 AED', bar: 'Напиток + Снеки', tariff: '3 часа', expiry: null },
      { name: 'Комбо 3', minutes: 240, price: '90 AED', bar: 'Напиток + Снеки + Еда', tariff: '4 часа', expiry: null }
    ]
  }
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
  horizonMinutes: number;
}

const SessionDetailsModal: React.FC<SessionDetailsModalProps> = ({ booking, pc, onClose, seconds, allPcs, onTransfer, onCancel, onChangePc, onUpdateBooking, onPayBooking, onExtendSession, onCompleteSession, horizonMinutes }) => {
  const [showTransferModal, setShowTransferModal] = useState(false);
  const [showChangePcModal, setShowChangePcModal] = useState(false);
  const [selectedPcId, setSelectedPcId] = useState<string>('');
  const [showPaymentForm, setShowPaymentForm] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showCancelConfirmModal, setShowCancelConfirmModal] = useState(false);
  const [showExtendModal, setShowExtendModal] = useState(false);
  const [showTransferSessionModal, setShowTransferSessionModal] = useState(false);
  const [showCompleteConfirmModal, setShowCompleteConfirmModal] = useState(false);
  const [amount, setAmount] = useState(0);
  const [source, setSource] = useState<'cash' | 'card'>('cash');

  // Функция для получения цены тарифа по названию
  const getTariffPrice = (packageName: string): number => {
    if (!packageName) return 0;
    
    // Нормализуем название тарифа (убираем "Пакет" в начале, если есть)
    const normalizedName = packageName.replace(/^Пакет\s+/i, '').trim();
    
    for (const category of Object.values(TARIFF_CATEGORIES)) {
      // Ищем точное совпадение с оригинальным названием или нормализованным
      let tariff = category.tariffs.find(t => 
        t.name === packageName || 
        t.name === normalizedName ||
        packageName.includes(t.name) ||
        t.name.includes(normalizedName)
      );
      
      if (tariff && tariff.price) {
        // Извлекаем число из строки типа "20 AED" или "120 AED"
        const priceMatch = tariff.price.match(/(\d+)/);
        if (priceMatch) {
          return parseInt(priceMatch[1], 10);
        }
      }
    }
    return 0;
  };

  // При открытии формы оплаты автоматически устанавливаем сумму из тарифа
  useEffect(() => {
    if (showPaymentForm && booking.packageName) {
      const tariffPrice = getTariffPrice(booking.packageName);
      if (tariffPrice > 0) {
        setAmount(tariffPrice);
      }
    }
  }, [showPaymentForm, booking.packageName]);
  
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
    if (!booking.startTime || !booking.endTime) return { hours: 0, minutes: 0, total: 0 };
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
  
  const getRetentionEndTimeLocal = (booking: Booking): string => {
    if (!booking) return '';
    if (!booking.isRetention) return booking.endTime || '';
    if (!booking.startTime) return booking.endTime || '';
    
    const now = new Date();
    const [sh, sm] = booking.startTime.split(':').map(Number);
    const startDate = new Date();
    startDate.setHours(sh, sm, 0, 0);
    
    if (now.getTime() < startDate.getTime()) {
      return booking.endTime || '';
    }
    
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
  }, [booking, seconds, isActive]);
  
  const duration = calculateDuration();
  
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [refund, setRefund] = useState(false);
  const [notify, setNotify] = useState(false);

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
    return baseAmount;
  }, [booking]);

  // Вычисляем прошедшее время
  const elapsedTime = useMemo(() => {
    if (isFuture || !booking.startTime) return null;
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
    const secondsValue = totalSeconds % 60;
    return { hours, minutes, seconds: secondsValue, total: totalSeconds };
  }, [booking, seconds, isFuture]);

  // Вычисляем остаток времени
  const remainingTime = useMemo(() => {
    if (!isActive || !booking.startTime) return null;
    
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
      const secondsValue = totalSeconds % 60;
      return { hours, minutes, seconds: secondsValue, total: totalSeconds, isRetention: true };
    }
    
    if (!booking.endTime) return null;
    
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
    const secondsValue = totalSeconds % 60;
    return { hours, minutes, seconds: secondsValue, total: totalSeconds, isRetention: false };
  }, [booking, seconds, isActive, horizonMinutes]);

  // Форматируем время
  const formatTime = (hours: number, minutes: number, secondsParam?: number) => {
    if (secondsParam !== undefined) {
      return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secondsParam.toString().padStart(2, '0')}`;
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

    if (!booking.startTime) return items;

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
          <div className="overflow-auto max-h-60">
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

          {/* Кнопки действий для запланированных сессий */}
          {isFuture && (
            <div className="pt-4 border-t border-gray-200 space-y-3">
              <div className="flex gap-3">
                <button
                  onClick={() => setShowCancelConfirmModal(true)}
                  className="flex-1 px-4 py-3 bg-red-500 text-white rounded-xl font-bold hover:bg-red-600 transition-colors"
                >
                  Отменить сессию
                </button>
                <button
                  onClick={() => setShowEditModal(true)}
                  className="flex-1 px-4 py-3 bg-amber-500 text-white rounded-xl font-bold hover:bg-amber-600 transition-colors"
                >
                  Изменить
                </button>
              </div>
              {!booking.isPaid && !showPaymentForm && (
                <button
                  onClick={() => {
                    // Устанавливаем сумму из тарифа перед открытием формы
                    if (booking.packageName) {
                      const tariffPrice = getTariffPrice(booking.packageName);
                      if (tariffPrice > 0) {
                        setAmount(tariffPrice);
                      }
                    }
                    setShowPaymentForm(true);
                  }}
                  className="w-full px-4 py-3 bg-green-500 text-white rounded-xl font-bold hover:bg-green-600 transition-colors"
                >
                  Оплатить
                </button>
              )}
            </div>
          )}

          {/* Форма оплаты для будущих сессий */}
          {isFuture && !booking.isPaid && showPaymentForm && onPayBooking && (
            <div className="pt-4 border-t border-gray-200 space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">
                  Сумма оплаты
                </label>
                <input
                  type="number"
                  value={amount || ''}
                  onChange={(e) => setAmount(Number(e.target.value) || 0)}
                  placeholder="0"
                  className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-lg font-bold focus:outline-none focus:ring-2 focus:ring-green-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">
                  Способ оплаты
                </label>
                <div className="space-y-2">
                  <button
                    onClick={() => setSource('cash')}
                    className={`w-full px-4 py-3 border-2 rounded-xl font-bold transition-all text-left ${
                      source === 'cash'
                        ? 'border-green-500 bg-green-50 text-green-700'
                        : 'border-gray-200 hover:border-gray-300 text-gray-700'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span>Наличные</span>
                      {source === 'cash' && (
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
                        </svg>
                      )}
                    </div>
                  </button>

                  <button
                    onClick={() => setSource('card')}
                    className={`w-full px-4 py-3 border-2 rounded-xl font-bold transition-all text-left ${
                      source === 'card'
                        ? 'border-green-500 bg-green-50 text-green-700'
                        : 'border-gray-200 hover:border-gray-300 text-gray-700'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span>Карта</span>
                      {source === 'card' && (
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
                        </svg>
                      )}
                    </div>
                  </button>
                </div>
              </div>

              <div className="pt-4 border-t border-gray-200">
                <div className="flex items-center justify-between mb-4">
                  <span className="text-sm font-bold text-gray-600">Итого к оплате:</span>
                  <span className="text-2xl font-black text-gray-900">{amount} ₽</span>
                </div>

                <div className="flex gap-3">
                  <button
                    onClick={() => {
                      setShowPaymentForm(false);
                      setAmount(0);
                      setSource('cash');
                    }}
                    className="flex-1 px-4 py-3 bg-gray-100 text-gray-700 rounded-xl font-bold hover:bg-gray-200 transition-colors"
                  >
                    Отмена
                  </button>
                  <button
                    onClick={() => {
                      if (amount <= 0) {
                        alert('Введите сумму оплаты');
                        return;
                      }
                      onPayBooking(booking.id, { amount, source });
                      setShowPaymentForm(false);
                      onClose();
                    }}
                    className="flex-1 px-4 py-3 bg-green-500 text-white rounded-xl font-bold hover:bg-green-600 transition-colors"
                  >
                    Оплатить
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Кнопки действий для активных сессий */}
          {isActive && (
            <div className="pt-4 border-t border-gray-200 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => setShowTransferSessionModal(true)}
                  className="px-4 py-3 bg-blue-500 text-white rounded-xl font-bold hover:bg-blue-600 transition-colors"
                >
                  Пересадить
                </button>
                <button
                  onClick={() => setShowExtendModal(true)}
                  className="px-4 py-3 bg-green-500 text-white rounded-xl font-bold hover:bg-green-600 transition-colors"
                >
                  Продлить
                </button>
              </div>
              <button
                onClick={() => setShowCompleteConfirmModal(true)}
                className="w-full px-4 py-3 bg-red-500 text-white rounded-xl font-bold hover:bg-red-600 transition-colors"
              >
                Завершить сессию
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Модальное окно подтверждения отмены */}
      {showCancelConfirmModal && (
        <div className="fixed inset-0 z-[600] flex items-center justify-center bg-black/60 backdrop-blur-md p-4">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl overflow-hidden">
            <div className={`p-6 ${booking.isPaid ? 'bg-red-500' : 'bg-gray-500'}`}>
              <h3 className="text-xl font-black text-white">Отменить сессию?</h3>
            </div>
            <div className="p-6">
              {booking.isPaid ? (
                <div className="mb-4">
                  <p className="text-gray-700 font-medium mb-2">
                    Сессия оплачена. При отмене средства будут возвращены клиенту.
                  </p>
                  <p className="text-sm text-gray-500">
                    Вы уверены, что хотите отменить эту сессию?
                  </p>
                </div>
              ) : (
                <p className="text-gray-700 font-medium mb-4">
                  Вы уверены, что хотите отменить эту сессию?
                </p>
              )}
              <div className="flex gap-3">
                <button
                  onClick={() => setShowCancelConfirmModal(false)}
                  className="flex-1 px-4 py-3 bg-gray-100 text-gray-700 rounded-xl font-bold hover:bg-gray-200 transition-colors"
                >
                  Нет
                </button>
                <button
                  onClick={() => {
                    if (onCancel) {
                      onCancel(booking.id, booking.isPaid, false);
                    }
                    setShowCancelConfirmModal(false);
                    onClose();
                  }}
                  className="flex-1 px-4 py-3 bg-red-500 text-white rounded-xl font-bold hover:bg-red-600 transition-colors"
                >
                  Да, отменить
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Модальное окно изменения */}
      {showEditModal && onUpdateBooking && (
        <EditBookingModal
          booking={booking}
          onClose={() => setShowEditModal(false)}
          onConfirm={(updates) => {
            onUpdateBooking(booking.id, updates);
            setShowEditModal(false);
            onClose();
          }}
        />
      )}

      {/* Модальное окно продления */}
      {showExtendModal && onExtendSession && (
        <ExtendSessionModal
          booking={booking}
          onClose={() => setShowExtendModal(false)}
          onConfirm={(tariffName, paymentData) => {
            onExtendSession(booking.id, tariffName, paymentData);
            setShowExtendModal(false);
            onClose();
          }}
        />
      )}

      {/* Модальное окно пересадки */}
      {showTransferSessionModal && onTransfer && (
        <TransferSessionModal
          booking={booking}
          currentPc={pc}
          allPcs={allPcs}
          onClose={() => setShowTransferSessionModal(false)}
          onConfirm={(newPcId) => {
            onTransfer(booking.id, newPcId);
            setShowTransferSessionModal(false);
            onClose();
          }}
        />
      )}

      {/* Модальное окно подтверждения завершения */}
      {showCompleteConfirmModal && (
        <div className="fixed inset-0 z-[600] flex items-center justify-center bg-black/60 backdrop-blur-md p-4">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl overflow-hidden">
            <div className="bg-red-500 p-6">
              <h3 className="text-xl font-black text-white">Завершить сессию?</h3>
            </div>
            <div className="p-6">
              <p className="text-gray-700 font-medium mb-4">
                Вы уверены, что хотите преждевременно завершить эту сессию?
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => setShowCompleteConfirmModal(false)}
                  className="flex-1 px-4 py-3 bg-gray-100 text-gray-700 rounded-xl font-bold hover:bg-gray-200 transition-colors"
                >
                  Нет
                </button>
                <button
                  onClick={() => {
                    if (onCompleteSession) {
                      onCompleteSession(booking.id);
                    }
                    setShowCompleteConfirmModal(false);
                    onClose();
                  }}
                  className="flex-1 px-4 py-3 bg-red-500 text-white rounded-xl font-bold hover:bg-red-600 transition-colors"
                >
                  Да, завершить
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SessionDetailsModal;

