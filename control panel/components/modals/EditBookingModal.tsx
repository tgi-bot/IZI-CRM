import React, { useState } from 'react';
import { Booking } from '../../types';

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
  },
  subscriptions: {
    name: 'Абонементы',
    tariffs: [
      { name: 'Безлимит', minutes: null, price: 'По запросу', expiry: null }
    ]
  }
};

interface EditBookingModalProps {
  booking: Booking;
  onClose: () => void;
  onConfirm: (updates: {
    packageName?: string;
    startTime?: string;
    endTime?: string;
    date?: string;
  }) => void;
}

const EditBookingModal: React.FC<EditBookingModalProps> = ({ booking, onClose, onConfirm }) => {
  // Преобразуем дату из различных форматов в "YYYY-MM-DD" для input type="date"
  const convertDateToInputFormat = (dateStr: string | undefined): string => {
    if (!dateStr || dateStr.trim() === '') {
      // Если дата отсутствует, используем сегодняшнюю дату
      const today = new Date();
      return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    }
    
    const trimmed = dateStr.trim();
    
    // Если дата уже в формате YYYY-MM-DD, возвращаем как есть
    if (trimmed.match(/^\d{4}-\d{2}-\d{2}$/)) {
      return trimmed;
    }
    
    // Если дата в формате ISO (YYYY-MM-DDTHH:mm:ss.sssZ), извлекаем только дату
    if (trimmed.includes('T')) {
      return trimmed.split('T')[0];
    }
    
    // Если дата в формате DD.MM.YYYY, преобразуем
    if (trimmed.match(/^\d{2}\.\d{2}\.\d{4}$/)) {
      const [day, month, year] = trimmed.split('.');
      return `${year}-${month}-${day}`;
    }
    
    // Пытаемся распарсить как Date и преобразовать
    try {
      const parsedDate = new Date(trimmed);
      if (!isNaN(parsedDate.getTime())) {
        return `${parsedDate.getFullYear()}-${String(parsedDate.getMonth() + 1).padStart(2, '0')}-${String(parsedDate.getDate()).padStart(2, '0')}`;
      }
    } catch (e) {
      // Игнорируем ошибки парсинга
    }
    
    // Если ничего не подошло, возвращаем сегодняшнюю дату
    const today = new Date();
    return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  };

  const [selectedTariff, setSelectedTariff] = useState<string | null>(null);
  const [startTime, setStartTime] = useState(booking.startTime || '');
  const [endTime, setEndTime] = useState(booking.endTime || '');
  // Инициализируем дату с использованием функции преобразования
  const initialDate = convertDateToInputFormat(booking.date);
  const [date, setDate] = useState(initialDate);
  
  // Обновляем дату при изменении booking (если модалка открывается заново)
  React.useEffect(() => {
    const newDate = convertDateToInputFormat(booking.date);
    if (newDate !== date) {
      setDate(newDate);
    }
  }, [booking.date]);

  // При инициализации, если у booking есть тариф, устанавливаем его и пересчитываем время
  React.useEffect(() => {
    if (booking.packageName && !selectedTariff) {
      setSelectedTariff(booking.packageName);
      // Пересчитываем время окончания на основе текущего тарифа
      const tariffMinutes = getTariffMinutes(booking.packageName);
      if (tariffMinutes !== null && booking.startTime) {
        const calculatedEndTime = calculateEndTime(booking.startTime, tariffMinutes);
        // Если текущее endTime не совпадает с рассчитанным, обновляем его
        if (calculatedEndTime !== booking.endTime) {
          setEndTime(calculatedEndTime);
        }
      }
    }
  }, []);

  // Функция для получения длительности тарифа в минутах
  const getTariffMinutes = (tariffName: string): number | null => {
    if (!tariffName) return null;
    
    for (const category of Object.values(TARIFF_CATEGORIES)) {
      const tariff = category.tariffs.find(t => t.name === tariffName);
      if (tariff && tariff.minutes !== null && tariff.minutes !== undefined) {
        return tariff.minutes;
      }
    }
    return null;
  };

  // Функция для вычисления времени окончания на основе времени начала и длительности
  const calculateEndTime = (startTimeStr: string, minutes: number): string => {
    if (!startTimeStr) return '';
    
    const [hours, mins] = startTimeStr.split(':').map(Number);
    const startDate = new Date();
    startDate.setHours(hours, mins, 0, 0);
    
    const endDate = new Date(startDate.getTime() + minutes * 60 * 1000);
    return `${endDate.getHours().toString().padStart(2, '0')}:${endDate.getMinutes().toString().padStart(2, '0')}`;
  };

  const handleTariffSelect = (tariffName: string) => {
    setSelectedTariff(tariffName);
    
    // Автоматически пересчитываем время окончания на основе выбранного тарифа
    const tariffMinutes = getTariffMinutes(tariffName);
    if (tariffMinutes !== null && startTime) {
      const newEndTime = calculateEndTime(startTime, tariffMinutes);
      setEndTime(newEndTime);
    }
  };

  const handleSubmit = () => {
    onConfirm({
      packageName: selectedTariff || booking.packageName || undefined,
      startTime: startTime || undefined,
      endTime: endTime || undefined,
      date: date || undefined,
    });
  };

  return (
    <div className="fixed inset-0 z-[500] flex items-center justify-center bg-black/60 backdrop-blur-md p-4 animate-in fade-in duration-200">
      <div className="bg-white w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
        <div className="bg-amber-500 p-6">
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-black text-white">Изменить сессию</h3>
            <button onClick={onClose} className="text-white/80 hover:text-white transition-colors">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
          <p className="text-white/80 text-sm mt-2">{booking.customerName}</p>
        </div>

        <div className="p-6 space-y-4 overflow-y-auto flex-1">
          {/* Выбор тарифа */}
          <div>
            <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-3">
              Тариф
            </label>
            <div className="space-y-3">
              {(Object.keys(TARIFF_CATEGORIES) as Array<keyof typeof TARIFF_CATEGORIES>).map(categoryKey => {
                const category = TARIFF_CATEGORIES[categoryKey];
                return (
                  <div key={categoryKey}>
                    <div className="text-xs font-bold text-gray-400 mb-2">{category.name}</div>
                    <div className="grid grid-cols-2 gap-2">
                      {category.tariffs.map((tariff) => (
                        <button
                          key={tariff.name}
                          onClick={() => handleTariffSelect(tariff.name)}
                          className={`px-3 py-2 border-2 rounded-lg text-sm font-bold transition-all text-left ${
                            selectedTariff === tariff.name
                              ? 'border-amber-500 bg-amber-50 text-amber-700'
                              : 'border-gray-200 hover:border-gray-300 text-gray-700'
                          }`}
                        >
                          <div className="font-bold">{tariff.name}</div>
                          <div className="text-xs text-gray-500">{tariff.price}</div>
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Дата и время */}
          <div>
            <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-3">
              Дата и время
            </label>
            <div className="space-y-3">
              <div>
                <label className="block text-xs text-gray-500 mb-1">Дата</label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full px-4 py-2 bg-white border border-gray-200 rounded-xl text-base font-medium focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-gray-500 mb-1">Время начала</label>
                  <input
                    type="time"
                    value={startTime}
                    onChange={(e) => {
                      setStartTime(e.target.value);
                      // Если выбран тариф, автоматически пересчитываем время окончания
                      if (selectedTariff) {
                        const tariffMinutes = getTariffMinutes(selectedTariff);
                        if (tariffMinutes !== null && e.target.value) {
                          const newEndTime = calculateEndTime(e.target.value, tariffMinutes);
                          setEndTime(newEndTime);
                        }
                      }
                    }}
                    className="w-full px-4 py-2 bg-white border border-gray-200 rounded-xl text-base font-medium focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs text-gray-500 mb-1">Время окончания</label>
                  <input
                    type="time"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="w-full px-4 py-2 bg-white border border-gray-200 rounded-xl text-base font-medium focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="p-6 border-t border-gray-200">
          <div className="flex gap-3">
            <button
              onClick={onClose}
              className="flex-1 px-4 py-3 bg-gray-100 text-gray-700 rounded-xl font-bold hover:bg-gray-200 transition-colors"
            >
              Отмена
            </button>
            <button
              onClick={handleSubmit}
              className="flex-1 px-4 py-3 bg-amber-500 text-white rounded-xl font-bold hover:bg-amber-600 transition-colors"
            >
              Сохранить
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EditBookingModal;
