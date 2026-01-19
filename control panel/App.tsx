
import React, { useState, useEffect, useMemo } from 'react';
import Sidebar from './components/Sidebar';
import ControlCenter from './components/ControlCenter';
import TopNav from './components/TopNav';
import ErrorBoundary from './components/ErrorBoundary';
import { PC, Booking, ZoneType, PcModePeriod } from './types';

const getTimeOffset = (hours: number, minutes: number = 0) => {
  const d = new Date();
  d.setHours(d.getHours() + hours);
  d.setMinutes(d.getMinutes() + minutes);
  return `${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`;
};

const INITIAL_PCS: PC[] = [
  ...Array.from({ length: 10 }, (_, i) => ({ 
    id: `pc-n-${i+1}`, 
    name: `${(i+1).toString().padStart(2, '0')}`, 
    zone: 'Normal' as ZoneType, 
    isLocked: true, 
    isProtected: true, 
    isOccupied: false 
  })),
  ...Array.from({ length: 10 }, (_, i) => ({ 
    id: `pc-v-${i+1}`, 
    name: `V${(i+11).toString().padStart(2, '0')}`, 
    zone: 'VIP' as ZoneType, 
    isLocked: true, 
    isProtected: true, 
    isOccupied: false 
  })),
  ...Array.from({ length: 5 }, (_, i) => ({ 
    id: `pc-b-${i+1}`, 
    name: `${(i+21).toString().padStart(2, '0')}`, 
    zone: 'Bootcamp' as ZoneType, 
    isLocked: true, 
    isProtected: true, 
    isOccupied: false 
  })),
];

const INITIAL_BOOKINGS: Booking[] = [
  // ========== ЗАВЕРШЕННЫЕ СЕССИИ (2 штуки) ==========
  // 1. Завершенная сессия на одном тарифе
  { 
    id: 'completed-1', 
    pcId: 'pc-n-1', 
    customerName: 'Алексей Соколов', 
    customerPhone: '+7 (915) 345-67-89',
    packageName: 'Пакет 2 часа',
    startTime: getTimeOffset(-4), 
    endTime: getTimeOffset(-2), 
    color: 'bg-slate-500', 
    type: 'Session',
    isCompleted: true,
    isPaid: true
  },
  // 2. Завершенная сессия с продлением
  { 
    id: 'completed-2', 
    pcId: 'pc-n-2', 
    customerName: 'Мария Иванова', 
    customerPhone: '+7 (920) 890-12-34',
    packageName: 'Пакет 3 часа',
    startTime: getTimeOffset(-5), 
    endTime: getTimeOffset(-2), 
    color: 'bg-slate-500', 
    type: 'Session',
    isCompleted: true,
    isPaid: true,
    renewals: [
      {
        startTime: getTimeOffset(-3),
        endTime: getTimeOffset(-2),
        packageName: 'Продление 1 час',
        addedAt: getTimeOffset(-3.5)
      }
    ]
  },
  
  // ========== АКТИВНЫЕ СЕССИИ (2 штуки) ==========
  // 1. Активная сессия по безлимитному абонементу
  { 
    id: 'active-3', 
    pcId: 'pc-v-11', // PC-11 (онлайн, т.к. 11 % 5 !== 0)
    customerName: 'Андрей Морозов', 
    customerPhone: '+7 (922) 012-34-56',
    packageName: 'Безлимит',
    startTime: getTimeOffset(-1), // Началась час назад, чтобы была точно активной
    endTime: '23:59', 
    color: 'bg-emerald-600', 
    type: 'Service',
    isPaid: true
  },
  // 4. Активная сессия по безлимитному абонементу на PC-17
  { 
    id: 'active-4', 
    pcId: 'pc-v-7', // PC-17 (онлайн, т.к. 17 % 5 !== 0)
    customerName: 'Иван Сидоров', 
    customerPhone: '+7 (923) 123-45-67',
    packageName: 'Безлимит',
    startTime: getTimeOffset(-0.5), // Началась полчаса назад
    endTime: '23:59', 
    color: 'bg-emerald-600', 
    type: 'Service',
    isPaid: true
  },
  // 5. Активная сессия с продлением
  { 
    id: 'active-5', 
    pcId: 'pc-n-7', // PC-07 (онлайн, т.к. 7 % 5 !== 0)
    customerName: 'Дмитрий Волков', 
    customerPhone: '+7 (925) 234-56-78',
    packageName: 'Пакет 2 часа',
    startTime: getTimeOffset(-1.5), // Началась 1.5 часа назад
    endTime: getTimeOffset(0.5), // Должна закончиться через 30 минут
    color: 'bg-emerald-600', 
    type: 'Session',
    isPaid: true,
    activatedBy: 'admin',
    paymentMethod: 'Карта',
    paymentAmount: 35,
    activatedAt: getTimeOffset(-1.5),
    renewals: [
      {
        startTime: getTimeOffset(-0.5), // Продление началось 30 минут назад
        endTime: getTimeOffset(1.5), // Продление закончится через 1.5 часа
        packageName: 'Продление 2 часа',
        addedAt: getTimeOffset(-0.5)
      }
    ]
  },
  // 6. Сессия с пересадкой (старая сессия на старом ПК - завершена)
  // ВАЖНО: endTime старой сессии должен точно совпадать с startTime новой сессии
  (() => {
    const transferTime = getTimeOffset(-0.5); // Момент пересадки (30 минут назад)
    return {
      id: 'transferred-old', 
      pcId: 'pc-n-8', // PC-08 (старый ПК)
      customerName: 'Сергей Лебедев', 
      customerPhone: '+7 (926) 345-67-89',
      packageName: 'Пакет 3 часа',
      startTime: getTimeOffset(-2), // Началась 2 часа назад
      endTime: transferTime, // Завершилась в момент пересадки (endTime = startTime новой сессии)
      color: 'bg-slate-500', 
      type: 'Session',
      isCompleted: true,
      isTransferred: true,
      transferToPcId: 'pc-n-9', // Пересажена на PC-09
      isPaid: true,
      activatedBy: 'mobile',
      paymentMethod: 'Онлайн',
      paymentAmount: 50,
      activatedAt: getTimeOffset(-2)
    };
  })(),
  // 7. Сессия с пересадкой (новая сессия на новом ПК - активна)
  // ВАЖНО: startTime новой сессии должен точно совпадать с endTime старой сессии
  (() => {
    const transferTime = getTimeOffset(-0.5); // Момент пересадки (30 минут назад)
    return {
      id: 'transferred-new', 
      pcId: 'pc-n-9', // PC-09 (новый ПК, онлайн, т.к. 9 % 5 !== 0)
      customerName: 'Сергей Лебедев', 
      customerPhone: '+7 (926) 345-67-89',
      packageName: 'Пакет 3 часа',
      startTime: transferTime, // Началась в момент пересадки (startTime = endTime старой сессии)
      endTime: getTimeOffset(2.5), // Закончится через 2.5 часа (осталось 3 часа - 30 минут уже отыграно)
      color: 'bg-emerald-600', 
      type: 'Session',
      transferFromPcId: 'pc-n-8', // Пересажена с PC-08
      isPaid: true,
      activatedBy: 'admin',
      paymentMethod: 'Онлайн',
      paymentAmount: 50,
      activatedAt: transferTime
    };
  })(),
  
  // ========== БУДУЩИЕ СЕССИИ (2 штуки) ==========
  // 1. Будущая сессия на одном тарифе
  { 
    id: 'future-1', 
    pcId: 'pc-n-6', // PC-06 (онлайн, т.к. 6 % 5 !== 0) 
    customerName: 'Олег Новиков', 
    customerPhone: '+7 (916) 456-78-90',
    packageName: 'Пакет 2 часа',
    startTime: getTimeOffset(2), 
    endTime: getTimeOffset(4), 
    color: 'bg-amber-500', 
    type: 'Session',
    isPaid: true
  },
  // 2. Будущая сессия по безлимитному абонементу
  { 
    id: 'future-2', 
    pcId: 'pc-v-13', // PC-13 (онлайн, т.к. 13 % 5 !== 0)
    customerName: 'Елена Петрова', 
    customerPhone: '+7 (917) 567-89-01',
    packageName: 'Безлимит',
    startTime: getTimeOffset(2), // Начнется через 2 часа, чтобы была точно будущей
    endTime: '23:59', 
    color: 'bg-amber-500', 
    type: 'Service',
    isPaid: true
  },
  // 3. Будущая неоплаченная сессия
  { 
    id: 'future-3', 
    pcId: 'pc-n-5', // PC-05 (онлайн, т.к. 5 % 5 === 0, но это тест)
    customerName: 'Анна Смирнова', 
    customerPhone: '+7 (918) 678-90-12',
    packageName: 'Пакет 3 часа',
    startTime: getTimeOffset(3), // Начнется через 3 часа
    endTime: getTimeOffset(6), 
    color: 'bg-amber-500', 
    type: 'Session',
    isPaid: false // Не оплачена
  }
];

const App: React.FC = () => {
  const [pcs, setPcs] = useState<PC[]>(INITIAL_PCS);
  // Используем INITIAL_BOOKINGS напрямую для демонстрации примеров
  const [bookings, setBookings] = useState<Booking[]>(INITIAL_BOOKINGS);
  const [pcModePeriods, setPcModePeriods] = useState<PcModePeriod[]>([]);
  const [isBookingModalOpen, setIsBookingModalOpen] = useState(false);
  const [viewingBooking, setViewingBooking] = useState<{ booking: Booking; pc: PC } | null>(null);

  // --- Управление временем (перенесено из ControlCenter для синхронизации) ---
  const [seconds, setSeconds] = useState(0);
  const [now, setNow] = useState(() => new Date());
  
  const [isTestTimeMode, setIsTestTimeMode] = useState(() => {
    try {
      const saved = localStorage.getItem('isTestTimeMode');
      return saved === 'true';
    } catch (e) { return false; }
  });

  const [testTime, setTestTime] = useState(() => {
    try {
      const saved = localStorage.getItem('testTime');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.date && parsed.time) return parsed;
      }
    } catch (e) { }
    const d = new Date();
    const year = d.getFullYear();
    const month = (d.getMonth() + 1).toString().padStart(2, '0');
    const day = d.getDate().toString().padStart(2, '0');
    return {
      date: `${year}-${month}-${day}`,
      time: `${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`
    };
  });

  useEffect(() => {
    const timer = setInterval(() => {
      setSeconds(s => s + 1);
      setNow(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const currentTime = useMemo(() => {
    if (isTestTimeMode) {
      const [year, month, day] = testTime.date.split('-').map(Number);
      const [hours, minutes] = testTime.time.split(':').map(Number);
      const date = new Date(year, month - 1, day, hours, minutes, seconds % 60, 0);
      return date;
    }
    return now;
  }, [isTestTimeMode, testTime, seconds, now]);

  useEffect(() => {
    try {
      localStorage.setItem('isTestTimeMode', isTestTimeMode.toString());
      localStorage.setItem('testTime', JSON.stringify(testTime));
    } catch (e) { }
  }, [isTestTimeMode, testTime]);
  // -----------------------------------------------------------------------

  // Отключаем сохранение в localStorage для демонстрации примеров
  // useEffect(() => {
  //   try {
  //     localStorage.setItem('bookings', JSON.stringify(bookings));
  //   } catch (e) {
  //     console.error('Ошибка сохранения бронирований в localStorage:', e);
  //   }
  // }, [bookings]);

  // Синхронизация статуса ПК с активными бронированиями
  useEffect(() => {
    console.log('=== App: useEffect Syncing PC status ===');
    console.log('App: Total bookings:', bookings.length);
    console.log('App: Bookings with startSession:', bookings.filter(b => b.startSession === true).map(b => ({ id: b.id, pcId: b.pcId, startSession: b.startSession })));
    
    setPcs(prevPcs => prevPcs.map(pc => {
      // Ищем активные бронирования для этого ПК
      const activeBookings = bookings.filter(b => {
        if (b.pcId !== pc.id) return false;
        if (b.isCompleted || b.isTransferred) return false;
        
        // Если startSession === true, сессия активна (строгая проверка)
        if (b.startSession === true) {
          console.log(`App: [SYNC] Found active booking with startSession=true for PC ${pc.name}:`, b.id, b.customerName);
          return true;
        }
        
        // Проверяем по времени
        if (!b.startTime) return false;
        
        const [sh, sm] = b.startTime.split(':').map(Number);
        let startDate: Date;
        if (b.date) {
          const [year, month, day] = b.date.split('-').map(Number);
          startDate = new Date(year, month - 1, day, sh || 0, sm || 0, 0);
        } else {
          startDate = new Date(currentTime);
          startDate.setHours(sh || 0, sm || 0, 0, 0);
          if (startDate.getTime() < currentTime.getTime() - 12 * 60 * 60 * 1000) {
            startDate.setDate(startDate.getDate() + 1);
          }
        }
        
        let endDate: Date;
        if (b.endTime && b.endTime !== 'бессрочное') {
          const [eh, em] = b.endTime.split(':').map(Number);
          if (b.date) {
            const [year, month, day] = b.date.split('-').map(Number);
            endDate = new Date(year, month - 1, day, eh || 0, em || 0, 0);
            if (endDate.getTime() <= startDate.getTime()) {
              endDate.setDate(endDate.getDate() + 1);
            }
          } else {
            endDate = new Date(startDate);
            endDate.setHours(eh || 0, em || 0, 0, 0);
            if (endDate.getTime() <= startDate.getTime()) {
              endDate.setDate(endDate.getDate() + 1);
            }
          }
        } else {
          endDate = new Date(startDate.getTime() + 24 * 60 * 60 * 1000);
        }
        
        const isActive = currentTime.getTime() >= (startDate.getTime() - 60000) && currentTime.getTime() < endDate.getTime();
        return isActive;
      });
      
      const shouldBeOccupied = activeBookings.length > 0;
      if (pc.isOccupied !== shouldBeOccupied) {
        console.log(`App: [SYNC] Updating PC ${pc.name} status: ${pc.isOccupied} -> ${shouldBeOccupied} (${activeBookings.length} active bookings)`);
        activeBookings.forEach(b => {
          console.log(`App: [SYNC] Active booking details:`, { id: b.id, startSession: b.startSession, startTime: b.startTime, date: b.date });
        });
      }
      
      return { ...pc, isOccupied: shouldBeOccupied };
    }));
    console.log('=== App: useEffect Syncing END ===');
  }, [bookings, currentTime]);

  const togglePCStatus = (id: string, field: 'isLocked' | 'isProtected') => {
    setPcs(prev => prev.map(pc => {
      if (pc.id === id) {
        return { ...pc, [field]: !pc[field] };
      }
      return pc;
    }));
  };

  // Управление периодами режимов ПК
  const addPcModePeriod = (period: Omit<PcModePeriod, 'id' | 'createdAt'>) => {
    const newPeriod: PcModePeriod = {
      ...period,
      id: Math.random().toString(36).substr(2, 9),
      createdAt: new Date().toISOString()
    };
    setPcModePeriods(prev => [...prev, newPeriod]);
  };

  const updatePcModePeriod = (id: string, updates: Partial<PcModePeriod>) => {
    setPcModePeriods(prev => prev.map(p => p.id === id ? { ...p, ...updates } : p));
  };

  const removePcModePeriod = (id: string) => {
    setPcModePeriods(prev => prev.filter(p => p.id !== id));
  };


  const addBooking = (booking: Booking) => {
    try {
      if (!booking.pcId || !booking.startTime) {
        console.error('App: Missing critical fields');
        return;
      }

      // Добавляем бронирование в список
      setBookings(prev => {
        const newList = [...prev, booking];
        return newList;
      });
      
      // Если startSession === true, активируем ПК ПРЯМО СЕЙЧАС
      const isActive = booking.startSession === true;
      
      if (isActive) {
        // Обновляем статус ПК
        setPcs(prev => {
          const updated = prev.map(pc => {
            if (pc.id === booking.pcId) {
              return { ...pc, isOccupied: true };
            }
            return pc;
          });
          return updated;
        });
        
        // НЕ открываем сайдбар автоматически после активации
        return;
      }
      
      // Если startSession !== true, обрабатываем как будущее бронирование
      
      console.log('App: Future booking mode (no immediate activation)');
      // Для будущих сессий проверяем время
      const now = new Date(currentTime);
      let startDate: Date;
      if (booking.date) {
        const [year, month, day] = booking.date.split('-').map(Number);
        const [sh, sm] = booking.startTime.split(':').map(Number);
        startDate = new Date(year, month - 1, day, sh || 0, sm || 0, 0);
      } else {
        startDate = new Date(currentTime);
        const [sh, sm] = booking.startTime.split(':').map(Number);
        startDate.setHours(sh || 0, sm || 0, 0, 0);
        if (startDate.getTime() < currentTime.getTime() - 12 * 60 * 60 * 1000) {
          startDate.setDate(startDate.getDate() + 1);
        }
      }
      
      let endDate: Date;
      if (booking.endTime && booking.endTime !== 'бессрочное') {
        const [eh, em] = booking.endTime.split(':').map(Number);
        if (booking.date) {
          const [year, month, day] = booking.date.split('-').map(Number);
          endDate = new Date(year, month - 1, day, eh || 0, em || 0, 0);
          if (endDate.getTime() <= startDate.getTime()) {
            endDate.setDate(endDate.getDate() + 1);
          }
        } else {
          endDate = new Date(startDate);
          endDate.setHours(eh || 0, em || 0, 0, 0);
          if (endDate.getTime() <= startDate.getTime()) {
            endDate.setDate(endDate.getDate() + 1);
          }
        }
      } else {
        endDate = new Date(startDate.getTime() + 24 * 60 * 60 * 1000);
      }
      
      // Проверяем, активна ли сессия сейчас (для будущих сессий без startSession)
      const isFutureActive = currentTime.getTime() >= (startDate.getTime() - 60000) && currentTime.getTime() < endDate.getTime();
      console.log('App: Future session check:', { isFutureActive, currentTime: currentTime.toISOString(), startDate: startDate.toISOString() });
      
      if (isFutureActive) {
        console.log('App: Activating PC for future session:', booking.pcId);
        setPcs(prev => prev.map(pc => pc.id === booking.pcId ? { ...pc, isOccupied: true } : pc));
      }
      
      console.log('=== App: addBooking END (FUTURE BOOKING) ===');
    } catch (err) {
      console.error('App: CRITICAL ERROR in addBooking:', err);
      console.error('App: Error stack:', err instanceof Error ? err.stack : 'No stack');
    }
  };

  const removeBooking = (bookingId: string, refund?: boolean, notify?: boolean) => {
    const booking = bookings.find(b => b.id === bookingId);
    
    // Отладка для ПК 4
    if (booking && (booking.pcId === 'pc-n-4')) {
      console.log(`[DEBUG removeBooking PC ${booking.pcId}] Удаляем бронь:`, {
        id: booking.id,
        customerName: booking.customerName,
        startTime: booking.startTime,
        endTime: booking.endTime,
        renewals: booking.renewals
      });
    }
    
    setBookings(prev => {
      const filtered = prev.filter(b => b.id !== bookingId);
      
      // Отладка для ПК 4
      if (booking && (booking.pcId === 'pc-n-4')) {
        console.log(`[DEBUG removeBooking PC ${booking.pcId}] Броней до удаления: ${prev.length}, после: ${filtered.length}`);
        console.log(`[DEBUG removeBooking PC ${booking.pcId}] Оставшиеся брони на ПК:`, filtered.filter(b => b.pcId === booking.pcId).map(b => ({
          id: b.id,
          customerName: b.customerName,
          startTime: b.startTime,
          endTime: b.endTime
        })));
      }
      
      return filtered;
    });
    // Логика возврата средств и оповещения (здесь можно добавить API вызовы)
    if (refund) {
      console.log(`Возврат средств для брони ${bookingId}`);
    }
    if (notify) {
      console.log(`Отправка оповещения клиенту для брони ${bookingId}`);
    }
    // Синхронизация статуса ПК - проверяем, есть ли другие активные брони
    if (booking) {
      const now = new Date();
      const activeBookings = bookings.filter(b => {
        if (b.id === bookingId) return false; // Исключаем удаляемую бронь
        if (b.pcId !== booking.pcId) return false;
        const [sh, sm] = b.startTime.split(':').map(Number);
        const [eh, em] = b.endTime.split(':').map(Number);
        const startDate = new Date();
        startDate.setHours(sh, sm, 0, 0);
        const endDate = new Date();
        endDate.setHours(eh, em, 0, 0);
        if (endDate.getTime() <= startDate.getTime()) {
          endDate.setDate(endDate.getDate() + 1);
        }
        return now.getTime() >= startDate.getTime() && now.getTime() < endDate.getTime();
      });
      setPcs(prev => prev.map(pc => 
        pc.id === booking.pcId ? { ...pc, isOccupied: activeBookings.length > 0 } : pc
      ));
    }
  };

  const transferBooking = (bookingId: string, newPcId: string) => {
    const booking = bookings.find(b => b.id === bookingId);
    if (!booking) return;

    const now = new Date();
    const [sh, sm] = booking.startTime.split(':').map(Number);
    const [eh, em] = booking.endTime.split(':').map(Number);
    const startDate = new Date();
    startDate.setHours(sh, sm, 0, 0);
    const endDate = new Date();
    endDate.setHours(eh, em, 0, 0);
    if (endDate.getTime() <= startDate.getTime()) {
      endDate.setDate(endDate.getDate() + 1);
    }

    // Вычисляем оставшееся время
    const remainingMs = endDate.getTime() - now.getTime();
    const remainingMinutes = Math.max(0, Math.floor(remainingMs / 60000));

    if (remainingMinutes <= 0) return;

    // ВАЖНО: Время пересадки - это текущее время (момент пересадки)
    // endTime старой сессии = startTime новой сессии = текущее время
    const transferTime = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
    
    // Вычисляем новое время окончания на новом ПК (текущее время + оставшееся время)
    const newEndDate = new Date(now.getTime() + remainingMinutes * 60000);
    const newEndTime = `${newEndDate.getHours().toString().padStart(2, '0')}:${newEndDate.getMinutes().toString().padStart(2, '0')}`;
    
    // startTime новой сессии = endTime старой сессии = момент пересадки
    const newStartTime = transferTime;

    // Помечаем старую бронь как пересаженную и завершенную
    // ВАЖНО: endTime старой сессии должен быть равен моменту пересадки
    setBookings(prev => prev.map(b => 
      b.id === bookingId 
        ? { ...b, isCompleted: true, isTransferred: true, transferToPcId: newPcId, endTime: transferTime }
        : b
    ));

    // Создаем новую бронь на новом ПК
    const newBooking: Booking = {
      id: Math.random().toString(36).substr(2, 9),
      pcId: newPcId,
      customerName: booking.customerName,
      customerPhone: booking.customerPhone,
      packageName: booking.packageName,
      startTime: newStartTime,
      endTime: newEndTime,
      color: booking.color,
      type: booking.type,
      transferFromPcId: booking.pcId, // Откуда пересадили
      renewals: booking.renewals
    };

    setBookings(prev => [...prev, newBooking]);

    // Синхронизация статуса ПК
    // Старый ПК освобождается
    const oldPcActiveBookings = bookings.filter(b => {
      if (b.id === bookingId) return false;
      if (b.pcId !== booking.pcId) return false;
      const [bsh, bsm] = b.startTime.split(':').map(Number);
      const [beh, bem] = b.endTime.split(':').map(Number);
      const bStartDate = new Date();
      bStartDate.setHours(bsh, bsm, 0, 0);
      const bEndDate = new Date();
      bEndDate.setHours(beh, bem, 0, 0);
      if (bEndDate.getTime() <= bStartDate.getTime()) {
        bEndDate.setDate(bEndDate.getDate() + 1);
      }
      return now.getTime() >= bStartDate.getTime() && now.getTime() < bEndDate.getTime();
    });

    // Новый ПК становится занятым
    setPcs(prev => prev.map(pc => {
      if (pc.id === booking.pcId) {
        return { ...pc, isOccupied: oldPcActiveBookings.length > 0 };
      }
      if (pc.id === newPcId) {
        return { ...pc, isOccupied: true };
      }
      return pc;
    }));
  };

  const changePcBooking = (bookingId: string, newPcId: string) => {
    const booking = bookings.find(b => b.id === bookingId);
    if (!booking) return;

    const now = new Date();
    const [sh, sm] = booking.startTime.split(':').map(Number);
    const [eh, em] = booking.endTime.split(':').map(Number);
    const startDate = new Date();
    startDate.setHours(sh, sm, 0, 0);
    const endDate = new Date();
    endDate.setHours(eh, em, 0, 0);
    if (endDate.getTime() <= startDate.getTime()) {
      endDate.setDate(endDate.getDate() + 1);
    }

    // Просто меняем ПК для будущих броней
    setBookings(prev => prev.map(b => 
      b.id === bookingId ? { ...b, pcId: newPcId } : b
    ));

    // Синхронизация статуса ПК
    setPcs(prev => prev.map(pc => {
      if (pc.id === booking.pcId) {
        // Старый ПК - проверяем, есть ли другие активные брони
        const activeBookings = bookings.filter(b => {
          if (b.id === bookingId) return false;
          if (b.pcId !== pc.id) return false;
          const [bsh, bsm] = b.startTime.split(':').map(Number);
          const [beh, bem] = b.endTime.split(':').map(Number);
          const bStartDate = new Date();
          bStartDate.setHours(bsh, bsm, 0, 0);
          const bEndDate = new Date();
          bEndDate.setHours(beh, bem, 0, 0);
          if (bEndDate.getTime() <= bStartDate.getTime()) {
            bEndDate.setDate(bEndDate.getDate() + 1);
          }
          return now.getTime() >= bStartDate.getTime() && now.getTime() < bEndDate.getTime();
        });
        return { ...pc, isOccupied: activeBookings.length > 0 };
      }
      if (pc.id === newPcId) {
        // Новый ПК - проверяем, активна ли бронь
        const isActive = now.getTime() >= startDate.getTime() && now.getTime() < endDate.getTime();
        // Также проверяем другие активные брони на этом ПК
        const otherActiveBookings = bookings.filter(b => {
          if (b.id === bookingId) return false;
          if (b.pcId !== newPcId) return false;
          const [bsh, bsm] = b.startTime.split(':').map(Number);
          const [beh, bem] = b.endTime.split(':').map(Number);
          const bStartDate = new Date();
          bStartDate.setHours(bsh, bsm, 0, 0);
          const bEndDate = new Date();
          bEndDate.setHours(beh, bem, 0, 0);
          if (bEndDate.getTime() <= bStartDate.getTime()) {
            bEndDate.setDate(bEndDate.getDate() + 1);
          }
          return now.getTime() >= bStartDate.getTime() && now.getTime() < bEndDate.getTime();
        });
        return { ...pc, isOccupied: isActive || otherActiveBookings.length > 0 };
      }
      return pc;
    }));
  };

  const updatePc = (pcId: string, updates: Partial<PC>) => {
    // ВАЖНО: Обновляем ПК, сохраняя имя ТОЧНО как передано
    // НЕ изменяем имя автоматически на основе зоны
    // НЕ форматируем имя (например, "V14" должно остаться "V14", а не стать "14")
    setPcs(prev => prev.map(pc => {
      if (pc.id === pcId) {
        // Сохраняем имя ПК точно как передано в updates.name
        // НЕ изменяем его автоматически, НЕ форматируем на основе зоны
        const updatedPc = { ...pc, ...updates };
        // Гарантируем, что имя сохраняется точно как передано
        if (updates.name !== undefined) {
          updatedPc.name = updates.name; // Сохраняем имя как есть, без изменений
        }
        return updatedPc;
      }
      return pc;
    }));
  };

  const updateBooking = (bookingId: string, updates: Partial<Booking>) => {
    setBookings(prev => prev.map(booking => {
      if (booking.id === bookingId) {
        return { ...booking, ...updates };
      }
      return booking;
    }));
  };

  const payBooking = (bookingId: string, paymentData: {
    amount: number;
    source: 'cash' | 'card';
  }) => {
    setBookings(prev => prev.map(booking => {
      if (booking.id === bookingId) {
        const paymentMethod = paymentData.source === 'cash' ? 'Наличные' : 'Карта';
        return {
          ...booking,
          isPaid: true,
          payments: {
            [paymentData.source]: paymentData.amount,
            cash: paymentData.source === 'cash' ? paymentData.amount : 0,
            card: paymentData.source === 'card' ? paymentData.amount : 0,
            online: 0,
            balance: 0,
            bonus: 0,
            promo: 0
          },
          paymentAmount: paymentData.amount,
          paymentMethod: paymentMethod
        };
      }
      return booking;
    }));
  };

  const extendSession = (bookingId: string, tariffName: string, paymentData: {
    amount: number;
    source: 'cash' | 'card';
  }) => {
    setBookings(prev => prev.map(booking => {
      if (booking.id === bookingId) {
        const now = new Date();
        const currentEndTime = booking.endTime || '';
        const [eh, em] = currentEndTime.split(':').map(Number);
        const endDate = new Date();
        endDate.setHours(eh, em, 0, 0);
        
        // Вычисляем длительность нового тарифа (упрощенно, можно улучшить)
        let additionalMinutes = 120; // По умолчанию 2 часа
        if (tariffName.includes('1 час')) additionalMinutes = 60;
        else if (tariffName.includes('2 часа')) additionalMinutes = 120;
        else if (tariffName.includes('3 часа')) additionalMinutes = 180;
        else if (tariffName.includes('4 часа')) additionalMinutes = 240;
        else if (tariffName.includes('5 часов')) additionalMinutes = 300;
        else if (tariffName.includes('6 часов')) additionalMinutes = 360;
        else if (tariffName.includes('8 часов')) additionalMinutes = 480;
        else if (tariffName.includes('12 часов')) additionalMinutes = 720;

        const newEndDate = new Date(endDate.getTime() + additionalMinutes * 60 * 1000);
        const newEndTime = `${newEndDate.getHours().toString().padStart(2, '0')}:${newEndDate.getMinutes().toString().padStart(2, '0')}`;

        const renewal: RenewalSegment = {
          startTime: currentEndTime,
          endTime: newEndTime,
          packageName: tariffName,
          addedAt: `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`
        };

        const paymentMethod = paymentData.source === 'cash' ? 'Наличные' : 'Карта';

        return {
          ...booking,
          endTime: newEndTime,
          renewals: [...(booking.renewals || []), renewal],
          payments: {
            ...booking.payments,
            [paymentData.source]: (booking.payments?.[paymentData.source] || 0) + paymentData.amount,
            cash: paymentData.source === 'cash' ? (booking.payments?.cash || 0) + paymentData.amount : (booking.payments?.cash || 0),
            card: paymentData.source === 'card' ? (booking.payments?.card || 0) + paymentData.amount : (booking.payments?.card || 0),
            online: booking.payments?.online || 0,
            balance: booking.payments?.balance || 0,
            bonus: booking.payments?.bonus || 0,
            promo: booking.payments?.promo || 0
          },
          paymentAmount: (booking.paymentAmount || 0) + paymentData.amount,
          paymentMethod: paymentMethod
        };
      }
      return booking;
    }));
  };

  const completeSession = (bookingId: string) => {
    const now = new Date();
    const endTime = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
    
    setBookings(prev => prev.map(booking => {
      if (booking.id === bookingId) {
        return {
          ...booking,
          isCompleted: true,
          actualEndTime: endTime,
          endTime: endTime
        };
      }
      return booking;
    }));

    // Обновляем статус ПК
    setPcs(prev => prev.map(pc => {
      if (pc.id === bookings.find(b => b.id === bookingId)?.pcId) {
        return { ...pc, isOccupied: false };
      }
      return pc;
    }));
  };

  const addBalance = (bookingId: string, paymentData: {
    amount: number;
    source: 'cash' | 'card';
  }) => {
    // Обновляем баланс сессии
    setBookings(prev => prev.map(booking => {
      if (booking.id === bookingId) {
        return {
          ...booking,
          balance: (booking.balance || 0) + paymentData.amount
        };
      }
      return booking;
    }));
    console.log('Пополнение баланса для сессии:', bookingId, paymentData);
  };

  const sellBar = (bookingId: string) => {
    // Заглушка для продажи бара
    console.log('Продажа бара для сессии:', bookingId);
    // Здесь можно открыть модальное окно для продажи бара
  };

  return (
    <div className="flex h-screen bg-[#F9FAFB] text-slate-800 text-[14px]">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <TopNav />
        <main className="flex-1 overflow-hidden">
          <ErrorBoundary>
            <ControlCenter 
              pcs={pcs} 
              bookings={bookings} 
              onToggleStatus={togglePCStatus}
              onAddBooking={addBooking}
              onRemoveBooking={removeBooking}
              onTransferBooking={transferBooking}
              onChangePcBooking={changePcBooking}
              onUpdateBooking={updateBooking}
              onPayBooking={payBooking}
              onExtendSession={extendSession}
              onCompleteSession={completeSession}
              onAddBalance={addBalance}
              onSellBar={sellBar}
              onUpdatePc={updatePc}
              pcModePeriods={pcModePeriods}
              onAddPcModePeriod={addPcModePeriod}
              onUpdatePcModePeriod={updatePcModePeriod}
              onRemovePcModePeriod={removePcModePeriod}
              isBookingModalOpen={isBookingModalOpen}
              onViewingBookingChange={setViewingBooking}
              viewingBooking={viewingBooking}
              onBookingModalOpenChange={setIsBookingModalOpen}
              currentTime={currentTime}
              isTestTimeMode={isTestTimeMode}
              setIsTestTimeMode={setIsTestTimeMode}
              testTime={testTime}
              setTestTime={setTestTime}
            />
          </ErrorBoundary>
        </main>
      </div>
    </div>
  );
};

export default App;
