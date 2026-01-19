
import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { PC, Booking } from '../types';

interface BookingModalProps {
  onClose: () => void;
  onSubmit: (data: any) => void;
  initialData?: any;
  allPcs: PC[];
  bookings?: Booking[];
  horizonMinutes: number;
  freeStatusThresholdMinutes?: number; // Порог для показа "Свободен на"
  error?: string | null;
}
// Функция для расчета времени окончания
const getCalculatedEndTime = (startTime: string, minutes: number | null): string => {
  if (minutes === null) return '23:59';
  const [h, m] = startTime.split(':').map(Number);
  const totalMins = h * 60 + m + minutes;
  const endH = Math.floor(totalMins / 60) % 24;
  const endM = totalMins % 60;
  return `${endH.toString().padStart(2, '0')}:${endM.toString().padStart(2, '0')}`;
};

// База тарифов с категориями
const TARIFF_CATEGORIES = {
  purchased: {
    name: 'Купленные',
    tariffs: [
      { name: '64 часа', minutes: 3840, price: '960 AED', expiry: null },
      { name: '32 часа', minutes: 1920, price: '640 AED', expiry: null },
      { name: '4 часа', minutes: 240, price: '120 AED', expiry: 168 } // 168 часов = 7 дней
    ]
  },
  combo: {
    name: 'Комбо',
    tariffs: [
      { name: 'Комбо 1', minutes: 120, price: '45 AED', bar: 'Напиток', tariff: '2 часа', expiry: null },
      { name: 'Комбо 2', minutes: 180, price: '65 AED', bar: 'Напиток + Снеки', tariff: '3 часа', expiry: null },
      { name: 'Комбо 3', minutes: 240, price: '90 AED', bar: 'Напиток + Снеки + Еда', tariff: '4 часа', expiry: null }
    ]
  },
  perMinute: {
    name: 'Поминутный',
    tariffs: [
      { 
        name: 'Поминутка', 
        minutes: null, 
        price: '1 AED/мин', 
        expiry: null,
        isPerMinute: true
      }
    ]
  },
  subscriptions: {
    name: 'Абонементы',
    tariffs: [
      { name: 'Безлимит', minutes: null, price: 'По запросу', expiry: null }
    ]
  },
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
  }
};

const BookingModal: React.FC<BookingModalProps & { minPerMinuteMinutes?: number }> = ({ onClose, onSubmit, initialData, allPcs, bookings = [], horizonMinutes, freeStatusThresholdMinutes = 12 * 60, minPerMinuteMinutes = 15, error }) => {
  // База клиентов
  const [clients, setClients] = useState([
    { name: 'Иван Иванов', phone: '1234567890', balance: 459, bonuses: 120 },
    { name: 'Петр Петров', phone: '1234567891', balance: 850, bonuses: 50 },
    { name: 'Мария Смирнова', phone: '1234567892', balance: 320, bonuses: 200 },
    { name: 'Анна Козлова', phone: '1234567893', balance: 1200, bonuses: 0 },
    { name: 'Сергей Волков', phone: '1234567894', balance: 650, bonuses: 80 },
    { name: 'Елена Новикова', phone: '1234567895', balance: 280, bonuses: 150 },
    { name: 'Дмитрий Морозов', phone: '1234567896', balance: 950, bonuses: 30 },
    { name: 'Ольга Павлова', phone: '1234567897', balance: 540, bonuses: 100 },
    { name: 'Алексей Соколов', phone: '1234567898', balance: 780, bonuses: 60 },
    { name: 'Наталья Лебедева', phone: '1234567899', balance: 420, bonuses: 90 }
  ]);

  // Определяем, открыто ли из ПК (quick booking)
  const isQuickBooking = !initialData?.startTime && initialData?.pcId;
  
  // Флаг, что пользователь вручную изменил дату/время
  const [isManualTime, setIsManualTime] = useState(false);
  
  // Состояние даты и времени начала
  const [startDate, setStartDate] = useState(() => {
    if (initialData?.date) {
      // Если дата пришла из initialData, используем её
      const [day, month, year] = initialData.date.split('.');
      return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
    }
    return new Date().toISOString().split('T')[0];
  });
  
  const [startTime, setStartTime] = useState(() => {
    if (initialData?.startTime && !isQuickBooking) {
      return initialData.startTime;
    }
    // Для quick booking используем текущее время
    const now = new Date();
    return `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
  });
  
  
  // Состояние длительности
  const [durationHours, setDurationHours] = useState(1);
  const [durationMinutes, setDurationMinutes] = useState(0);
  const [isDurationLocked, setIsDurationLocked] = useState(false); // Блокировка при выбранном тарифе
  
  // Состояние тарифа
  const [selectedTariff, setSelectedTariff] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<keyof typeof TARIFF_CATEGORIES>(() => {
    // Для незарегистрированных пользователей начинаем с категории "Пакеты" вместо "Купленные"
    return 'packages';
  });
  const [perMinuteType, setPerMinuteType] = useState<'fixed' | null>(null);
  const [perMinuteFixedMinutes, setPerMinuteFixedMinutes] = useState(minPerMinuteMinutes); // Используем значение из настроек
  const [tariffLimitedByNextBooking, setTariffLimitedByNextBooking] = useState(false); // Флаг, что тариф был ограничен следующей бронью
  
  // Состояние для выбора длительности сессии для абонементов и поминутного тарифа
  const [subscriptionSessionHours, setSubscriptionSessionHours] = useState(0);
  const [subscriptionSessionMinutes, setSubscriptionSessionMinutes] = useState(0);
  
  // Состояние для оплаты
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentData, setPaymentData] = useState({
    balance: 0,
    cash: 0,
    card: 0,
    bonus: 0,
    total: 0
  });
  
  
  // Функция для определения, является ли тариф купленным
  const isPurchasedTariff = useCallback((tariffName: string | null): boolean => {
    if (!tariffName) return false;
    const purchasedCategory = TARIFF_CATEGORIES.purchased;
    return purchasedCategory.tariffs.some(t => t.name === tariffName);
  }, []);
  
  // Функция для определения, является ли тариф абонементом или поминутным
  const isSubscriptionTariff = useCallback((tariffName: string | null): boolean => {
    if (!tariffName) return false;
    for (const category of Object.values(TARIFF_CATEGORIES)) {
      const tariff = category.tariffs.find(t => t.name === tariffName);
      if (tariff) {
        // Поминутный тариф
        if ((tariff as any).isPerMinute) return true;
        // Абонементы: из категории subscriptions, или тарифы >= 4 часов (240 минут)
        if (category.name === 'Абонементы') return true;
        if (tariff.minutes !== null && tariff.minutes >= 240) return true;
        // Также тарифы из категории "Купленные" с большим количеством часов считаются абонементами
        if (category.name === 'Купленные' && tariff.minutes !== null && tariff.minutes >= 240) return true;
      }
    }
    return false;
  }, []);
  
  // Функция для определения, является ли тариф поминутным
  const isPerMinuteTariff = useCallback((tariffName: string | null): boolean => {
    if (!tariffName) return false;
    for (const category of Object.values(TARIFF_CATEGORIES)) {
      const tariff = category.tariffs.find(t => t.name === tariffName);
      if (tariff && (tariff as any).isPerMinute) return true;
    }
    return false;
  }, []);
  
  // Реф для скролла тарифов
  const tariffsScrollRef = useRef<HTMLDivElement>(null);
  const categoriesScrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  
  // Проверяем возможность скролла
  const checkScrollButtons = () => {
    if (!tariffsScrollRef.current) return;
    const { scrollLeft, scrollWidth, clientWidth } = tariffsScrollRef.current;
    setCanScrollLeft(scrollLeft > 0);
    setCanScrollRight(scrollLeft < scrollWidth - clientWidth - 1);
  };
  
  // Проверяем скролл при изменении категории
  useEffect(() => {
    checkScrollButtons();
    if (tariffsScrollRef.current) {
      tariffsScrollRef.current.scrollLeft = 0; // Сбрасываем скролл при смене категории
    }
  }, [selectedCategory]);
  
  // Проверяем скролл при скролле
  useEffect(() => {
    const scrollElement = tariffsScrollRef.current;
    if (!scrollElement) return;
    
    scrollElement.addEventListener('scroll', checkScrollButtons);
    checkScrollButtons(); // Проверяем сразу
    
    return () => {
      scrollElement.removeEventListener('scroll', checkScrollButtons);
    };
  }, [selectedCategory]);
  
  // Состояние клиента
  const [phoneInput, setPhoneInput] = useState('');
  const [clientType, setClientType] = useState<'unknown' | 'register' | null>(null);
  const [contactData, setContactData] = useState('');
  const [comment, setComment] = useState(''); // Комментарий для неизвестного гостя
  const [filteredClients, setFilteredClients] = useState<any[]>([]);
  const [showClientOptions, setShowClientOptions] = useState(false);
  
  // Состояние для формы регистрации
  const [registerPhone, setRegisterPhone] = useState('');
  const [registerName, setRegisterName] = useState('');
  const [registerCode, setRegisterCode] = useState('');
  const [codeSent, setCodeSent] = useState(false);

  const handleSendCode = () => {
    if (!registerPhone || !registerName) {
      return;
    }
    setCodeSent(true);
  };

  const handleVerifyCode = () => {
    if (registerCode === '111111') {
      const newClient = {
        name: registerName,
        phone: registerPhone,
        balance: 0,
        bonuses: 0
      };
      setClients(prev => [...prev, newClient]);
      setPhoneInput(registerPhone);
      setClientType(null);
      // Сбрасываем поля регистрации
      setRegisterPhone('');
      setRegisterName('');
      setRegisterCode('');
      setCodeSent(false);
    }
  };
  
  
  const [bookingMode, setBookingMode] = useState<'playNow' | 'chooseTime' | null>(null);
  const [showWheelPicker, setShowWheelPicker] = useState(false);
  
  const selectedClient = clients.find(c => c.phone === phoneInput);
  const isClientSelected = !!(selectedClient || clientType === 'unknown' || (clientType === 'register' && phoneInput.length > 0));
  
  // Проверяем, можно ли выбирать ПК и тарифы
  // Для режима "Выбрать время" нужно сначала выбрать дату и время
  const canSelectPcAndTariff = isClientSelected && (bookingMode === 'playNow' || (bookingMode === 'chooseTime' && isManualTime));
  
  // При выборе режима "Играть сейчас" устанавливаем текущее время
  useEffect(() => {
    if (bookingMode === 'playNow') {
      const now = new Date();
      const today = now.toISOString().split('T')[0];
      const hours = now.getHours().toString().padStart(2, '0');
      const minutes = now.getMinutes().toString().padStart(2, '0');
      setStartDate(today);
      setStartTime(`${hours}:${minutes}`);
      setIsManualTime(false);
      setShowWheelPicker(false);
    } else if (bookingMode === 'chooseTime') {
      setShowWheelPicker(true);
      // Сбрасываем флаг ручного выбора времени при открытии календаря
      setIsManualTime(false);
    }
  }, [bookingMode]);
  
  // Фильтруем клиентов при вводе номера
  useEffect(() => {
    if (phoneInput.length > 0) {
      const filtered = clients.filter(client => 
        client.phone.includes(phoneInput) || client.name.toLowerCase().includes(phoneInput.toLowerCase())
      );
      setFilteredClients(filtered);
    } else {
      setFilteredClients([]);
    }
  }, [phoneInput, clients]);
  
  // Закрываем выпадающее меню при клике вне его
  useEffect(() => {
    if (!showClientOptions) return;
    
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Element;
      // Закрываем, если клик не на поле ввода и не на выпадающем списке
      if (!target.closest('.client-input-container') && !target.closest('.client-dropdown')) {
        setShowClientOptions(false);
      }
    };
    
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showClientOptions]);
  
  // Получаем только доступные ПК (онлайн и без активных сессий)
  const availablePcs = useMemo(() => {
    const now = new Date();
    
    return allPcs.filter((pc, idx) => {
      const pcNumber = idx + 1;
      const isOnline = pcNumber % 5 !== 0;
      if (!isOnline) return false;
      
      // Если это quick booking для этого ПК, разрешаем бронирование
      if (initialData?.pcId === pc.id) return true;
      
      // Проверяем, есть ли активная сессия на этом ПК
      const hasActiveSession = bookings.some(booking => {
        if (booking.pcId !== pc.id) return false;
        if (booking.isCompleted) return false;
        if (booking.isTransferred) return false;
        
        // Проверяем, активна ли сессия
        const [sh, sm] = booking.startTime.split(':').map(Number);
        const startDate = new Date();
        startDate.setHours(sh, sm, 0, 0);
        if (startDate.getTime() > now.getTime()) {
          startDate.setDate(startDate.getDate() - 1);
        }
        
        // Проверяем время окончания сессии
        if (booking.endTime) {
          const [eh, em] = booking.endTime.split(':').map(Number);
          const endDate = new Date();
          endDate.setHours(eh, em, 0, 0);
          if (endDate.getTime() <= startDate.getTime()) {
            endDate.setDate(endDate.getDate() + 1);
          }
          return now.getTime() >= startDate.getTime() && now.getTime() < endDate.getTime();
        }
        
        return false;
      });
      
      // Исключаем ПК с активными сессиями
      return !hasActiveSession;
    });
  }, [allPcs, bookings, initialData?.pcId]);
  
  const [selectedPc, setSelectedPc] = useState(() => {
    if (initialData?.pcId) {
      return initialData.pcId;
    }
    return allPcs.length > 0 ? allPcs[0].id : '';
  });
  
  // Сбрасываем флаг ограничения тарифа при смене ПК или режима бронирования
  useEffect(() => {
    setTariffLimitedByNextBooking(false);
  }, [selectedPc, bookingMode]);
  
  // Автоматически переключаем категорию, если выбрана "Купленные" для незарегистрированного пользователя
  useEffect(() => {
    if (selectedCategory === 'purchased' && !selectedClient) {
      // Переключаем на первую доступную категорию
      const availableCategories = Object.keys(TARIFF_CATEGORIES).filter(key => key !== 'purchased');
      if (availableCategories.length > 0) {
        setSelectedCategory(availableCategories[0] as keyof typeof TARIFF_CATEGORIES);
        setSelectedTariff(null);
      }
    }
  }, [selectedClient, selectedCategory]);
  
  // Функция для вычисления времени до следующей брони для ПК (в минутах)
  const getMinutesUntilNextBooking = useCallback((pcId: string): number | null => {
    const now = new Date();
    const pcBookings = bookings.filter(b => b.pcId === pcId);
    
    // Находим все будущие брони (не завершенные, не пересаженные)
    const futureBookings = pcBookings
      .map(b => {
        // Пропускаем завершенные и пересаженные брони
        if (b.isCompleted || b.isTransferred) return null;
        
        // Вычисляем дату начала брони
        const [sh, sm] = b.startTime.split(':').map(Number);
        let startDate: Date;
        
        if (b.date) {
          // Используем сохраненную фактическую дату
          const [year, month, day] = b.date.split('-').map(Number);
          startDate = new Date(year, month - 1, day, sh, sm, 0);
        } else {
          // Обратная совместимость: определяем startDate относительно текущего времени
          const startDateToday = new Date(now);
          startDateToday.setHours(sh, sm, 0, 0);
          
          const startDateTomorrow = new Date(now);
          startDateTomorrow.setDate(startDateTomorrow.getDate() + 1);
          startDateTomorrow.setHours(sh, sm, 0, 0);
          
          // Выбираем ближайшую будущую дату
          if (startDateToday.getTime() > now.getTime()) {
            startDate = startDateToday;
          } else {
            startDate = startDateTomorrow;
          }
        }
        
        // Проверяем, что это будущая бронь
        if (startDate.getTime() <= now.getTime()) return null;
        
        return { booking: b, startDate };
      })
      .filter((item): item is { booking: Booking; startDate: Date } => item !== null)
      .sort((a, b) => a.startDate.getTime() - b.startDate.getTime());
    
    if (futureBookings.length === 0) return null;
    
    const nextBooking = futureBookings[0];
    const secondsUntil = Math.floor((nextBooking.startDate.getTime() - now.getTime()) / 1000);
    const minutesUntil = Math.floor(secondsUntil / 60);
    
    return minutesUntil > 0 ? minutesUntil : null;
  }, [bookings]);

  // Функция для вычисления времени до следующей брони для ПК (форматированная строка)
  const getTimeUntilNextBooking = useCallback((pcId: string): string | null => {
    const minutesUntil = getMinutesUntilNextBooking(pcId);
    if (minutesUntil === null) return null;
    
    // Показываем время только если до следующей брони в пределах порога
    const thresholdMinutes = freeStatusThresholdMinutes;
    if (minutesUntil > thresholdMinutes) return null;
    
    // Форматируем время: "X ч Y мин" или "Y мин"
    const hours = Math.floor(minutesUntil / 60);
    const minutes = minutesUntil % 60;
    
    if (hours > 0) {
      return minutes > 0 ? `${hours} ч ${minutes} мин` : `${hours} ч`;
    } else {
      return `${minutes} мин`;
    }
  }, [getMinutesUntilNextBooking, freeStatusThresholdMinutes]);
  
  // Функции для изменения длительности (стрелки)
  const adjustDuration = (type: 'hours' | 'minutes', delta: number) => {
    // Если тариф выбран, снимаем его при изменении длительности
    if (isDurationLocked) {
      setSelectedTariff(null);
      setIsDurationLocked(false);
    }
    
    if (type === 'hours') {
      setDurationHours(Math.max(0, durationHours + delta));
    } else {
      const newMinutes = durationMinutes + delta;
      if (newMinutes < 0) {
        if (durationHours > 0) {
          setDurationHours(durationHours - 1);
          setDurationMinutes(59);
        }
      } else if (newMinutes >= 60) {
        setDurationHours(durationHours + 1);
        setDurationMinutes(newMinutes - 60);
      } else {
        setDurationMinutes(newMinutes);
      }
    }
  };
  
  // Находим выбранный тариф из всех категорий
  const findSelectedTariff = () => {
    if (!selectedTariff) return null;
    for (const category of Object.values(TARIFF_CATEGORIES)) {
      const tariff = category.tariffs.find(t => t.name === selectedTariff);
      if (tariff) return tariff;
    }
    return null;
  };

  // Вычисляем время окончания
  const calculateEndTime = useMemo(() => {
    if (selectedTariff) {
      const tariff = findSelectedTariff();
      if (tariff) {
        const isSubscription = isSubscriptionTariff(selectedTariff);
        
        if (isSubscription) {
          // Для абонементов используем выбранную длительность сессии
          const totalMins = subscriptionSessionHours * 60 + subscriptionSessionMinutes;
          return getCalculatedEndTime(startTime, totalMins);
        }
        
        if (tariff.minutes === null) {
          // Безлимит (не абонемент) - используем горизонт
          return getCalculatedEndTime(startTime, horizonMinutes);
        }
        
        // Для обычных тарифов (не абонементов) используем минуты тарифа
        const totalMinutes = tariff.minutes > horizonMinutes ? horizonMinutes : tariff.minutes;
        return getCalculatedEndTime(startTime, totalMinutes);
      }
    }
    
    // По длительности
    const totalMins = durationHours * 60 + durationMinutes;
    return getCalculatedEndTime(startTime, totalMins);
  }, [startTime, durationHours, durationMinutes, selectedTariff, horizonMinutes, subscriptionSessionHours, subscriptionSessionMinutes, isSubscriptionTariff]);
  
  // Проверяем, является ли время окончания плавающим (для удержания)
  const isFloatingEndTime = useMemo(() => {
    if (!selectedTariff) return false;
    // Для абонементов не используем удержание
    if (isSubscriptionTariff(selectedTariff)) return false;
    const tariff = findSelectedTariff();
    if (!tariff) return false;
    return tariff.minutes === null || (tariff.minutes !== null && tariff.minutes > horizonMinutes);
  }, [selectedTariff, horizonMinutes, isSubscriptionTariff]);
  
  // Вычисляем дату окончания
  const calculateEndDate = useMemo(() => {
    if (!calculateEndTime) return startDate;
    
    const [sh, sm] = startTime.split(':').map(Number);
    const [eh, em] = calculateEndTime.split(':').map(Number);
    const startMins = sh * 60 + sm;
    const endMins = eh * 60 + em;
    
    // Если время окончания меньше времени начала, значит перешли через полночь
    const tariff = findSelectedTariff();
    if (endMins < startMins || (tariff && tariff.minutes && tariff.minutes >= 1440)) {
      const date = new Date(startDate + 'T00:00:00');
      date.setDate(date.getDate() + 1);
      return date.toISOString().split('T')[0];
    }
    return startDate;
  }, [startDate, startTime, calculateEndTime, selectedTariff]);
  
  // При выборе тарифа обновляем длительность
  const handleTariffSelect = (tariffName: string) => {
    // Если тариф уже выбран - снимаем выбор
    if (selectedTariff === tariffName) {
      setSelectedTariff(null);
      setIsDurationLocked(false);
      setPerMinuteType(null);
      setTariffLimitedByNextBooking(false);
      setSubscriptionSessionHours(0);
      setSubscriptionSessionMinutes(0);
      // При снятии тарифа НЕ сбрасываем длительность - оставляем как есть
      return;
    }
    
    // Находим тариф до обновления состояния
    let tariff = null;
    let tariffCategory = null;
    for (const [categoryKey, category] of Object.entries(TARIFF_CATEGORIES)) {
      const found = category.tariffs.find(t => t.name === tariffName);
      if (found) {
        tariff = found;
        tariffCategory = categoryKey;
        break;
      }
    }
    
    // Проверяем, что купленные тарифы доступны только для зарегистрированных пользователей
    if (tariffCategory === 'purchased' && !selectedClient) {
      return; // Не позволяем выбрать купленный тариф для незарегистрированного пользователя
    }
    
    setSelectedTariff(tariffName);
    setTariffLimitedByNextBooking(false); // Сбрасываем флаг ограничения
    
    // Проверяем доступное время до следующей брони (только для режима "Играть сейчас")
    let availableMinutes: number | null = null;
    if (bookingMode === 'playNow' && selectedPc) {
      availableMinutes = getMinutesUntilNextBooking(selectedPc);
    }
    
    // Проверяем, является ли тариф абонементом или поминутным
    const isSubscription = isSubscriptionTariff(tariffName);
    
    // Для абонементов и поминутного тарифа
    if (isSubscription) {
      setIsDurationLocked(false); // Не блокируем длительность, пользователь выбирает сам
      // Для поминутного тарифа устанавливаем минимальную активацию
      if (tariff && (tariff as any).isPerMinute) {
        setSubscriptionSessionHours(Math.floor(minPerMinuteMinutes / 60));
        setSubscriptionSessionMinutes(minPerMinuteMinutes % 60);
      } else {
        // Для абонементов начинаем с 0
        setSubscriptionSessionHours(0);
        setSubscriptionSessionMinutes(0);
      }
      // Не устанавливаем durationHours/durationMinutes, они будут использоваться для выбора сессии
      setPerMinuteType(null); // Убираем старую логику поминутного тарифа
    } else {
      setIsDurationLocked(true); // Блокируем изменение длительности при выбранном тарифе
      
      if (tariff && tariff.minutes !== null) {
        // Учитываем удержание для безлимитных тарифов (не абонементов)
        let totalMinutes = tariff.minutes;
        if (tariff.name === 'Безлимит' && !isSubscription) {
          // Для безлимита (не абонемента) используем удержание
          totalMinutes = horizonMinutes;
        }
        
        // Ограничиваем тариф доступным временем, если есть следующая бронь
        if (availableMinutes !== null && availableMinutes < totalMinutes) {
          totalMinutes = availableMinutes;
          setTariffLimitedByNextBooking(true);
        }
        
        setDurationHours(Math.floor(totalMinutes / 60));
        setDurationMinutes(totalMinutes % 60);
      }
    }
  };
  
  // Находим подходящие тарифы для текущей длительности
  const matchingTariffs = useMemo(() => {
    const totalMinutes = durationHours * 60 + durationMinutes;
    if (totalMinutes === 0) return [];
    
    const matches: string[] = [];
    for (const category of Object.values(TARIFF_CATEGORIES)) {
      if (category.name === 'Комбо') continue; // Пропускаем комбо при поиске совпадений
      for (const tariff of category.tariffs) {
        if (tariff.minutes !== null && tariff.minutes === totalMinutes) {
          matches.push(tariff.name);
        }
      }
    }
    return matches;
  }, [durationHours, durationMinutes]);
  
  
  // При изменении длительности вручную - сбрасываем тариф
  const handleDurationChange = (type: 'hours' | 'minutes', value: number) => {
    // Если тариф выбран, снимаем его при изменении длительности
    if (isDurationLocked) {
      setSelectedTariff(null);
      setIsDurationLocked(false);
    }
    
    if (type === 'hours') {
      setDurationHours(value);
    } else {
      setDurationMinutes(value);
    }
  };
  
  const handlePhoneInput = (value: string) => {
    const digits = value.replace(/\D/g, '');
    setPhoneInput(digits);
    if (digits.length > 0) {
      setClientType(null);
    }
  };
  
  // Функция для расчета стоимости тарифа
  const calculateTariffPrice = useCallback((): number => {
    if (!selectedTariff) return 0;
    
    const tariff = findSelectedTariff();
    if (!tariff) return 0;
    
    // Для поминутного тарифа: 1 AED за минуту
    if (isPerMinuteTariff(selectedTariff)) {
      const totalMinutes = subscriptionSessionHours * 60 + subscriptionSessionMinutes;
      return totalMinutes * 1;
    }
    
    // Для других тарифов извлекаем цену из строки (например, "45 AED" -> 45)
    if (tariff.price) {
      const priceMatch = tariff.price.match(/(\d+)/);
      if (priceMatch) {
        return parseInt(priceMatch[1]);
      }
    }
    
    return 0;
  }, [selectedTariff, subscriptionSessionHours, subscriptionSessionMinutes, isPerMinuteTariff]);
  
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    console.log('handleSubmit triggered');
    
    // Проверка, что выбран режим и устройство
    if (!bookingMode || !selectedPc) {
      return;
    }
    
    // Если режим "Играть сейчас" и тариф не купленный - показываем модальное окно оплаты
    if (bookingMode === 'playNow' && selectedTariff && !isPurchasedTariff(selectedTariff)) {
      const totalPrice = calculateTariffPrice();
      setPaymentData({
        balance: 0,
        cash: 0,
        card: 0,
        bonus: 0,
        total: totalPrice
      });
      setShowPaymentModal(true);
      return;
    }
    
    // Если купленный тариф или режим "Выбрать время" - продолжаем обычную логику
    proceedWithBooking();
  };
  
  const proceedWithBooking = (payment?: { balance: number; cash: number; card: number; bonus: number; total: number }) => {
    console.log('=== BookingModal: proceedWithBooking START ===');
    console.log('BookingModal: bookingMode:', bookingMode, 'type:', typeof bookingMode);
    console.log('BookingModal: payment:', payment);
    console.log('BookingModal: selectedTariff:', selectedTariff);
    console.log('BookingModal: selectedPc:', selectedPc);
    
    // Проверка минимального времени бронирования
    const isPerMinute = selectedTariff && isPerMinuteTariff(selectedTariff);
    const isSubscription = selectedTariff && isSubscriptionTariff(selectedTariff) && !isPerMinute;
    
    if (!isPerMinute || (isPerMinute && subscriptionSessionHours * 60 + subscriptionSessionMinutes > 0)) {
      let totalMinutes = durationHours * 60 + durationMinutes;
      
      // Для абонементов и поминутного тарифа используем выбранную длительность сессии
      if (isSubscription || isPerMinute) {
        totalMinutes = subscriptionSessionHours * 60 + subscriptionSessionMinutes;
        if (totalMinutes === 0) {
          return;
        }
      }
      
      // Проверка минимального времени
      const minMinutes = isPerMinute ? minPerMinuteMinutes : 15;
      if (totalMinutes < minMinutes) {
        return;
      }
    }
    
    let customerName = 'Неизвестный гость';
    let customerPhone = '';
    let customerContact = '';
    
    if (phoneInput.length > 0) {
      const client = clients.find(c => c.phone === phoneInput);
      if (client) {
        customerName = client.name;
        customerPhone = client.phone;
      } else {
        customerPhone = phoneInput;
        customerName = phoneInput;
      }
    } else if (clientType === 'unknown') {
      customerName = 'Неизвестный гость';
      customerContact = contactData;
    } else if (clientType === 'register') {
      customerName = 'Новый клиент';
    }
    
    // Для quick booking или режима "Играть сейчас" используем актуальное время
    let finalStartTime = startTime;
    let finalStartDate = startDate;
    
    if (isQuickBooking || bookingMode === 'playNow') {
      const now = new Date();
      finalStartTime = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
      // КРИТИЧНО: Используем локальную дату (не UTC) для режима "Играть сейчас"
      const year = now.getFullYear();
      const month = (now.getMonth() + 1).toString().padStart(2, '0');
      const day = now.getDate().toString().padStart(2, '0');
      finalStartDate = `${year}-${month}-${day}`;
      console.log('BookingModal: playNow mode - using current date:', finalStartDate, 'time:', finalStartTime);
    }
    
    // Форматируем дату в формат DD.MM.YYYY для передачи в onSubmit
    // ВАЖНО: Используем finalStartDate напрямую, а не через new Date(), чтобы избежать проблем с часовыми поясами
    let formattedDate: string;
    if (finalStartDate.includes('-')) {
      // Если дата уже в формате YYYY-MM-DD, преобразуем в DD.MM.YYYY
      const [year, month, day] = finalStartDate.split('-');
      formattedDate = `${day}.${month}.${year}`;
    } else {
      // Если дата в другом формате, парсим через Date
      const dateObj = new Date(finalStartDate + 'T00:00:00');
      const d = dateObj.getDate().toString().padStart(2, '0');
      const m = (dateObj.getMonth() + 1).toString().padStart(2, '0');
      const y = dateObj.getFullYear();
      formattedDate = `${d}.${m}.${y}`;
    }
    
    // Пересчитываем время окончания с актуальным временем начала
    let finalEndTime = '23:59';
    
    // Пытаемся рассчитать время окончания на основе тарифа или длительности
    if (selectedTariff) {
      const tariff = findSelectedTariff();
      if (tariff) {
        if (isSubscriptionTariff(selectedTariff)) {
          const totalMinutes = subscriptionSessionHours * 60 + subscriptionSessionMinutes;
          finalEndTime = getCalculatedEndTime(finalStartTime, totalMinutes);
        } else if (tariff.minutes !== null) {
          finalEndTime = getCalculatedEndTime(finalStartTime, tariff.minutes);
        }
      }
    } else {
      const totalMinutes = durationHours * 60 + durationMinutes;
      finalEndTime = getCalculatedEndTime(finalStartTime, totalMinutes);
    }
    
    let packageName = selectedTariff || `Пакет ${durationHours}ч${durationMinutes > 0 ? ` ${durationMinutes}мин` : ''}`.trim();
    
    // Для абонементов и поминутного тарифа добавляем информацию о длительности сессии
    if (selectedTariff && isSubscriptionTariff(selectedTariff)) {
      const sessionTime = subscriptionSessionHours > 0 || subscriptionSessionMinutes > 0
        ? ` (сессия ${subscriptionSessionHours}ч ${subscriptionSessionMinutes}м)`
        : '';
      const priceInfo = isPerMinuteTariff(selectedTariff) && subscriptionSessionHours * 60 + subscriptionSessionMinutes > 0
        ? ` - ${(subscriptionSessionHours * 60 + subscriptionSessionMinutes) * 1} AED`
        : '';
      packageName = `${selectedTariff}${sessionTime}${priceInfo}`;
    }
    
    // Получаем название ПК
    const pc = allPcs.find(p => p.id === selectedPc);
    const pcName = pc?.name || 'ПК';
    
    // КРИТИЧЕСКАЯ ПРОВЕРКА: bookingMode должен быть установлен
    if (!bookingMode) {
      console.error('BookingModal: ERROR - bookingMode is null!');
      return;
    }
    
    // ПРОСТАЯ И ПРЯМАЯ ЛОГИКА
    const startSessionValue = bookingMode === 'playNow';
    
    console.log('🟡 BookingModal: proceedWithBooking FINAL');
    console.log('🟡 BookingModal: bookingMode =', bookingMode);
    console.log('🟡 BookingModal: startSession =', startSessionValue, typeof startSessionValue);
    console.log('🟡 BookingModal: selectedPc =', selectedPc);
    console.log('🟡 BookingModal: finalStartTime =', finalStartTime);
    console.log('🟡 BookingModal: finalEndTime =', finalEndTime);
    console.log('🟡 BookingModal: formattedDate =', formattedDate);

    const submitData = {
      customerName,
      customerPhone,
      customerContact,
      comment,
      pcId: selectedPc,
      startTime: finalStartTime,
      endTime: finalEndTime,
      date: formattedDate,
      packageName,
      type: 'Session',
      isPerMinute: perMinuteType !== null,
      perMinuteType: perMinuteType || null,
      perMinuteMinutes: perMinuteType === 'fixed' ? perMinuteFixedMinutes : null,
      payment: payment ? {
        balance: payment.balance,
        cash: payment.cash,
        card: payment.card,
        bonus: payment.bonus,
        total: payment.total
      } : null,
      startSession: startSessionValue // ПРЯМОЕ присвоение
    };
    
    console.log('🟡 BookingModal: Calling onSubmit with startSession =', submitData.startSession);
    onSubmit(submitData);
    
    // Закрываем модальное окно
    onClose();
  };
  
  // Обработчик подтверждения оплаты
  const handlePaymentConfirm = () => {
    const totalPaid = (selectedClient ? paymentData.balance : 0) + 
                      paymentData.cash + 
                      paymentData.card + 
                      (selectedClient ? paymentData.bonus : 0);
    if (totalPaid < paymentData.total) {
      return;
    }
    setShowPaymentModal(false);
    proceedWithBooking(paymentData);
  };
  
  const isUnlimited = selectedTariff === 'Безлимит' && !isSubscriptionTariff(selectedTariff);

  // Генерируем данные для WheelPicker
  const wheelDates = useMemo(() => {
    const dates = [];
    const now = new Date();
    const days = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'];
    const months = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
    
    for (let i = 0; i < 14; i++) {
      const d = new Date(now);
      d.setDate(now.getDate() + i);
      const isToday = i === 0;
      dates.push({
        full: d.toISOString().split('T')[0],
        label: `${days[d.getDay()]}, ${d.getDate()}`,
        month: months[d.getMonth()],
        isToday
      });
    }
    return dates;
  }, []);

  const wheelHours = Array.from({ length: 24 }, (_, i) => i.toString().padStart(2, '0'));
  const wheelMinutes = Array.from({ length: 60 }, (_, i) => i.toString().padStart(2, '0'));

  return (
    <>
      <div className="fixed inset-0 z-[100] pointer-events-none">
        <div className="fixed right-0 top-0 bottom-0 w-[500px] bg-white shadow-2xl border-l border-gray-200 flex flex-col pointer-events-auto overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100 bg-gray-50 flex-shrink-0">
          <h2 className="text-base font-black text-gray-900">Новое бронирование</h2>
          <button onClick={onClose} className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-gray-200 text-gray-400 hover:text-gray-600 transition-colors">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>

        <form id="booking-form" onSubmit={handleSubmit} className={`flex-1 overflow-y-auto px-4 py-4 space-y-4 ${showWheelPicker ? '[&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]' : ''}`}>
          {/* Сообщение об ошибке */}
          {error && (
            <div className="bg-red-50 border-2 border-red-200 rounded-lg p-3 mb-3">
              <div className="flex items-start gap-2">
                <svg className="w-4 h-4 text-red-600 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <p className="text-xs font-medium text-red-900">{error}</p>
              </div>
            </div>
          )}
          
          {/* 1. Клиент */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-gray-700">Клиент</label>
            
            {/* Поле ввода номера */}
            <div className="relative client-input-container">
              <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 z-10">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" /></svg>
              </div>
              <input
                type="text"
                value={phoneInput}
                onChange={(e) => handlePhoneInput(e.target.value)}
                onFocus={() => setShowClientOptions(true)}
                placeholder="Введите номер телефона"
                className="w-full bg-white border border-gray-200 rounded-lg pl-9 pr-3 py-2 text-xs font-medium focus:outline-none focus:border-slate-400"
              />
              {selectedClient && (
                <div className="absolute right-3 top-1/2 -translate-y-1/2 text-[12px] font-medium text-gray-600">
                  {selectedClient.name}
                </div>
              )}
            </div>
            
            {/* Выпадающий список клиентов и опций */}
            {showClientOptions && (
              <div className="client-dropdown bg-white border border-gray-200 rounded-xl shadow-lg max-h-40 overflow-y-auto">
                {/* Список найденных клиентов */}
                {filteredClients.map(client => (
                  <button
                    key={client.phone}
                    type="button"
                    onClick={() => {
                      setPhoneInput(client.phone);
                      setFilteredClients([]);
                      setClientType(null);
                      setShowClientOptions(false);
                    }}
                    className="w-full px-3 py-2 text-left hover:bg-gray-50 border-b border-gray-100 transition-colors"
                  >
                    <div className="text-xs font-medium text-gray-900">{client.name}</div>
                    <div className="text-[10px] text-gray-500">{client.phone}</div>
                  </button>
                ))}
                
                {/* Разделитель, если есть клиенты */}
                {filteredClients.length > 0 && (
                  <div className="border-t border-gray-200"></div>
                )}
                
                {/* Опции: Неизвестный гость и Зарегистрировать */}
                <button
                  type="button"
                  onClick={() => {
                    setClientType('unknown');
                    setPhoneInput('');
                    setFilteredClients([]);
                    setShowClientOptions(false);
                  }}
                  className={`w-full px-3 py-2 text-left hover:bg-gray-50 border-b border-gray-100 transition-colors ${
                    clientType === 'unknown' ? 'bg-gray-100' : ''
                  }`}
                >
                  <div className="text-xs font-medium text-gray-900">Неизвестный гость</div>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setClientType('register');
                    setShowClientOptions(false);
                  }}
                  className={`w-full px-3 py-2 text-left hover:bg-gray-50 transition-colors ${
                    clientType === 'register' ? 'bg-gray-100' : ''
                  }`}
                >
                  <div className="text-xs font-medium text-gray-900">Зарегистрировать</div>
                </button>
              </div>
            )}

            {/* Поле контактных данных для неизвестного гостя */}
            {clientType === 'unknown' && (
              <div className="space-y-3 bg-gray-50 border border-gray-200 rounded-lg p-3">
                <div className="space-y-1">
                  <label className="text-[12px] font-medium text-gray-600">Контактные данные</label>
                  <input
                    type="text"
                    value={contactData}
                    onChange={(e) => setContactData(e.target.value)}
                    placeholder="+7 (999) 123-45-67 или ссылка"
                    className="w-full bg-white border border-gray-200 rounded-lg px-3 py-2 text-xs font-medium focus:outline-none focus:border-slate-400"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[12px] font-medium text-gray-600">Комментарий</label>
                  <textarea
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Напр. забронировал по телефону"
                    className="w-full bg-white border border-gray-200 rounded-lg px-3 py-2 text-xs font-medium focus:outline-none focus:border-slate-400 min-h-[60px]"
                  />
                </div>
              </div>
            )}

            {/* Форма регистрации для нового клиента */}
            {clientType === 'register' && (
              <div className="space-y-3 bg-gray-50 border border-gray-200 rounded-lg p-3">
                <div className="text-xs font-bold text-gray-900 mb-1">Регистрация нового клиента</div>
                
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-gray-500 uppercase">Имя</label>
                  <input
                    type="text"
                    value={registerName}
                    onChange={(e) => setRegisterName(e.target.value)}
                    placeholder="Введите имя"
                    className="w-full bg-white border border-gray-200 rounded-lg px-3 py-2 text-xs font-medium focus:outline-none focus:border-slate-400"
                    disabled={codeSent}
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-gray-500 uppercase">Номер телефона</label>
                  <input
                    type="text"
                    value={registerPhone}
                    onChange={(e) => setRegisterPhone(e.target.value.replace(/\D/g, ''))}
                    placeholder="79991234567"
                    className="w-full bg-white border border-gray-200 rounded-lg px-3 py-2 text-xs font-medium focus:outline-none focus:border-slate-400"
                    disabled={codeSent}
                  />
                </div>

                {!codeSent ? (
                  <button
                    type="button"
                    onClick={handleSendCode}
                    className="w-full bg-slate-700 text-white py-2 rounded-lg text-xs font-bold hover:bg-slate-800 transition-colors"
                  >
                    Отправить код
                  </button>
                ) : (
                  <div className="space-y-3 animate-in fade-in slide-in-from-top-2">
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-gray-500 uppercase">Код подтверждения</label>
                      <input
                        type="text"
                        maxLength={6}
                        value={registerCode}
                        onChange={(e) => setRegisterCode(e.target.value.replace(/\D/g, ''))}
                        placeholder="111111"
                        className="w-full bg-white border border-gray-200 rounded-lg px-3 py-2 text-xs font-medium focus:outline-none focus:border-slate-400 tracking-[0.5em] text-center"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleVerifyCode}
                      className="w-full bg-green-600 text-white py-2 rounded-lg text-xs font-bold hover:bg-green-700 transition-colors"
                    >
                      Подтвердить и выбрать
                    </button>
                    <button
                      type="button"
                      onClick={() => setCodeSent(false)}
                      className="w-full text-[10px] text-gray-500 font-medium hover:underline"
                    >
                      Изменить данные
                    </button>
                  </div>
                )}
              </div>
            )}
            
            {/* Информация о выбранном клиенте: баланс и бонусы */}
            {selectedClient && (
              <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 bg-black rounded flex items-center justify-center">
                      <svg className="w-5 h-5 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z" />
                      </svg>
                    </div>
                    <div>
                      <div className="text-xs font-bold text-gray-900">{selectedClient.balance} aed</div>
                      <div className="text-[10px] text-gray-500">Баланс</div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs font-bold text-gray-900">{selectedClient.bonuses}</div>
                    <div className="text-[10px] text-gray-500">Бонусы</div>
                  </div>
                </div>
              </div>
            )}
          </div>
          
          {/* Кнопки выбора режима: Играть сейчас / Выбрать время */}
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => isClientSelected && setBookingMode('playNow')}
              disabled={!isClientSelected}
              className={`flex-1 px-4 py-3 rounded-xl text-sm font-bold transition-all flex items-center justify-center gap-2 ${
                !isClientSelected
                  ? 'bg-gray-50 border-2 border-gray-100 text-gray-300 cursor-not-allowed opacity-50'
                  : bookingMode === 'playNow'
                  ? 'bg-green-500 text-white shadow-lg shadow-green-200 ring-2 ring-green-500 ring-offset-1'
                  : 'bg-white border-2 border-gray-100 text-gray-400 hover:border-gray-200 hover:text-gray-600'
              }`}
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              Играть сейчас
            </button>
            <button
              type="button"
              onClick={() => isClientSelected && setBookingMode('chooseTime')}
              disabled={!isClientSelected}
              className={`flex-1 px-4 py-3 rounded-xl text-sm font-bold transition-all flex items-center justify-center gap-2 ${
                !isClientSelected
                  ? 'bg-gray-50 border-2 border-gray-100 text-gray-300 cursor-not-allowed opacity-50'
                  : bookingMode === 'chooseTime'
                  ? 'bg-slate-700 text-white shadow-lg shadow-slate-200 ring-2 ring-slate-700 ring-offset-1'
                  : 'bg-white border-2 border-gray-100 text-gray-400 hover:border-gray-200 hover:text-gray-600'
              }`}
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              Выбрать время
            </button>
          </div>
          
          {/* Компактное отображение выбранного времени - показывается над устройствами когда выбран режим "Выбрать время" */}
          {bookingMode === 'chooseTime' && (
            <div 
              onClick={() => isClientSelected && setShowWheelPicker(true)}
              className={`bg-white border border-gray-200 rounded-xl p-3 flex items-center justify-between transition-colors mb-4 ${
                isClientSelected ? 'cursor-pointer hover:border-slate-400' : 'cursor-not-allowed opacity-50'
              }`}
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-slate-100 rounded-lg flex items-center justify-center text-slate-600">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                </div>
                <div>
                  <div className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Дата и время начала</div>
                  <div className="text-sm font-black text-gray-900">
                    {(() => {
                      const date = wheelDates.find(d => d.full === startDate);
                      const [h, m] = startTime.split(':');
                      return `${date ? date.label : startDate} ${date?.month || ''} в ${h}:${m}`;
                    })()}
                  </div>
                </div>
              </div>
              <div className="text-slate-400">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
                </svg>
              </div>
            </div>
          )}
          
          {/* Список устройств */}
          <div className={`space-y-4 ${!canSelectPcAndTariff ? 'opacity-50 pointer-events-none' : ''}`}>
            <label className="text-xs font-semibold text-gray-700">
              Выберите устройство
              {bookingMode === 'chooseTime' && !isManualTime && (
                <span className="ml-2 text-[10px] text-amber-600 font-normal">(сначала выберите дату и время)</span>
              )}
            </label>
            
            {/* Группировка по зонам */}
            {(() => {
              const zonesMap = new Map<ZoneType, PC[]>();
              allPcs.forEach(pc => {
                if (!zonesMap.has(pc.zone)) {
                  zonesMap.set(pc.zone, []);
                }
                zonesMap.get(pc.zone)!.push(pc);
              });
              
              const zoneLabels: Record<ZoneType, string> = {
                'Normal': 'Normal',
                'VIP': 'VIP',
                'Bootcamp': 'Bootcamp'
              };
              
              return Array.from(zonesMap.entries()).map(([zone, pcs]) => (
                <div key={zone} className="space-y-2">
                  <div className="flex items-center justify-between px-2">
                    <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">{zoneLabels[zone]}</span>
                    <span className="text-[10px] text-gray-400 font-bold">{pcs.length}</span>
                  </div>
                  <div className="grid grid-cols-6 gap-2">
                    {pcs.map(pc => {
                      const timeUntilNext = getTimeUntilNextBooking(pc.id);
                      const now = new Date();
                      
                      // Находим активную сессию и вычисляем остаток времени
                      let activeBooking: Booking | null = null;
                      let remainingTime: string | null = null;
                      
                      for (const booking of bookings) {
                        if (booking.pcId !== pc.id) continue;
                        if (booking.isCompleted) continue;
                        if (booking.isTransferred) continue;
                        
                        // Используем дату из бронирования если есть
                        let startDate: Date;
                        if (booking.date) {
                          const [year, month, day] = booking.date.split('-').map(Number);
                          const [sh, sm] = booking.startTime.split(':').map(Number);
                          startDate = new Date(year, month - 1, day, sh, sm, 0);
                        } else {
                          const [sh, sm] = booking.startTime.split(':').map(Number);
                          startDate = new Date();
                          startDate.setHours(sh, sm, 0, 0);
                          if (startDate.getTime() > now.getTime()) {
                            startDate.setDate(startDate.getDate() - 1);
                          }
                        }
                        
                        // Проверяем, что сессия уже началась
                        if (now.getTime() < startDate.getTime()) {
                          continue; // Это будущая сессия, не активная
                        }
                        
                        let isActive = false;
                        if (booking.endTime) {
                          const [eh, em] = booking.endTime.split(':').map(Number);
                          const endDate = new Date(startDate);
                          endDate.setHours(eh, em, 0, 0);
                          if (endDate.getTime() <= startDate.getTime()) {
                            endDate.setDate(endDate.getDate() + 1);
                          }
                          isActive = now.getTime() < endDate.getTime();
                          
                          // Вычисляем остаток времени
                          if (isActive) {
                            const remainingSeconds = Math.max(0, Math.floor((endDate.getTime() - now.getTime()) / 1000));
                            const remainingMinutes = Math.floor(remainingSeconds / 60);
                            const hours = Math.floor(remainingMinutes / 60);
                            const minutes = remainingMinutes % 60;
                            if (hours > 0) {
                              remainingTime = `${hours}ч ${minutes}м`;
                            } else {
                              remainingTime = `${minutes}м`;
                            }
                          }
                        }
                        
                        if (isActive) {
                          activeBooking = booking;
                          break;
                        }
                      }
                      
                      const hasActiveSession = activeBooking !== null;
                      
                      // ПК недоступен только если есть активная сессия (isLocked не блокирует выбор)
                      const isUnavailable = hasActiveSession;
                      // Можно выбрать если: можно выбирать ПК/тарифы И нет активной сессии
                      const canSelect = canSelectPcAndTariff && !isUnavailable;
                      
                      return (
                        <button
                          key={pc.id}
                          type="button"
                          onClick={() => canSelect && setSelectedPc(pc.id)}
                          disabled={!canSelect}
                          className={`relative flex flex-col items-center gap-1 transition-all ${
                            !canSelect
                              ? 'opacity-50 cursor-not-allowed'
                              : selectedPc === pc.id
                              ? ''
                              : 'hover:scale-105'
                          }`}
                        >
                          <div className={`w-12 h-10 flex flex-col items-center justify-center rounded-lg text-[13px] font-black border transition-all relative ${
                            !canSelect
                              ? 'bg-red-50/60 text-red-500/60 border-red-100/50'
                              : selectedPc === pc.id
                              ? 'bg-green-500 text-white border-green-500 shadow-lg ring-2 ring-green-500 ring-offset-1'
                              : timeUntilNext
                              ? 'bg-amber-50/80 text-amber-700 border-amber-200/60 shadow-sm'
                              : pc.isLocked
                              ? 'bg-gray-50/80 text-gray-500 border-gray-200/60 shadow-sm'
                              : 'bg-slate-100/80 text-slate-700 border-slate-200/60 shadow-sm'
                          }`}>
                            {hasActiveSession && (
                              <svg className="w-3 h-3 absolute top-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                              </svg>
                            )}
                            <span className={hasActiveSession ? 'mt-1.5' : ''}>{pc.name}</span>
                          </div>
                          {hasActiveSession && remainingTime && (
                            <span className="text-[9px] text-red-600 font-medium">{remainingTime}</span>
                          )}
                          {!hasActiveSession && timeUntilNext && canSelect && (
                            <span className="text-[9px] text-amber-600 font-medium">{timeUntilNext}</span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ));
            })()}
          </div>

          {/* 3. Длительность - показывается только для режима "Выбрать время" */}
          {bookingMode === 'chooseTime' && (
            <div className={`space-y-3 ${!isClientSelected ? 'opacity-50 pointer-events-none' : ''}`}>
              {/* Длительность */}
              <div className="space-y-2 bg-gray-50 border border-gray-200 rounded-xl p-3">
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-gray-700">Длительность</label>
                  {isDurationLocked && (
                    <span className="text-[10px] text-amber-600 font-medium">Заблокировано тарифом</span>
                  )}
                </div>
                
                <div className="flex items-center justify-center gap-1.5">
                  <div className="flex items-center gap-1 bg-white border border-gray-200 rounded-lg px-2 py-1.5">
                    <button
                      type="button"
                      onClick={() => isClientSelected && adjustDuration('hours', 1)}
                      disabled={!isClientSelected || isDurationLocked}
                      className={`w-5 h-5 flex items-center justify-center rounded transition-all ${
                        !isClientSelected || isDurationLocked
                          ? 'opacity-40 cursor-not-allowed' 
                          : 'hover:bg-gray-100 active:scale-95'
                      }`}
                    >
                      <svg className="w-3 h-3 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 9l-7 7-7-7" /></svg>
                    </button>
                    <input
                      type="number"
                      min="0"
                      value={durationHours}
                      onChange={(e) => isClientSelected && handleDurationChange('hours', parseInt(e.target.value) || 0)}
                      disabled={!isClientSelected || isDurationLocked}
                      className={`w-10 text-center text-xs font-semibold text-gray-900 bg-transparent border-0 focus:outline-none ${
                        !isClientSelected || isDurationLocked ? 'opacity-50 cursor-not-allowed' : ''
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => isClientSelected && adjustDuration('hours', -1)}
                      disabled={!isClientSelected || isDurationLocked}
                      className={`w-5 h-5 flex items-center justify-center rounded transition-all ${
                        !isClientSelected || isDurationLocked
                          ? 'opacity-40 cursor-not-allowed' 
                          : 'hover:bg-gray-100 active:scale-95'
                      }`}
                    >
                      <svg className="w-3 h-3 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 15l7-7 7 7" /></svg>
                    </button>
                    <span className="text-[10px] font-medium text-gray-500 ml-0.5">ч</span>
                  </div>
                  
                  <span className="text-xs font-bold text-gray-300">:</span>
                  
                  <div className="flex items-center gap-1 bg-white border border-gray-200 rounded-lg px-2 py-1.5">
                    <button
                      type="button"
                      onClick={() => isClientSelected && adjustDuration('minutes', 1)}
                      disabled={!isClientSelected || isDurationLocked}
                      className={`w-5 h-5 flex items-center justify-center rounded transition-all ${
                        !isClientSelected || isDurationLocked
                          ? 'opacity-40 cursor-not-allowed' 
                          : 'hover:bg-gray-100 active:scale-95'
                      }`}
                    >
                      <svg className="w-3 h-3 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 9l-7 7-7-7" /></svg>
                    </button>
                    <input
                      type="number"
                      min="0"
                      max="59"
                      value={durationMinutes}
                      onChange={(e) => isClientSelected && handleDurationChange('minutes', parseInt(e.target.value) || 0)}
                      disabled={!isClientSelected || isDurationLocked}
                      className={`w-10 text-center text-xs font-semibold text-gray-900 bg-transparent border-0 focus:outline-none ${
                        !isClientSelected || isDurationLocked ? 'opacity-50 cursor-not-allowed' : ''
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => isClientSelected && adjustDuration('minutes', -1)}
                      disabled={!isClientSelected || isDurationLocked}
                      className={`w-5 h-5 flex items-center justify-center rounded transition-all ${
                        !isClientSelected || isDurationLocked
                          ? 'opacity-40 cursor-not-allowed' 
                          : 'hover:bg-gray-100 active:scale-95'
                      }`}
                    >
                      <svg className="w-3 h-3 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 15l7-7 7 7" /></svg>
                    </button>
                    <span className="text-[10px] font-medium text-gray-500 ml-0.5">мин</span>
                  </div>
                </div>

                {/* Время окончания */}
                <div className="mt-2 pt-2 border-t border-gray-200 text-center">
                  <div className="text-[11px] text-gray-500 font-medium">
                    Окончание: <span className="text-gray-900 font-bold">
                      {calculateEndTime ? (
                        <>
                          {(() => {
                            const [day, month, year] = calculateEndDate.split('-');
                            const [sDay, sMonth, sYear] = startDate.split('-');
                            const dateStr = calculateEndDate !== startDate 
                              ? `${day}.${month}.${year}` 
                              : `${sDay}.${sMonth}.${sYear}`;
                            return `${calculateEndTime} ${dateStr}`;
                          })()}
                          {isFloatingEndTime && (
                            <span className="ml-1 text-[10px] text-amber-600 font-normal">(плавающее)</span>
                          )}
                        </>
                      ) : 'Бессрочное'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 4. Тариф */}
          <div className={`space-y-3 ${!canSelectPcAndTariff || !selectedPc ? 'opacity-50 pointer-events-none' : ''}`}>
            <label className="text-xs font-semibold text-gray-700">
              Тариф
              {bookingMode === 'chooseTime' && !isManualTime && (
                <span className="ml-2 text-[10px] text-amber-600 font-normal">(сначала выберите дату и время)</span>
              )}
            </label>
            
            {/* Переключатели категорий */}
            <div 
              ref={categoriesScrollRef}
              className="flex gap-2 overflow-x-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]"
              onWheel={(e) => {
                // Горизонтальная прокрутка колесом мыши
                if (categoriesScrollRef.current) {
                  e.preventDefault();
                  categoriesScrollRef.current.scrollLeft += e.deltaY;
                }
              }}
            >
              {Object.entries(TARIFF_CATEGORIES)
                .filter(([categoryKey]) => {
                  // Скрываем категорию "Купленные" для незарегистрированных пользователей
                  if (categoryKey === 'purchased' && !selectedClient) {
                    return false;
                  }
                  return true;
                })
                .map(([categoryKey, category]) => (
                  <button
                    key={categoryKey}
                    type="button"
                    onClick={() => {
                      if (canSelectPcAndTariff && selectedPc) {
                        setSelectedCategory(categoryKey as keyof typeof TARIFF_CATEGORIES);
                        setSelectedTariff(null); // Сбрасываем выбор тарифа при смене категории
                        setPerMinuteType(null);
                      }
                    }}
                    disabled={!canSelectPcAndTariff || !selectedPc}
                    className={`px-4 py-2 rounded-lg text-[12px] font-semibold transition-all flex-shrink-0 ${
                      !canSelectPcAndTariff || !selectedPc
                        ? 'bg-gray-50 text-gray-300 cursor-not-allowed'
                        : selectedCategory === categoryKey
                        ? 'bg-black text-white'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    {category.name}
                  </button>
                ))}
            </div>
            
            {/* Карточки тарифов с горизонтальным скроллом */}
            <div className="relative">
              <div
                ref={tariffsScrollRef}
                className="flex gap-2 overflow-x-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]"
                onWheel={(e) => {
                  // Горизонтальная прокрутка колесом мыши
                  if (tariffsScrollRef.current) {
                    e.preventDefault();
                    tariffsScrollRef.current.scrollLeft += e.deltaY;
                  }
                }}
              >
                {TARIFF_CATEGORIES[selectedCategory].tariffs.map(tariff => {
                  const isSelected = selectedTariff === tariff.name;
                  const isMatching = matchingTariffs.includes(tariff.name) && !selectedTariff;
                  const isCombo = selectedCategory === 'combo';
                  const isPerMinute = (tariff as any).isPerMinute;
                  const isPerMinuteFixed = isPerMinute && (tariff as any).perMinuteType === 'fixed';
                  
                  return (
                    <div
                      key={tariff.name}
                      className={`relative flex-shrink-0 w-[calc(33.333%-0.5rem)] min-w-[140px] rounded-xl border-2 transition-all ${
                        isSelected
                          ? 'bg-black border-black'
                          : isMatching
                            ? 'bg-blue-50 border-blue-300'
                            : 'bg-white border-gray-200'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          if (canSelectPcAndTariff && selectedPc) {
                            handleTariffSelect(tariff.name);
                          }
                        }}
                        disabled={!canSelectPcAndTariff || !selectedPc}
                        className={`w-full p-3 text-left ${!canSelectPcAndTariff || !selectedPc ? 'opacity-50 cursor-not-allowed' : ''} ${isSelected ? 'text-white' : 'text-gray-900'}`}
                      >
                      <div className={`text-xs font-bold mb-1 ${isSelected ? 'text-white' : 'text-gray-900'}`}>
                        {tariff.name}
                      </div>
                      
                      {/* Для комбо показываем информацию о баре */}
                      {isCombo && (tariff as any).bar && (
                        <div className={`text-[11px] mb-2 ${isSelected ? 'text-white/80' : 'text-purple-600 font-medium'}`}>
                          {(tariff as any).bar}
                        </div>
                      )}
                      
                      {/* Для поминутного тарифа показываем тип */}
                      
                        {/* Статус срока действия */}
                        {tariff.expiry ? (
                          <div className="bg-green-100 text-gray-900 text-[10px] font-medium px-2 py-0.5 rounded mb-2 inline-block">
                            Validity: {tariff.expiry} h.
                          </div>
                        ) : !isCombo && !isPerMinute && (
                          <div className="bg-green-100 text-gray-900 text-[10px] font-medium px-2 py-0.5 rounded mb-2 inline-block">
                            No Expiry
                          </div>
                        )}
                        
                        <div className="space-y-1">
                          <div className={`text-[11px] flex items-center gap-1 ${isSelected ? 'text-white/90' : 'text-gray-600'}`}>
                            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                            {tariff.minutes ? `${Math.floor(tariff.minutes / 60)} h.` : 'Unlimited'}
                            {isCombo && (tariff as any).tariff && (
                              <span className="ml-1 text-[10px]">({(tariff as any).tariff})</span>
                            )}
                          </div>
                          <div className={`text-[11px] flex items-center gap-1 font-semibold ${isSelected ? 'text-white' : 'text-gray-900'}`}>
                            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
                            </svg>
                            {tariff.price}
                          </div>
                        </div>
                      </button>
                      
                      {/* Поле для ввода минут для поминутного тарифа с конкретным временем */}
                      {isPerMinuteFixed && isSelected && (
                        <div className="px-3 pb-3 border-t border-gray-300/30 pt-2">
                          <label className="text-[10px] font-semibold text-white/90 mb-1 block">
                            Количество минут (мин. {minPerMinuteMinutes})
                          </label>
                          <input
                            type="number"
                            min={minPerMinuteMinutes}
                            value={perMinuteFixedMinutes}
                            onChange={(e) => {
                              const value = Math.max(minPerMinuteMinutes, parseInt(e.target.value) || minPerMinuteMinutes);
                              setPerMinuteFixedMinutes(value);
                              setDurationHours(Math.floor(value / 60));
                              setDurationMinutes(value % 60);
                            }}
                            onClick={(e) => e.stopPropagation()}
                            className="w-full bg-white/10 border border-white/30 rounded-lg px-2 py-1.5 text-[12px] font-semibold text-white placeholder-white/50 focus:outline-none focus:border-white/50"
                            placeholder={`Мин. ${minPerMinuteMinutes}`}
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
              
              {/* Стрелки навигации */}
              {TARIFF_CATEGORIES[selectedCategory].tariffs.length > 3 && (
                <>
                  {canScrollLeft && (
                    <button
                      type="button"
                      onClick={() => {
                        if (tariffsScrollRef.current) {
                          tariffsScrollRef.current.scrollBy({ left: -200, behavior: 'smooth' });
                        }
                      }}
                      className="absolute left-0 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center bg-white border border-gray-200 rounded-full shadow-md hover:bg-gray-50 transition-all z-10"
                    >
                      <svg className="w-4 h-4 text-gray-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" />
                      </svg>
                    </button>
                  )}
                  {canScrollRight && (
                    <button
                      type="button"
                      onClick={() => {
                        if (tariffsScrollRef.current) {
                          tariffsScrollRef.current.scrollBy({ left: 200, behavior: 'smooth' });
                        }
                      }}
                      className="absolute right-0 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center bg-white border border-gray-200 rounded-full shadow-md hover:bg-gray-50 transition-all z-10"
                    >
                      <svg className="w-4 h-4 text-gray-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
                      </svg>
                    </button>
                  )}
                </>
              )}
            </div>
            
            {/* Выбор длительности сессии для абонементов и поминутного тарифа */}
            {selectedTariff && isSubscriptionTariff(selectedTariff) && (() => {
              const isPerMinute = isPerMinuteTariff(selectedTariff);
              const totalMinutes = subscriptionSessionHours * 60 + subscriptionSessionMinutes;
              const price = isPerMinute ? totalMinutes * 1 : null; // 1 AED за минуту для поминутного
              
              return (
                <div className="bg-blue-50 border border-blue-200 rounded-lg px-3 py-3 mt-2">
                  <p className="text-[11px] text-blue-700 font-medium mb-2">
                    <span className="font-semibold">Выберите длительность сессии:</span> {
                      isPerMinute 
                        ? `Минимальная активация ${minPerMinuteMinutes} минут`
                        : 'Сколько планируется сессия по данному абонементу?'
                    }
                  </p>
                  <div className="flex items-center gap-3 flex-wrap">
                    <div className="flex items-center gap-2 bg-white rounded-lg px-3 py-2 border border-blue-200">
                      <label className="text-[10px] font-semibold text-blue-700">Часы</label>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            if (subscriptionSessionHours > 0) {
                              setSubscriptionSessionHours(subscriptionSessionHours - 1);
                            } else if (subscriptionSessionMinutes >= minPerMinuteMinutes) {
                              // Если минуты >= минимальной активации, можно уменьшить до 0
                              setSubscriptionSessionHours(0);
                            }
                          }}
                          disabled={subscriptionSessionHours === 0 && subscriptionSessionMinutes < minPerMinuteMinutes}
                          className="w-6 h-6 flex items-center justify-center rounded bg-blue-100 hover:bg-blue-200 text-blue-700 font-bold text-xs transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          −
                        </button>
                        <input
                          type="number"
                          min="0"
                          max="23"
                          value={subscriptionSessionHours}
                          onChange={(e) => {
                            const value = Math.max(0, Math.min(23, parseInt(e.target.value) || 0));
                            setSubscriptionSessionHours(value);
                          }}
                          className="w-10 text-center text-sm font-bold text-blue-900 border-0 focus:outline-none bg-transparent"
                        />
                        <button
                          type="button"
                          onClick={() => setSubscriptionSessionHours(Math.min(23, subscriptionSessionHours + 1))}
                          className="w-6 h-6 flex items-center justify-center rounded bg-blue-100 hover:bg-blue-200 text-blue-700 font-bold text-xs transition-colors"
                        >
                          +
                        </button>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 bg-white rounded-lg px-3 py-2 border border-blue-200">
                      <label className="text-[10px] font-semibold text-blue-700">Минуты</label>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            if (subscriptionSessionMinutes > 0) {
                              const newMinutes = subscriptionSessionMinutes - 1;
                              // Проверяем минимальную активацию для поминутного тарифа
                              if (isPerMinute && newMinutes < minPerMinuteMinutes && subscriptionSessionHours === 0) {
                                return; // Не позволяем уменьшить ниже минимальной активации
                              }
                              setSubscriptionSessionMinutes(newMinutes);
                            } else if (subscriptionSessionHours > 0) {
                              setSubscriptionSessionHours(subscriptionSessionHours - 1);
                              setSubscriptionSessionMinutes(59);
                            }
                          }}
                          disabled={isPerMinute && subscriptionSessionHours === 0 && subscriptionSessionMinutes <= minPerMinuteMinutes}
                          className="w-6 h-6 flex items-center justify-center rounded bg-blue-100 hover:bg-blue-200 text-blue-700 font-bold text-xs transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          −
                        </button>
                        <input
                          type="number"
                          min={isPerMinute && subscriptionSessionHours === 0 ? minPerMinuteMinutes : 0}
                          max="59"
                          value={subscriptionSessionMinutes}
                          onChange={(e) => {
                            let value = parseInt(e.target.value) || 0;
                            // Для поминутного тарифа проверяем минимальную активацию
                            if (isPerMinute && subscriptionSessionHours === 0) {
                              value = Math.max(minPerMinuteMinutes, Math.min(59, value));
                            } else {
                              value = Math.max(0, Math.min(59, value));
                            }
                            setSubscriptionSessionMinutes(value);
                          }}
                          className="w-10 text-center text-sm font-bold text-blue-900 border-0 focus:outline-none bg-transparent"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            if (subscriptionSessionMinutes < 59) {
                              setSubscriptionSessionMinutes(subscriptionSessionMinutes + 1);
                            } else if (subscriptionSessionHours < 23) {
                              setSubscriptionSessionHours(subscriptionSessionHours + 1);
                              setSubscriptionSessionMinutes(0);
                            }
                          }}
                          className="w-6 h-6 flex items-center justify-center rounded bg-blue-100 hover:bg-blue-200 text-blue-700 font-bold text-xs transition-colors"
                        >
                          +
                        </button>
                      </div>
                    </div>
                    <div className="flex flex-col gap-1">
                      <div className="text-[10px] text-blue-600 font-medium">
                        {subscriptionSessionHours > 0 || subscriptionSessionMinutes > 0 ? (
                          <span>Сессия: {subscriptionSessionHours}ч {subscriptionSessionMinutes}м</span>
                        ) : (
                          <span className="text-blue-400">Выберите время</span>
                        )}
                      </div>
                      {isPerMinute && totalMinutes > 0 && (
                        <div className="text-[10px] text-blue-700 font-semibold">
                          Цена: {price} AED
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })()}
            
            {/* Предупреждение об ограничении тарифа следующей бронью */}
            {tariffLimitedByNextBooking && bookingMode === 'playNow' && selectedPc && (() => {
              const availableMinutes = selectedPc ? getMinutesUntilNextBooking(selectedPc) : null;
              return (
                <div className="bg-orange-50 border border-orange-200 rounded-lg px-3 py-2 mt-2">
                  <p className="text-[11px] text-orange-700 font-medium">
                    <span className="font-semibold">⚠️ Внимание:</span> Максимальная длительность тарифа ограничена временем до следующей брони на этом ПК.
                    {availableMinutes !== null && (() => {
                      const hours = Math.floor(availableMinutes / 60);
                      const minutes = availableMinutes % 60;
                      const timeStr = hours > 0 
                        ? `${hours} ч ${minutes > 0 ? minutes + ' мин' : ''}`.trim()
                        : `${minutes} мин`;
                      return ` Доступно: ${timeStr}.`;
                    })()}
                  </p>
                </div>
              );
            })()}
          </div>

        </form>
        
        {/* Wheel Picker Overlay */}
        {showWheelPicker && (
          <div className="absolute inset-x-0 bottom-0 bg-white border-t border-gray-200 shadow-2xl z-[150] animate-in slide-in-from-bottom duration-300">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
              <button 
                type="button"
                onClick={() => setShowWheelPicker(false)}
                className="text-sm font-bold text-gray-400 hover:text-gray-600"
              >
                Отмена
              </button>
              <h3 className="text-sm font-black text-gray-900">Выбрать дату и время</h3>
              <button 
                type="button"
                onClick={() => {
                  // Если время не было выбрано вручную, не закрываем календарь
                  if (isManualTime) {
                    setShowWheelPicker(false);
                  }
                }}
                className="text-sm font-bold text-slate-700 hover:text-slate-900"
              >
                Готово
              </button>
            </div>
            
            <div className="relative h-64 overflow-hidden flex items-center justify-center bg-white px-4 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
              {/* Central highlight bar */}
              <div className="absolute left-4 right-4 h-10 bg-gray-50 border-y border-gray-100 pointer-events-none z-0"></div>
              
              <div className="flex w-full h-full relative z-10">
                {/* Dates Column */}
                <div className="flex-1 h-full overflow-y-scroll snap-y snap-mandatory py-[112px] [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
                  {wheelDates.map((d, i) => (
                    <div 
                      key={d.full}
                      onClick={() => {
                        setStartDate(d.full);
                        setIsManualTime(true);
                      }}
                      className={`h-10 flex flex-col items-center justify-center snap-center cursor-pointer transition-all duration-200 ${
                        startDate === d.full ? 'text-gray-900 scale-110 font-black' : 'text-gray-300 font-medium'
                      }`}
                    >
                      <div className="text-[11px] leading-tight uppercase tracking-tight">{d.label}</div>
                      <div className="text-[10px] leading-tight opacity-60">{d.month}</div>
                    </div>
                  ))}
                </div>

                {/* Hours Column */}
                <div className="w-16 h-full overflow-y-scroll snap-y snap-mandatory py-[112px] [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
                  {wheelHours.map(h => (
                    <div 
                      key={h}
                      onClick={() => {
                        const [, m] = startTime.split(':');
                        setStartTime(`${h}:${m}`);
                        setIsManualTime(true);
                      }}
                      className={`h-10 flex items-center justify-center snap-center cursor-pointer transition-all duration-200 ${
                        startTime.split(':')[0] === h ? 'text-gray-900 scale-125 font-black text-lg' : 'text-gray-300 font-medium text-base'
                      }`}
                    >
                      {h}
                    </div>
                  ))}
                </div>

                <div className="flex items-center text-gray-200 font-black text-xl">:</div>

                {/* Minutes Column */}
                <div className="w-16 h-full overflow-y-scroll snap-y snap-mandatory py-[112px] [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
                  {wheelMinutes.map(m => (
                    <div 
                      key={m}
                      onClick={() => {
                        const [h] = startTime.split(':');
                        setStartTime(`${h}:${m}`);
                        setIsManualTime(true);
                      }}
                      className={`h-10 flex items-center justify-center snap-center cursor-pointer transition-all duration-200 ${
                        startTime.split(':')[1] === m ? 'text-gray-900 scale-125 font-black text-lg' : 'text-gray-300 font-medium text-base'
                      }`}
                    >
                      {m}
                    </div>
                  ))}
                </div>
              </div>
            </div>
            
            {/* Safe area for mobile */}
            <div className="h-6 bg-white"></div>
          </div>
        )}
        
        {/* Footer Actions - фиксированные внизу */}
        <div className="flex items-center justify-end gap-4 px-4 py-3 border-t border-gray-100 bg-gray-50 flex-shrink-0">
          <button 
            type="button"
            onClick={onClose}
            className="text-xs font-semibold text-gray-700 hover:text-gray-900 transition-colors"
          >
            Отмена
          </button>
          <button 
            type="submit"
            form="booking-form"
            className="bg-slate-700 text-white px-5 py-2 rounded-lg text-xs font-bold hover:bg-slate-800 transition-all shadow-sm active:scale-[0.98]"
          >
            {bookingMode === 'playNow' 
              ? (selectedTariff && isPurchasedTariff(selectedTariff) ? 'Начать сессию' : 'Оплатить и начать')
              : 'Забронировать'
            }
          </button>
        </div>
      </div>
      </div>
      
      {/* Модальное окно оплаты */}
      {showPaymentModal && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-[300] pointer-events-auto" onClick={() => setShowPaymentModal(false)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md mx-4 animate-in zoom-in-95 duration-200" onClick={(e) => e.stopPropagation()}>
            <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
              <h3 className="text-lg font-black text-gray-900">Оплата</h3>
              <button
                type="button"
                onClick={() => setShowPaymentModal(false)}
                className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition-colors"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            
            <div className="px-6 py-4 space-y-4">
              {/* Информация о клиенте (если зарегистрированный) */}
              {selectedClient && (
                <div className="bg-blue-50 border border-blue-200 rounded-xl p-3">
                  <div className="text-xs font-semibold text-blue-700 mb-1">Клиент</div>
                  <div className="text-sm font-bold text-blue-900">{selectedClient.name}</div>
                  <div className="text-xs text-blue-600 mt-1">{selectedClient.phone}</div>
                  <div className="flex items-center gap-4 mt-2 text-xs">
                    <div>
                      <span className="text-blue-600">Баланс: </span>
                      <span className="font-semibold text-blue-900">{selectedClient.balance} AED</span>
                    </div>
                    <div>
                      <span className="text-blue-600">Бонусы: </span>
                      <span className="font-semibold text-blue-900">{selectedClient.bonuses} AED</span>
                    </div>
                  </div>
                </div>
              )}
              
              <div className="bg-gray-50 rounded-xl p-4 border border-gray-200">
                <div className="text-sm text-gray-600 mb-1">К оплате</div>
                <div className="text-2xl font-black text-gray-900">{paymentData.total} AED</div>
              </div>
              
              <div className="space-y-3">
                {/* Баланс - только для зарегистрированных */}
                {selectedClient && (
                  <div>
                    <label className="text-xs font-semibold text-gray-700 mb-1 block">Баланс</label>
                    <input
                      type="number"
                      min="0"
                      max={selectedClient.balance || 0}
                      value={paymentData.balance}
                      onChange={(e) => {
                        const value = Math.max(0, Math.min(selectedClient.balance || 0, parseFloat(e.target.value) || 0));
                        setPaymentData(prev => ({ ...prev, balance: value }));
                      }}
                      className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-slate-500 focus:border-transparent"
                      placeholder="0"
                    />
                    <div className="text-[10px] text-gray-500 mt-1">Доступно: {selectedClient.balance} AED</div>
                  </div>
                )}
                
                {/* Бонусы - только для зарегистрированных */}
                {selectedClient && (
                  <div>
                    <label className="text-xs font-semibold text-gray-700 mb-1 block">Бонусы</label>
                    <input
                      type="number"
                      min="0"
                      max={selectedClient.bonuses || 0}
                      value={paymentData.bonus}
                      onChange={(e) => {
                        const value = Math.max(0, Math.min(selectedClient.bonuses || 0, parseFloat(e.target.value) || 0));
                        setPaymentData(prev => ({ ...prev, bonus: value }));
                      }}
                      className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-slate-500 focus:border-transparent"
                      placeholder="0"
                    />
                    <div className="text-[10px] text-gray-500 mt-1">Доступно: {selectedClient.bonuses} AED</div>
                  </div>
                )}
                
                <div>
                  <label className="text-xs font-semibold text-gray-700 mb-1 block">Наличные</label>
                  <input
                    type="number"
                    min="0"
                    value={paymentData.cash}
                    onChange={(e) => {
                      const value = Math.max(0, parseFloat(e.target.value) || 0);
                      setPaymentData(prev => ({ ...prev, cash: value }));
                    }}
                    className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-slate-500 focus:border-transparent"
                    placeholder="0"
                  />
                </div>
                
                <div>
                  <label className="text-xs font-semibold text-gray-700 mb-1 block">Карта</label>
                  <input
                    type="number"
                    min="0"
                    value={paymentData.card}
                    onChange={(e) => {
                      const value = Math.max(0, parseFloat(e.target.value) || 0);
                      setPaymentData(prev => ({ ...prev, card: value }));
                    }}
                    className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-slate-500 focus:border-transparent"
                    placeholder="0"
                  />
                </div>
              </div>
              
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-amber-700">Осталось оплатить</span>
                  <span className="text-lg font-black text-amber-900">
                    {Math.max(0, paymentData.total - (
                      (selectedClient ? paymentData.balance : 0) + 
                      paymentData.cash + 
                      paymentData.card + 
                      (selectedClient ? paymentData.bonus : 0)
                    ))} AED
                  </span>
                </div>
              </div>
            </div>
            
            <div className="px-6 py-4 border-t border-gray-200 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowPaymentModal(false)}
                className="px-4 py-2 text-sm font-semibold text-gray-700 hover:text-gray-900 transition-colors"
              >
                Отмена
              </button>
              <button
                type="button"
                onClick={handlePaymentConfirm}
                disabled={(() => {
                  const totalPaid = (selectedClient ? paymentData.balance : 0) + 
                                   paymentData.cash + 
                                   paymentData.card + 
                                   (selectedClient ? paymentData.bonus : 0);
                  return totalPaid < paymentData.total;
                })()}
                className="px-5 py-2 bg-slate-700 text-white rounded-lg text-sm font-bold hover:bg-slate-800 transition-all shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Оплатить и начать сессию
              </button>
            </div>
          </div>
        </div>
      )}
      
    </>
  );
};

export default BookingModal;
