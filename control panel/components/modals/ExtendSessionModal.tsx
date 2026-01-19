import React, { useState, useEffect } from 'react';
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
  }
};

interface ExtendSessionModalProps {
  booking: Booking;
  onClose: () => void;
  onConfirm: (tariffName: string, paymentData: {
    amount: number;
    source: 'cash' | 'card';
  }) => void;
}

const ExtendSessionModal: React.FC<ExtendSessionModalProps> = ({ booking, onClose, onConfirm }) => {
  const [selectedTariff, setSelectedTariff] = useState<string | null>(null);
  const [showPaymentForm, setShowPaymentForm] = useState(false);
  const [amount, setAmount] = useState(0);
  const [source, setSource] = useState<'cash' | 'card'>('cash');

  // Функция для получения цены тарифа по названию
  const getTariffPrice = (tariffName: string): number => {
    if (!tariffName) return 0;
    
    for (const category of Object.values(TARIFF_CATEGORIES)) {
      const tariff = category.tariffs.find(t => t.name === tariffName);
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

  const handleTariffSelect = (tariffName: string) => {
    setSelectedTariff(tariffName);
    // Автоматически устанавливаем сумму на основе цены тарифа
    const tariffPrice = getTariffPrice(tariffName);
    if (tariffPrice > 0) {
      setAmount(tariffPrice);
    }
  };

  // При открытии формы оплаты автоматически устанавливаем сумму из выбранного тарифа
  useEffect(() => {
    if (showPaymentForm && selectedTariff && amount === 0) {
      const tariffPrice = getTariffPrice(selectedTariff);
      if (tariffPrice > 0) {
        setAmount(tariffPrice);
      }
    }
  }, [showPaymentForm, selectedTariff]);

  const handleContinue = () => {
    if (!selectedTariff) {
      alert('Выберите тариф');
      return;
    }
    // Убеждаемся, что сумма установлена на основе выбранного тарифа
    if (amount === 0 && selectedTariff) {
      const tariffPrice = getTariffPrice(selectedTariff);
      if (tariffPrice > 0) {
        setAmount(tariffPrice);
      }
    }
    setShowPaymentForm(true);
  };

  const handlePaymentSubmit = () => {
    if (amount <= 0) {
      alert('Введите сумму оплаты');
      return;
    }
    if (selectedTariff) {
      onConfirm(selectedTariff, { amount, source });
      onClose();
    }
  };

  return (
    <>
      <div className="fixed inset-0 z-[500] flex items-center justify-center bg-black/60 backdrop-blur-md p-4 animate-in fade-in duration-200">
        <div className="bg-white w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
          <div className="bg-green-500 p-6">
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-black text-white">Продлить сессию</h3>
              <button onClick={onClose} className="text-white/80 hover:text-white transition-colors">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <p className="text-white/80 text-sm mt-2">{booking.customerName}</p>
          </div>

          <div className="p-6 space-y-4 overflow-y-auto flex-1">
            {!showPaymentForm ? (
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-3">
                  Выберите тариф для продления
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
                                  ? 'border-green-500 bg-green-50 text-green-700'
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
            ) : (
              <div className="space-y-4">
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
              </div>
            )}
          </div>

          <div className="p-6 border-t border-gray-200">
            <div className="flex gap-3">
              {!showPaymentForm ? (
                <>
                  <button
                    onClick={onClose}
                    className="flex-1 px-4 py-3 bg-gray-100 text-gray-700 rounded-xl font-bold hover:bg-gray-200 transition-colors"
                  >
                    Отмена
                  </button>
                  <button
                    onClick={handleContinue}
                    disabled={!selectedTariff}
                    className="flex-1 px-4 py-3 bg-green-500 text-white rounded-xl font-bold hover:bg-green-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Продолжить к оплате
                  </button>
                </>
              ) : (
                <>
                  <button
                    onClick={() => setShowPaymentForm(false)}
                    className="flex-1 px-4 py-3 bg-gray-100 text-gray-700 rounded-xl font-bold hover:bg-gray-200 transition-colors"
                  >
                    Назад
                  </button>
                  <button
                    onClick={handlePaymentSubmit}
                    className="flex-1 px-4 py-3 bg-green-500 text-white rounded-xl font-bold hover:bg-green-600 transition-colors"
                  >
                    Оплатить
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default ExtendSessionModal;

