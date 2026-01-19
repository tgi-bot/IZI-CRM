import React, { useState } from 'react';
import { Booking, PC } from '../types';
import { getBookingStatus } from '../utils/timelineUtils';
import { formatTimerFull } from '../utils/formatters';

interface SessionSidebarProps {
  viewingBooking: { booking: Booking; pc: PC } | null;
  currentTime: Date;
  horizonMinutes: number;
  onClose: () => void;
  isJustCreated?: boolean; // Флаг, что сессия только что создана
  pcs?: PC[]; // Список всех ПК для пересадки
  onTransferBooking?: (bookingId: string, newPcId: string) => void;
  onExtendSession?: (bookingId: string, tariffName: string, paymentData: {
    amount: number;
    source: 'cash' | 'card';
  }) => void;
  onCompleteSession?: (bookingId: string) => void;
  onRemoveBooking?: (bookingId: string, refund?: boolean, notify?: boolean) => void;
  onPayBooking?: (bookingId: string, paymentData: {
    amount: number;
    source: 'cash' | 'card';
  }) => void;
  onEditBooking?: (booking: Booking) => void; // Функция для открытия модального окна редактирования
}

const SessionSidebar: React.FC<SessionSidebarProps> = ({
  viewingBooking,
  currentTime,
  horizonMinutes,
  onClose,
  isJustCreated = false,
  pcs = [],
  onTransferBooking,
  onExtendSession,
  onCompleteSession,
  onRemoveBooking,
  onPayBooking,
  onEditBooking
}) => {
  const [showTransferModal, setShowTransferModal] = useState(false);
  const [showExtendModal, setShowExtendModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [selectedPcForTransfer, setSelectedPcForTransfer] = useState<string>('');
  const [selectedTariffForExtend, setSelectedTariffForExtend] = useState<string>('');
  const [extendPaymentCash, setExtendPaymentCash] = useState<number>(0);
  const [extendPaymentCard, setExtendPaymentCard] = useState<number>(0);
  const [paymentCash, setPaymentCash] = useState<number>(0);
  const [paymentCard, setPaymentCard] = useState<number>(0);

  if (!viewingBooking) return null;

  const { booking, pc } = viewingBooking;
  const status = getBookingStatus(booking, currentTime, horizonMinutes);
  const isCompleted = booking.isCompleted || status === 'completed';
  const isFuture = status === 'future' && !isCompleted;
  const isCurrent = status === 'current';
  
  // Доступные ПК для пересадки (исключаем текущий ПК и занятые)
  const availablePcs = pcs.filter(p => p.id !== pc.id && !p.isOccupied && !p.isLocked);
  
  // Вычисляем длительность
  const getDuration = () => {
    if (booking.startTime && booking.endTime) {
      const [sh, sm] = booking.startTime.split(':').map(Number);
      const [eh, em] = booking.endTime.split(':').map(Number);
      const start = new Date(currentTime);
      start.setHours(sh, sm, 0, 0);
      const end = new Date(currentTime);
      end.setHours(eh, em, 0, 0);
      if (end.getTime() <= start.getTime()) end.setDate(end.getDate() + 1);
      const diffMs = end.getTime() - start.getTime();
      const hours = Math.floor(diffMs / (1000 * 60 * 60));
      const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
      return `${hours}ч ${minutes}м`;
    }
    return '-';
  };

  return (
    <div className="fixed inset-0 z-[100] pointer-events-none">
      <div 
        className="fixed right-0 top-0 bottom-0 w-[500px] bg-white shadow-2xl border-l border-gray-200 flex flex-col pointer-events-auto"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between flex-shrink-0">
          <div>
            <h2 className="text-lg font-black text-gray-900">Информация о сессии</h2>
            {isJustCreated && (
              <div className="mt-1 flex items-center gap-1.5 px-2 py-0.5 bg-green-50 rounded-full border border-green-100">
                <div className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse"></div>
                <span className="text-[10px] font-black text-green-700 uppercase tracking-wider">Сессия успешно активирована</span>
              </div>
            )}
            {booking.startSession && !isJustCreated && (
              <div className="mt-1 flex items-center gap-1.5 px-2 py-0.5 bg-blue-50 rounded-full border border-blue-100">
                <div className="w-1.5 h-1.5 bg-blue-500 rounded-full"></div>
                <span className="text-[10px] font-black text-blue-700 uppercase tracking-wider">Сессия активна</span>
              </div>
            )}
            {status === 'future' && (
              <div className="mt-1 flex items-center gap-1.5 px-2 py-0.5 bg-amber-50 rounded-full border border-amber-100">
                <div className="w-1.5 h-1.5 bg-amber-500 rounded-full"></div>
                <span className="text-[10px] font-black text-amber-700 uppercase tracking-wider">Сессия забронирована</span>
              </div>
            )}
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          <div className="space-y-4">
            {/* Статус */}
            <div className="bg-gray-50 rounded-xl p-4 border border-gray-200">
              <div className="text-xs font-semibold text-gray-500 mb-2">Статус</div>
              <div className={`inline-flex items-center px-3 py-1.5 rounded-lg text-sm font-bold ${
                isCompleted 
                  ? 'bg-slate-100 text-slate-700' 
                  : isCurrent 
                  ? 'bg-green-100 text-green-700' 
                  : 'bg-blue-100 text-blue-700'
              }`}>
                {isCompleted ? 'Завершена' : isCurrent ? 'Текущая' : 'Запланирована'}
              </div>
            </div>
            
            {/* ПК */}
            <div className="bg-gray-50 rounded-xl p-4 border border-gray-200">
              <div className="text-xs font-semibold text-gray-500 mb-2">Устройство</div>
              <div className="text-base font-bold text-gray-900">{pc.name}</div>
              <div className="text-xs text-gray-600 mt-1">{pc.zone}</div>
            </div>
            
            {/* Клиент */}
            <div className="bg-gray-50 rounded-xl p-4 border border-gray-200">
              <div className="text-xs font-semibold text-gray-500 mb-2">Клиент</div>
              <div className="text-base font-bold text-gray-900">{booking.customerName || 'Неизвестный гость'}</div>
              {booking.customerPhone && (
                <div className="text-sm text-gray-600 mt-1">{booking.customerPhone}</div>
              )}
            </div>
            
            {/* Тариф */}
            <div className="bg-gray-50 rounded-xl p-4 border border-gray-200">
              <div className="text-xs font-semibold text-gray-500 mb-2">Тариф</div>
              <div className="text-base font-bold text-gray-900">{booking.packageName || '-'}</div>
            </div>
            
            {/* Время */}
            <div className="bg-gray-50 rounded-xl p-4 border border-gray-200">
              <div className="text-xs font-semibold text-gray-500 mb-2">Время</div>
              <div className="text-sm text-gray-900">
                <div>Начало: <span className="font-bold">{booking.startTime || '-'}</span></div>
                {booking.endTime && (
                  <div className="mt-1">Окончание: <span className="font-bold">{booking.endTime}</span></div>
                )}
                {booking.date && (
                  <div className="mt-1 text-xs text-gray-600">Дата: {booking.date}</div>
                )}
              </div>
            </div>
            
            {/* Длительность */}
            <div className="bg-gray-50 rounded-xl p-4 border border-gray-200">
              <div className="text-xs font-semibold text-gray-500 mb-2">Длительность</div>
              <div className="text-base font-bold text-gray-900">{getDuration()}</div>
            </div>
            
            {/* Оплата */}
            {booking.isPaid !== undefined && (
              <div className="bg-gray-50 rounded-xl p-4 border border-gray-200">
                <div className="text-xs font-semibold text-gray-500 mb-2">Оплата</div>
                <div className={`inline-flex items-center px-3 py-1.5 rounded-lg text-sm font-bold ${
                  booking.isPaid 
                    ? 'bg-green-100 text-green-700' 
                    : 'bg-amber-100 text-amber-700'
                }`}>
                  {booking.isPaid ? 'Оплачено' : 'Не оплачено'}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer Actions - для текущих сессий */}
        {isCurrent && !isCompleted && (
          <div className="px-6 py-4 border-t border-gray-200 bg-gray-50 flex-shrink-0 space-y-2">
            {/* Пересадка */}
            <button
              onClick={() => setShowTransferModal(true)}
              className="w-full py-3 bg-blue-600 text-white rounded-xl text-sm font-bold hover:bg-blue-700 transition-all shadow-sm flex items-center justify-center gap-2"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
              </svg>
              Пересадка
            </button>
            
            {/* Продление */}
            <button
              onClick={() => setShowExtendModal(true)}
              className="w-full py-3 bg-green-600 text-white rounded-xl text-sm font-bold hover:bg-green-700 transition-all shadow-sm flex items-center justify-center gap-2"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
              </svg>
              Продление
            </button>
            
            {/* Завершение сессии */}
            <button
              onClick={() => {
                if (onCompleteSession) {
                  onCompleteSession(booking.id);
                  onClose();
                }
              }}
              className="w-full py-3 bg-red-600 text-white rounded-xl text-sm font-bold hover:bg-red-700 transition-all shadow-sm flex items-center justify-center gap-2"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
              </svg>
              Завершение сессии
            </button>
          </div>
        )}

        {/* Footer Actions - для запланированных сессий */}
        {isFuture && !isCompleted && (
          <div className="px-6 py-4 border-t border-gray-200 bg-gray-50 flex-shrink-0 space-y-2">
            {/* Отмена */}
            <button
              onClick={() => {
                if (onRemoveBooking && window.confirm('Вы уверены, что хотите отменить эту бронь?')) {
                  onRemoveBooking(booking.id, false, false);
                  onClose();
                }
              }}
              className="w-full py-3 bg-red-600 text-white rounded-xl text-sm font-bold hover:bg-red-700 transition-all shadow-sm flex items-center justify-center gap-2"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
              </svg>
              Отмена
            </button>
            
            {/* Оплата */}
            {!booking.isPaid && (
              <button
                onClick={() => setShowPaymentModal(true)}
                className="w-full py-3 bg-green-600 text-white rounded-xl text-sm font-bold hover:bg-green-700 transition-all shadow-sm flex items-center justify-center gap-2"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
                Оплата
              </button>
            )}
            
            {/* Изменить */}
            <button
              onClick={() => {
                if (onEditBooking) {
                  onEditBooking(booking);
                  onClose();
                }
              }}
              className="w-full py-3 bg-blue-600 text-white rounded-xl text-sm font-bold hover:bg-blue-700 transition-all shadow-sm flex items-center justify-center gap-2"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
              </svg>
              Изменить
            </button>
          </div>
        )}

        {/* Модальное окно пересадки */}
        {showTransferModal && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black bg-opacity-50">
            <div className="bg-white rounded-xl p-6 w-[400px] max-h-[80vh] overflow-y-auto">
              <h3 className="text-lg font-black text-gray-900 mb-4">Пересадка на другой ПК</h3>
              <div className="space-y-3 mb-4">
                {availablePcs.length === 0 ? (
                  <p className="text-sm text-gray-500">Нет доступных ПК для пересадки</p>
                ) : (
                  availablePcs.map(availablePc => (
                    <button
                      key={availablePc.id}
                      onClick={() => setSelectedPcForTransfer(availablePc.id)}
                      className={`w-full p-3 rounded-lg border-2 text-left transition-all ${
                        selectedPcForTransfer === availablePc.id
                          ? 'border-blue-500 bg-blue-50'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <div className="font-bold text-gray-900">{availablePc.name}</div>
                      <div className="text-xs text-gray-600">{availablePc.zone}</div>
                    </button>
                  ))
                )}
              </div>
              <div className="flex gap-3">
                <button
                  onClick={() => {
                    if (onTransferBooking && selectedPcForTransfer) {
                      onTransferBooking(booking.id, selectedPcForTransfer);
                      setShowTransferModal(false);
                      onClose();
                    }
                  }}
                  disabled={!selectedPcForTransfer || availablePcs.length === 0}
                  className="flex-1 py-2 bg-blue-600 text-white rounded-lg font-bold hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed"
                >
                  Пересадить
                </button>
                <button
                  onClick={() => {
                    setShowTransferModal(false);
                    setSelectedPcForTransfer('');
                  }}
                  className="flex-1 py-2 bg-gray-200 text-gray-700 rounded-lg font-bold hover:bg-gray-300"
                >
                  Отмена
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Модальное окно оплаты для запланированной сессии */}
        {showPaymentModal && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black bg-opacity-50">
            <div className="bg-white rounded-xl p-6 w-[400px] max-h-[80vh] overflow-y-auto">
              <h3 className="text-lg font-black text-gray-900 mb-4">Оплата бронирования</h3>
              
              {/* Информация о бронировании */}
              <div className="mb-4 p-3 bg-gray-50 rounded-lg">
                <div className="text-sm text-gray-600 mb-1">ПК: <span className="font-bold text-gray-900">{pc.name}</span></div>
                <div className="text-sm text-gray-600 mb-1">Тариф: <span className="font-bold text-gray-900">{booking.packageName}</span></div>
                <div className="text-sm text-gray-600">Время: <span className="font-bold text-gray-900">{booking.startTime} - {booking.endTime}</span></div>
              </div>

              {/* Оплата */}
              <div className="mb-4">
                <label className="block text-sm font-semibold text-gray-700 mb-2">Сумма оплаты</label>
                <div className="space-y-2">
                  <div>
                    <label className="block text-xs text-gray-600 mb-1">Наличные (AED)</label>
                    <input
                      type="number"
                      value={paymentCash || ''}
                      onChange={(e) => setPaymentCash(Number(e.target.value))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white"
                      min="0"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-600 mb-1">Карта (AED)</label>
                    <input
                      type="number"
                      value={paymentCard || ''}
                      onChange={(e) => setPaymentCard(Number(e.target.value))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white"
                      min="0"
                    />
                  </div>
                </div>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => {
                    if (onPayBooking && (paymentCash > 0 || paymentCard > 0)) {
                      const source = paymentCash > 0 ? 'cash' : 'card';
                      const amount = paymentCash > 0 ? paymentCash : paymentCard;
                      onPayBooking(booking.id, { amount, source });
                      setShowPaymentModal(false);
                      setPaymentCash(0);
                      setPaymentCard(0);
                    }
                  }}
                  disabled={paymentCash === 0 && paymentCard === 0}
                  className="flex-1 py-2 bg-green-600 text-white rounded-lg font-bold hover:bg-green-700 disabled:bg-gray-300 disabled:cursor-not-allowed"
                >
                  Оплатить
                </button>
                <button
                  onClick={() => {
                    setShowPaymentModal(false);
                    setPaymentCash(0);
                    setPaymentCard(0);
                  }}
                  className="flex-1 py-2 bg-gray-200 text-gray-700 rounded-lg font-bold hover:bg-gray-300"
                >
                  Отмена
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Модальное окно продления */}
        {showExtendModal && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black bg-opacity-50">
            <div className="bg-white rounded-xl p-6 w-[400px] max-h-[80vh] overflow-y-auto">
              <h3 className="text-lg font-black text-gray-900 mb-4">Продление сессии</h3>
              
              {/* Выбор тарифа */}
              <div className="mb-4">
                <label className="block text-sm font-semibold text-gray-700 mb-2">Тариф</label>
                <div className="space-y-2">
                  {['1 час', '2 часа', '3 часа', '4 часа', '5 часов', '6 часов', '8 часов', '12 часов'].map(tariff => (
                    <button
                      key={tariff}
                      onClick={() => setSelectedTariffForExtend(tariff)}
                      className={`w-full p-2 rounded-lg border-2 text-left transition-all ${
                        selectedTariffForExtend === tariff
                          ? 'border-green-500 bg-green-50'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <div className="font-bold text-gray-900">{tariff}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Оплата */}
              <div className="mb-4">
                <label className="block text-sm font-semibold text-gray-700 mb-2">Оплата</label>
                <div className="space-y-2">
                  <div>
                    <label className="block text-xs text-gray-600 mb-1">Наличные (AED)</label>
                    <input
                      type="number"
                      value={extendPaymentCash || ''}
                      onChange={(e) => setExtendPaymentCash(Number(e.target.value))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white"
                      min="0"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-600 mb-1">Карта (AED)</label>
                    <input
                      type="number"
                      value={extendPaymentCard || ''}
                      onChange={(e) => setExtendPaymentCard(Number(e.target.value))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white"
                      min="0"
                    />
                  </div>
                </div>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => {
                    if (onExtendSession && selectedTariffForExtend && (extendPaymentCash > 0 || extendPaymentCard > 0)) {
                      const source = extendPaymentCash > 0 ? 'cash' : 'card';
                      const amount = extendPaymentCash > 0 ? extendPaymentCash : extendPaymentCard;
                      onExtendSession(booking.id, selectedTariffForExtend, { amount, source });
                      setShowExtendModal(false);
                      setSelectedTariffForExtend('');
                      setExtendPaymentCash(0);
                      setExtendPaymentCard(0);
                      onClose();
                    }
                  }}
                  disabled={!selectedTariffForExtend || (extendPaymentCash === 0 && extendPaymentCard === 0)}
                  className="flex-1 py-2 bg-green-600 text-white rounded-lg font-bold hover:bg-green-700 disabled:bg-gray-300 disabled:cursor-not-allowed"
                >
                  Продлить
                </button>
                <button
                  onClick={() => {
                    setShowExtendModal(false);
                    setSelectedTariffForExtend('');
                    setExtendPaymentCash(0);
                    setExtendPaymentCard(0);
                  }}
                  className="flex-1 py-2 bg-gray-200 text-gray-700 rounded-lg font-bold hover:bg-gray-300"
                >
                  Отмена
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default SessionSidebar;

