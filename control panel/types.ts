
export type ZoneType = 'Normal' | 'VIP' | 'Bootcamp';

export interface RenewalSegment {
  startTime: string; // HH:mm
  endTime: string;
  packageName: string;
  addedAt?: string; // Время добавления продления
}

export interface Booking {
  id: string;
  pcId: string;
  customerName: string;
  customerPhone?: string;
  packageName?: string;
  startTime: string; // HH:mm - фиксированное время начала
  endTime?: string; // HH:mm - фиксированное время окончания (только для обычных тарифов)
  date?: string; // YYYY-MM-DD - фактическая дата начала бронирования
  color: string;
  type: 'Session' | 'Service';
  remainingTime?: string;
  isRenewal?: boolean; // Deprecated, используйте renewals
  renewals?: RenewalSegment[]; // Массив продлений (не создают новые карточки)
  transferFromPcId?: string; // ID ПК, с которого была пересадка
  transferToPcId?: string; // ID ПК, на который была пересадка (для старой брони)
  isCompleted?: boolean; // Завершена ли сессия
  isTransferred?: boolean; // Отмечена ли бронь как пересаженная
  isPaid?: boolean; // Оплачена ли бронь
  actualEndTime?: string; // Фактическое время окончания (если завершена раньше)
  minSessionMinutes?: number; // Минимальная длительность сессии (по умолчанию 15 минут)
  activatedBy?: 'mobile' | 'admin'; // Способ активации: через мобилку или админом
  paymentMethod?: string; // Способ оплаты (наличные, карта, онлайн и т.д.) - для обратной совместимости
  paymentAmount?: number; // Сумма оплаты - для обратной совместимости
  payments?: {
    balance?: number; // Баланс
    bonus?: number; // Бонус
    card?: number; // Картой
    cash?: number; // Наличкой
    online?: number; // Онлайн
    promo?: number; // Промокод
  }; // Детализированная информация об оплате
  activatedAt?: string; // Время активации сессии (HH:mm или ISO string)
  isPerMinute?: boolean; // Поминутный тариф
  startSession?: boolean; // Флаг немедленного запуска сессии
  isJustCreated?: boolean; // Флаг, что сессия только что создана
}

export interface PC {
  id: string;
  name: string;
  zone: ZoneType;
  isLocked: boolean;
  isProtected: boolean;
  isOccupied: boolean;
  isDeviceHold?: boolean; // Холд устройства - недоступен для внешних источников бронирования, но доступен для админа
}

export type PcModeType = 'maintenance' | 'reserve';

export interface PcModePeriod {
  id: string;
  pcId: string;
  type: PcModeType; // 'maintenance' - Обслуживание, 'reserve' - Резерв
  from: string; // ISO date string (YYYY-MM-DDTHH:mm:ss)
  to: string; // ISO date string (YYYY-MM-DDTHH:mm:ss)
  createdAt?: string; // ISO date string
  autoRestoreProtection?: boolean; // Автоматически включить защиту при завершении (для обслуживания, созданного при отключении защиты)
}

export interface AppState {
  pcs: PC[];
  bookings: Booking[];
  selectedDate: string;
  pcModePeriods?: PcModePeriod[];
}
