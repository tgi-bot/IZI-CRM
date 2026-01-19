import React from 'react';
import { PC, Booking } from '../types';

interface BookingTooltipProps {
  hoveredBooking: { booking: Booking; pc: PC; x: number; y: number };
  pcs: PC[];
}

const BookingTooltip: React.FC<BookingTooltipProps> = ({ hoveredBooking, pcs }) => {
  // Вычисляем позицию tooltip с учетом границ экрана
  const tooltipWidth = 330; // Примерная ширина tooltip
  const tooltipHeight = 400; // Примерная высота tooltip
  const offset = 15; // Отступ от курсора
  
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
  
  // Вычисляем позицию tooltip
  let left = hoveredBooking.x;
  let top = hoveredBooking.y - offset;
  let transform = 'translate(-50%, -100%)';
  
  if (left + tooltipWidth / 2 > window.innerWidth) {
    left = window.innerWidth - tooltipWidth / 2 - 10;
  }
  if (left - tooltipWidth / 2 < 0) {
    left = tooltipWidth / 2 + 10;
  }
  if (top - tooltipHeight < 0) {
    top = hoveredBooking.y + offset;
    transform = 'translate(-50%, 0)';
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
      <div className="mb-3 pb-3 border-b border-gray-200">
        <div className="font-bold text-gray-900 text-base">{hoveredBooking.booking.customerName || 'Гость'}</div>
        <div className="text-sm text-gray-500">{hoveredBooking.booking.customerPhone || 'Не указан'}</div>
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
            
            if (isLive) return <><div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div><span className="text-xs font-bold text-green-600">Активная</span></>;
            if (isFuture) return <><div className="w-2 h-2 bg-amber-500 rounded-full"></div><span className="text-xs font-bold text-amber-600">Запланирована</span></>;
            if (isCompleted) return <><div className="w-2 h-2 bg-gray-500 rounded-full"></div><span className="text-xs font-bold text-gray-600">Завершена</span></>;
            return null;
          })()}
        </div>
      </div>
      <div className="space-y-1">
        <div className="flex items-center gap-2 mb-3">
          <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span className="text-xs text-gray-400 uppercase tracking-wider font-semibold">ИСТОРИЯ СЕССИИ</span>
        </div>
        <div className="relative pl-6">
          <div className="absolute left-2 top-0 bottom-0 w-0.5 bg-gray-300"></div>
          {historyItems.map((item, idx) => (
            <div key={idx} className="relative mb-4 last:mb-0">
              <div className="absolute -left-[21px] top-1.5 w-3 h-3 rounded-full bg-white border-2 border-gray-400 z-10"></div>
              <div className="flex items-start justify-between">
                <div>
                  <div className="text-xs font-bold text-gray-800 leading-none mb-1">{item.title}</div>
                  <div className="text-[10px] text-gray-500 font-medium uppercase tracking-tighter">{item.details}</div>
                  {item.isTransfer && (
                    <div className="mt-1.5 flex items-center gap-1.5">
                      <div className="px-1.5 py-0.5 bg-gray-100 rounded text-[9px] font-bold text-gray-600">{item.transferFrom}</div>
                      <svg className="w-2.5 h-2.5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M13 7l5 5-5 5M6 7l5 5-5 5"/></svg>
                      <div className="px-1.5 py-0.5 bg-blue-50 rounded text-[9px] font-bold text-blue-600">{item.transferTo}</div>
                    </div>
                  )}
                </div>
                <div className="text-[11px] font-black text-gray-400 tabular-nums">{item.time}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default BookingTooltip;

