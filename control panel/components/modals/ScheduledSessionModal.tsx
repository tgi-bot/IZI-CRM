import React, { useState, useEffect } from 'react';
import { Booking, PC } from '../../types';
import EditBookingModal from './EditBookingModal';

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

interface ScheduledSessionModalProps {
  booking: Booking;
  pc: PC;
  onClose: () => void;
  onCancel: (bookingId: string, refund?: boolean, notify?: boolean) => void;
  onUpdateBooking?: (bookingId: string, updates: Partial<Booking>) => void;
  onPayBooking?: (bookingId: string, paymentData: {
    amount: number;
    source: 'cash' | 'card';
  }) => void;
}

const ScheduledSessionModal: React.FC<ScheduledSessionModalProps> = ({
  booking,
  pc,
  onClose,
  onCancel,
  onUpdateBooking,
  onPayBooking
}) => {
  const [showPaymentForm, setShowPaymentForm] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showCancelConfirmModal, setShowCancelConfirmModal] = useState(false);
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

  const formatTimeWithDate = (timeStr: string, baseDate?: string) => {
    if (!timeStr) return '';
    let dateStr = baseDate || booking.date || '';
    if (!dateStr) {
      const now = new Date();
      dateStr = `${now.getDate().toString().padStart(2, '0')}.${(now.getMonth() + 1).toString().padStart(2, '0')}.${now.getFullYear()}`;
    }
    return `${timeStr} ${dateStr}`;
  };

  const getEndDate = () => {
    if (!booking.startTime || !booking.endTime) return booking.date || '';
    const [sh, sm] = booking.startTime.split(':').map(Number);
    const [eh, em] = booking.endTime.split(':').map(Number);
    if (eh * 60 + em < sh * 60 + sm) {
      if (booking.date) {
        const [day, month, year] = booking.date.split('.');
        const nextDate = new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
        nextDate.setDate(nextDate.getDate() + 1);
        return `${nextDate.getDate().toString().padStart(2, '0')}.${(nextDate.getMonth() + 1).toString().padStart(2, '0')}.${nextDate.getFullYear()}`;
      }
    }
    return booking.date || '';
  };

  const totalAmount = booking.payments 
    ? (booking.payments.balance || 0) + 
      (booking.payments.bonus || 0) + 
      (booking.payments.card || 0) + 
      (booking.payments.cash || 0) + 
      (booking.payments.online || 0) + 
      (booking.payments.promo || 0)
    : booking.paymentAmount || 0;

  return (
    <>
      <div className="fixed inset-0 z-[400] flex items-center justify-center bg-black/60 backdrop-blur-md p-4 animate-in fade-in duration-200">
        <div className="bg-white w-full max-w-lg rounded-[32px] shadow-2xl overflow-hidden flex flex-col scale-in-center">
          {/* Заголовок */}
          <div className="h-40 bg-amber-500 flex flex-col justify-end p-8 relative overflow-hidden">
            <button onClick={onClose} className="absolute top-6 right-6 text-white/60 hover:text-white transition-colors z-10">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12" />
              </svg>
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
                  <span className={`text-sm font-bold ${booking.isPaid ? 'text-green-600' : 'text-red-600'}`}>
                    {booking.isPaid ? 'Оплачено' : 'Не оплачено'}
                  </span>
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
                <div className="w-2 h-2 bg-amber-500 rounded-full"></div>
                <span className="text-sm font-bold text-amber-600">Запланирована</span>
              </div>
            </div>

            {/* Время начала и конца */}
            <div className="bg-gray-50 p-4 rounded-2xl border border-gray-100">
              <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-2">Время</span>
              <div className="text-sm font-bold text-gray-900">
                {formatTimeWithDate(booking.startTime, booking.date)} 
                {booking.endTime ? ` — ${formatTimeWithDate(booking.endTime, getEndDate())}` : ''}
              </div>
            </div>

            {/* Тариф */}
            {booking.packageName && (
              <div className="bg-gray-50 p-4 rounded-2xl border border-gray-100">
                <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-2">Тариф</span>
                <div className="text-sm font-bold text-gray-900">{booking.packageName}</div>
              </div>
            )}

            {/* Форма оплаты */}
            {showPaymentForm && onPayBooking && (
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

            {/* Кнопки действий */}
            {!showPaymentForm && (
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
                {!booking.isPaid && onPayBooking && (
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
          </div>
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
                    onCancel(booking.id, booking.isPaid, false);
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
    </>
  );
};

export default ScheduledSessionModal;

