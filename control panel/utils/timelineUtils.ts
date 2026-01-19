import { PC, Booking, PcModePeriod, RenewalSegment } from '../types';

export const getDurationMinutes = (start: string, end: string): number => {
  if (!start || !end) return 0;
  const [sh, sm] = start.split(':').map(Number);
  const [eh, em] = end.split(':').map(Number);
  if (sh === undefined || sm === undefined || eh === undefined || em === undefined) return 0;
  
  let totalMinutes = (eh * 60 + em) - (sh * 60 + sm);
  if (totalMinutes < 0) totalMinutes += 24 * 60;
  return totalMinutes;
};

export const getTotalDurationMinutes = (booking: Booking): number => {
  if (!booking.startTime) return 0;
  
  let endTime = booking.endTime || '';
  if (booking.renewals && booking.renewals.length > 0) {
    const lastRenewal = booking.renewals[booking.renewals.length - 1];
    endTime = lastRenewal.endTime || booking.endTime || '';
  }
  
  if (!endTime) return 0;
  return getDurationMinutes(booking.startTime, endTime);
};

export const getBookingStatus = (booking: Booking, currentTime: Date, horizonMinutes: number = 720): 'completed' | 'current' | 'future' => {
  if (!booking || !booking.startTime) return 'completed';
  if (booking.isCompleted && !booking.isTransferred) return 'completed';
  if (booking.isTransferred) return 'completed';
  
  // КРИТИЧНО: Если сессия принудительно запущена (startSession === true), она ВСЕГДА считается текущей
  if (booking.startSession === true) {
    return 'current';
  }

  // Получаем текущую дату в формате YYYY-MM-DD
  const now = new Date(currentTime);
  const nowDateStr = `${now.getFullYear()}-${(now.getMonth() + 1).toString().padStart(2, '0')}-${now.getDate().toString().padStart(2, '0')}`;
  
  const [sh, sm] = booking.startTime.split(':').map(Number);
  if (sh === undefined || sm === undefined) return 'completed';

  // Определяем дату начала сессии
  let bookingDateStr: string;
  if (booking.date) {
    bookingDateStr = booking.date; // Уже в формате YYYY-MM-DD
  } else {
    // Если дата не указана, используем текущую дату
    bookingDateStr = nowDateStr;
  }

  // Создаем полную дату и время начала сессии
  const [year, month, day] = bookingDateStr.split('-').map(Number);
  const startDateTime = new Date(year, month - 1, day, sh, sm, 0, 0);
  
  // Создаем полную дату и время окончания сессии
  let endDateTime: Date | null = null;
  if (booking.endTime && booking.endTime !== 'бессрочное') {
    const [eh, em] = booking.endTime.split(':').map(Number);
    endDateTime = new Date(year, month - 1, day, eh, em, 0, 0);
    // Если время окончания меньше времени начала, значит перешли через полночь
    if (endDateTime.getTime() <= startDateTime.getTime()) {
      endDateTime.setDate(endDateTime.getDate() + 1);
    }
  }

  // Сравниваем даты (без времени)
  const bookingDateOnly = bookingDateStr;
  const nowDateOnly = nowDateStr;
  
  // Если дата бронирования в будущем
  if (bookingDateOnly > nowDateOnly) {
    return 'future';
  }
  
  // Если дата бронирования в прошлом
  if (bookingDateOnly < nowDateOnly) {
    // Проверяем, не переходит ли сессия через полночь на сегодня
    if (endDateTime && endDateTime.getTime() > currentTime.getTime()) {
      // Сессия началась вчера, но еще не закончилась
      return 'current';
    }
    return 'completed';
  }

  // Дата бронирования = текущая дата (сегодня)
  // Проверяем время
  const nowTime = currentTime.getTime();
  const startTime = startDateTime.getTime();
  
  if (endDateTime) {
    const endTime = endDateTime.getTime();
    
    // Сессия активна, если текущее время между началом и концом
    if (nowTime >= startTime && nowTime < endTime) {
      return 'current';
    }
    
    // Сессия еще не началась
    if (nowTime < startTime) {
      return 'future';
    }
    
    // Сессия уже закончилась
    return 'completed';
  }
  
  // Если нет времени окончания, проверяем только время начала
  if (nowTime >= startTime) {
    return 'current';
  }
  
  return 'future';
};

export const getProtectedUntil = (booking: Booking, currentTime: Date, horizonMinutes: number, bookings: Booking[] = []): Date => {
  if (!booking || !booking.startTime) {
    return new Date(currentTime.getTime() + 3600000);
  }
  
  const totalDuration = getTotalDurationMinutes(booking);
  const isLongSession = totalDuration > horizonMinutes;
  
  const [sh, sm] = booking.startTime.split(':').map(Number);
  const startDate = new Date(currentTime);
  startDate.setHours(sh, sm, 0, 0);
  if (startDate.getTime() > currentTime.getTime() + 12 * 60 * 60 * 1000) {
    startDate.setDate(startDate.getDate() - 1);
  }

  if (!isLongSession) {
    if (!booking.endTime) return new Date(startDate.getTime() + 3600000);
    const [eh, em] = booking.endTime.split(':').map(Number);
    const endDate = new Date(currentTime);
    endDate.setHours(eh, em, 0, 0);
    if (endDate.getTime() <= startDate.getTime()) {
      endDate.setDate(endDate.getDate() + 1);
    }
    return endDate;
  }
  
  if (currentTime.getTime() < startDate.getTime()) {
    if (!booking.endTime) return new Date(startDate.getTime() + 3600000);
    const [eh, em] = booking.endTime.split(':').map(Number);
    const endDate = new Date(currentTime);
    endDate.setHours(eh, em, 0, 0);
    if (endDate.getTime() <= startDate.getTime()) {
      endDate.setDate(endDate.getDate() + 1);
    }
    return endDate;
  }
  
  const protectedUntilBase = new Date(currentTime.getTime() + horizonMinutes * 60 * 1000);
  
  const pcBookings = bookings.filter(b => {
    if (b.pcId !== booking.pcId || b.id === booking.id || b.isTransferred || b.isCompleted) {
      return false;
    }
    const [bh, bm] = b.startTime.split(':').map(Number);
    const bStartDate = new Date(currentTime);
    bStartDate.setHours(bh, bm, 0, 0);
    if (bStartDate.getTime() < currentTime.getTime()) {
      bStartDate.setDate(bStartDate.getDate() + 1);
    }
    return bStartDate.getTime() > currentTime.getTime();
  });
  
  const nextBooking = pcBookings
    .map(b => {
      const [h, m] = b.startTime.split(':').map(Number);
      const bStart = new Date(currentTime);
      bStart.setHours(h, m, 0, 0);
      if (bStart.getTime() < currentTime.getTime()) {
        bStart.setDate(bStart.getDate() + 1);
      }
      return { booking: b, startDate: bStart };
    })
    .filter(item => item.startDate.getTime() > currentTime.getTime())
    .sort((a, b) => a.startDate.getTime() - b.startDate.getTime())[0];
  
  let protectedUntil = protectedUntilBase;
  if (nextBooking && nextBooking.startDate.getTime() < protectedUntil.getTime()) {
    protectedUntil = nextBooking.startDate;
  }
  
  if (protectedUntil.getTime() <= currentTime.getTime()) {
    protectedUntil = new Date(currentTime.getTime() + 3600000);
  }
  
  return protectedUntil;
};

export const getTimePosition = (timeStr: string, baseDate: Date, currentTime: Date, booking?: Booking, dateOverride?: Date): number => {
  if (!timeStr) return 0;
  const [h, m] = timeStr.split(':').map(Number);
  if (h === undefined || m === undefined) return 0;
  
  let targetDate: Date;
  
  if (dateOverride) {
    // Если явно указана дата, используем её
    targetDate = new Date(dateOverride);
    targetDate.setHours(h, m, 0, 0);
  } else if (booking?.date) {
    // ВАЖНО: Если у бронирования есть date, используем её напрямую
    const [year, month, day] = booking.date.split('-').map(Number);
    targetDate = new Date(year, month - 1, day, h, m, 0, 0);
  } else if (booking?.startSession === true) {
    // КРИТИЧНО: Для сессий с startSession=true используем текущую дату и время
    // Это гарантирует, что сессия будет отображаться на правильной позиции
    const now = new Date(currentTime);
    const [year, month, day] = [now.getFullYear(), now.getMonth() + 1, now.getDate()];
    targetDate = new Date(year, month - 1, day, h, m, 0, 0);
  } else {
    // Если date нет, определяем дату на основе текущего времени
    targetDate = new Date(currentTime);
    targetDate.setHours(h, m, 0, 0);
    
    // Если время в прошлом более чем на 12 часов, значит это следующий день
    if (targetDate.getTime() < currentTime.getTime() - 12 * 60 * 60 * 1000) {
      targetDate.setDate(targetDate.getDate() + 1);
    } else if (targetDate.getTime() > currentTime.getTime() + 12 * 60 * 60 * 1000) {
      // Если время в будущем более чем на 12 часов, значит это вчера
      targetDate.setDate(targetDate.getDate() - 1);
    }
  }
  
  const diffMs = targetDate.getTime() - baseDate.getTime();
  const diffHours = diffMs / (1000 * 60 * 60);
  const position = diffHours * 120;
  
  // ВАЖНО: Для сессий с startSession=true, если позиция отрицательная (в прошлом относительно baseDate),
  // но сессия активна сейчас, возвращаем позицию текущего времени
  if (booking?.startSession === true && position < 0) {
    const nowPos = (currentTime.getTime() - baseDate.getTime()) / (1000 * 60 * 60) * 120;
    return Math.max(nowPos - 60, 0); // Немного левее текущего времени
  }
  
  return position;
};

export type SegmentType = 'base' | 'extension' | 'played' | 'hold' | 'transfer';

export interface CardSegment {
  type: SegmentType;
  startTime: string;
  endTime: string;
  left: number;
  width: number;
  packageName?: string;
  transferPcId?: string;
  isTransferStart?: boolean;
}

export const getCardSegments = (
  booking: Booking, 
  currentTime: Date, 
  baseDate: Date, 
  horizonMinutes: number,
  bookings: Booking[] = []
): { segments: CardSegment[], cardStart: number, cardWidth: number } => {
  if (!booking || !booking.startTime) {
    return { segments: [], cardStart: 0, cardWidth: 0 };
  }

  // КРИТИЧНО: Для сессий с startSession=true гарантируем, что используется текущая дата
  let effectiveDate = booking.date;
  if (booking.startSession === true && !effectiveDate) {
    // Если дата не указана, но сессия активна, используем текущую дату
    const now = new Date(currentTime);
    effectiveDate = `${now.getFullYear()}-${(now.getMonth() + 1).toString().padStart(2, '0')}-${now.getDate().toString().padStart(2, '0')}`;
  }

  const segments: CardSegment[] = [];
  
  // Создаем временный объект бронирования с правильной датой для getTimePosition
  const bookingForPosition = effectiveDate ? { ...booking, date: effectiveDate } : booking;
  const cardStart = getTimePosition(booking.startTime, baseDate, currentTime, bookingForPosition);
  
  // Base and renewals
  let currentStart = booking.startTime;
  let baseEndTime = booking.endTime || '';
  if (booking.renewals && booking.renewals.length > 0) {
    baseEndTime = booking.renewals[0].startTime;
  }
  
  // ВАЖНО: Для сессий с startSession=true, если endTime не указан, используем минимальную ширину
  if (!baseEndTime && booking.startSession === true) {
    // Для активных сессий без endTime используем текущее время + 1 час как минимальную длину
    const [sh, sm] = booking.startTime.split(':').map(Number);
    const endHours = (sh + 1) % 24;
    baseEndTime = `${endHours.toString().padStart(2, '0')}:${sm.toString().padStart(2, '0')}`;
  }
  
  if (baseEndTime) {
    const baseWidth = getDurationMinutes(currentStart, baseEndTime) * 2;
    if (baseWidth > 0) {
      segments.push({ type: 'base', startTime: currentStart, endTime: baseEndTime, left: 0, width: baseWidth, packageName: booking.packageName });
    }
  }
  
  if (booking.renewals) {
    booking.renewals.forEach((renewal, idx) => {
      const rEnd = booking.renewals![idx + 1]?.startTime || booking.endTime || '';
      if (rEnd) {
        const rWidth = getDurationMinutes(renewal.startTime, rEnd) * 2;
        if (rWidth > 0) {
          const rLeft = getTimePosition(renewal.startTime, baseDate, currentTime, bookingForPosition) - cardStart;
          segments.push({ type: 'extension', startTime: renewal.startTime, endTime: rEnd, left: rLeft, width: rWidth, packageName: renewal.packageName });
        }
      }
    });
  }
  
  let cardWidth = 0;
  if (segments.length > 0) {
    cardWidth = Math.max(...segments.map(s => s.left + s.width));
  } else if (booking.endTime) {
    cardWidth = getDurationMinutes(booking.startTime, booking.endTime) * 2;
  } else if (booking.startSession === true) {
    // Для активных сессий без endTime используем минимальную ширину
    cardWidth = 120; // 1 час = 120 пикселей
  }
  
  // ВАЖНО: Гарантируем минимальную ширину для видимости
  const finalWidth = Math.max(cardWidth, 60);
  
  return { segments, cardStart, cardWidth: finalWidth };
};

export const checkTimeOverlap = (
  newBooking: { startTime: string; endTime?: string; pcId: string; date: string },
  bookings: Booking[],
  currentTime: Date,
  horizonMinutes: number
): string | null => {
  try {
    const [newYear, newMonth, newDay] = newBooking.date.split('-').map(Number);
    const [newSh, newSm] = newBooking.startTime.split(':').map(Number);
    const newStartDate = new Date(newYear, newMonth - 1, newDay, newSh, newSm, 0);
    
    if (isNaN(newStartDate.getTime())) {
      console.error('Invalid newStartDate in checkTimeOverlap', newBooking);
      return null;
    }

    let newEndDate: Date;
    if (newBooking.endTime) {
      const [newEh, newEm] = newBooking.endTime.split(':').map(Number);
      newEndDate = new Date(newYear, newMonth - 1, newDay, newEh, newEm, 0);
      if (newEndDate <= newStartDate) {
        newEndDate.setDate(newEndDate.getDate() + 1);
      }
    } else {
      newEndDate = new Date(newStartDate.getTime() + 24 * 60 * 60 * 1000);
    }

    for (const b of bookings) {
      if (b.pcId !== newBooking.pcId || b.isCompleted || b.isTransferred) continue;
      
      const bDate = b.date || newBooking.date;
      const [bYear, bMonth, bDay] = bDate.split('-').map(Number);
      const [bSh, bSm] = b.startTime.split(':').map(Number);
      const bStartDate = new Date(bYear, bMonth - 1, bDay, bSh, bSm, 0);
      
      if (isNaN(bStartDate.getTime())) continue;

      let bEndDate: Date;
      if (b.endTime) {
        const [bEh, bEm] = b.endTime.split(':').map(Number);
        bEndDate = new Date(bYear, bMonth - 1, bDay, bEh, bEm, 0);
        if (bEndDate <= bStartDate) {
          bEndDate.setDate(bEndDate.getDate() + 1);
        }
      } else {
        bEndDate = getProtectedUntil(b, currentTime, horizonMinutes, bookings);
      }

      if (newStartDate < bEndDate && newEndDate > bStartDate) {
        return `Пересекается с бронированием: ${b.customerName} (${b.startTime} - ${b.endTime || '...'})`;
      }
    }
  } catch (err) {
    console.error('Error in checkTimeOverlap:', err);
  }
  
  return null;
};

export const getSecondsUntilNextBooking = (pcId: string, bookings: Booking[], currentTime: Date, horizonMinutes: number = 720): number | null => {
  const pcBookings = bookings.filter(b => {
    if (b.pcId !== pcId) return false;
    if (b.isCompleted && !b.isTransferred) return false;
    if (b.isTransferred) return false;
    
    // Проверяем статус сессии - показываем только будущие
    const status = getBookingStatus(b, currentTime, horizonMinutes);
    return status === 'future';
  });
  
  const nextBooking = pcBookings
    .map(b => {
      const [h, m] = b.startTime.split(':').map(Number);
      const bStart = new Date(currentTime);
      bStart.setHours(h, m, 0, 0);
      if (bStart.getTime() < currentTime.getTime()) {
        bStart.setDate(bStart.getDate() + 1);
      }
      return { booking: b, startDate: bStart };
    })
    .filter(item => item.startDate.getTime() > currentTime.getTime())
    .sort((a, b) => a.startDate.getTime() - b.startDate.getTime())[0];

  if (!nextBooking) return null;
  return Math.floor((nextBooking.startDate.getTime() - currentTime.getTime()) / 1000);
};

export const getSecondsUntilNextPcModePeriod = (pcId: string, pcModePeriods: PcModePeriod[], currentTime: Date): number | null => {
  const periods = pcModePeriods.filter(p => p.pcId === pcId);
  const nextPeriod = periods
    .map(p => ({ period: p, startDate: new Date(p.from) }))
    .filter(item => item.startDate.getTime() > currentTime.getTime())
    .sort((a, b) => a.startDate.getTime() - b.startDate.getTime())[0];

  if (!nextPeriod) return null;
  return Math.floor((nextPeriod.startDate.getTime() - currentTime.getTime()) / 1000);
};


export const isSlotAvailable = (
  pcId: string, 
  startTs: number, 
  endTs: number, 
  pcs: PC[], 
  pcModePeriods: PcModePeriod[], 
  bookings: Booking[], 
  currentTime: Date, 
  horizonMinutes: number,
  protectionDisableMaintenanceMinutes: number
): boolean => {
  const pc = pcs.find(p => p.id === pcId);
  if (!pc) return false;

  const nowTime = currentTime.getTime();
  
  // Проверяем периоды обслуживания с удержанием
  const intersectsMaintenance = pcModePeriods.filter(p => p.pcId === pcId).some(period => {
    if (period.type !== 'maintenance') return false;
    const periodFrom = new Date(period.from);
    const periodTo = new Date(period.to);
    
    const intersectsPeriod = startTs < periodTo.getTime() && endTs > periodFrom.getTime();
    if (intersectsPeriod) return true;
    
    const isPeriodActive = nowTime >= periodFrom.getTime() && nowTime < periodTo.getTime();
    if (isPeriodActive) {
      const retentionEnd = nowTime + protectionDisableMaintenanceMinutes * 60 * 1000;
      const intersectsRetention = startTs < retentionEnd && endTs > nowTime;
      if (intersectsRetention) return true;
    }
    return false;
  });
  
  if (intersectsMaintenance) return false;

  const pcBookings = bookings.filter(b => b.pcId === pcId);
  return !pcBookings.some(b => {
    const status = getBookingStatus(b, currentTime, horizonMinutes);
    if (status === 'completed') return false;

    const totalDuration = getTotalDurationMinutes(b);
    const isLongSession = totalDuration > horizonMinutes;

    if (isLongSession && status === 'current') {
      const protectedUntil = getProtectedUntil(b, currentTime, horizonMinutes, bookings);
      const protectedUntilTime = protectedUntil.getTime();
      return startTs < protectedUntilTime && endTs > nowTime;
    }

    const [sh, sm] = b.startTime.split(':').map(Number);
    const bStart = new Date(currentTime);
    bStart.setHours(sh, sm, 0, 0);
    if (bStart.getTime() < nowTime - 12 * 60 * 60 * 1000) {
      bStart.setDate(bStart.getDate() + 1);
    }
    const bStartTime = bStart.getTime();

    let endTimeStr = b.endTime || '';
    if (b.actualEndTime) {
      endTimeStr = b.actualEndTime;
    } else if (isLongSession && status === 'future') {
      const protectedUntil = getProtectedUntil(b, currentTime, horizonMinutes, bookings);
      endTimeStr = `${protectedUntil.getHours().toString().padStart(2, '0')}:${protectedUntil.getMinutes().toString().padStart(2, '0')}`;
    }

    if (!endTimeStr) return false;
    const [eh, em] = endTimeStr.split(':').map(Number);
    let bEnd = new Date(currentTime);
    bEnd.setHours(eh, em, 0, 0);
    if (bEnd.getTime() <= bStartTime) {
      bEnd.setDate(bEnd.getDate() + 1);
    }
    const bEndTime = bEnd.getTime();
    const bEndWithBuffer = bEndTime + (10 * 60 * 1000); // 10 min buffer
    return startTs < bEndWithBuffer && endTs > bStartTime;
  });
};

export const getPcStatusForFilter = (
  pc: PC, 
  pcNumber: number,
  isOccupied: boolean, 
  activeMode: PcModePeriod | null, 
  isRebooting: boolean, 
  isOnline: boolean,
  hasFreeStatusOn: boolean = false
): string => {
  if (isRebooting) return 'Отключен'; // Перезагрузка больше не используется как отдельный статус
  if (!isOnline) return 'Отключен';
  if (activeMode) {
    return activeMode.type === 'maintenance' ? 'Обслуживание' : 'Резерв';
  }
  if (isOccupied) return 'Занят';
  if (hasFreeStatusOn) return 'Свободен на';
  return 'Свободен';
};

export const getDeviceUnavailabilityReason = (
  pcId: string, 
  pcs: PC[], 
  isOnline: boolean, 
  isRebooting: boolean, 
  activeBooking: Booking | null, 
  activeMode: PcModePeriod | null
): string | null => {
  const pc = pcs.find(p => p.id === pcId);
  if (!pc) return null;
  
  if (isRebooting) return "Устройство перезагружается";
  if (!isOnline) return "Устройство отключено";
  if (activeBooking) return "Устройство занято сессией";
  if (activeMode) return activeMode.type === 'maintenance' ? "Устройство на обслуживании" : "Устройство в резерве";
  
  return null;
};

export const getPositionForBooking = (
  booking: Booking, 
  horizonMinutes: number, 
  currentTime: Date, 
  bookings: Booking[] = []
) => {
  const [h, m] = booking.startTime.split(':').map(Number);
  const startPos = ((24 + h) * 120) + (m * 2);
  
  const endTime = booking.endTime;
  if (!endTime) return { left: `${startPos}px`, width: '0px' };

  const [eh, em] = endTime.split(':').map(Number);
  let dur = (eh * 60 + em) - (h * 60 + m);
  if (dur <= 0) dur += 1440; 
  return { left: `${startPos}px`, width: `${dur * 2}px` };
};
