import React, { useState } from 'react';
import { Booking } from '../../types';

interface AddBalanceModalProps {
  booking: Booking;
  onClose: () => void;
  onConfirm: (paymentData: {
    amount: number;
    source: 'cash' | 'card';
  }) => void;
}

const AddBalanceModal: React.FC<AddBalanceModalProps> = ({ booking, onClose, onConfirm }) => {
  const [amount, setAmount] = useState(0);
  const [source, setSource] = useState<'cash' | 'card'>('cash');

  const handleSubmit = () => {
    if (amount <= 0) {
      alert('Введите сумму пополнения');
      return;
    }
    onConfirm({ amount, source });
  };

  return (
    <div className="fixed inset-0 z-[500] flex items-center justify-center bg-black/60 backdrop-blur-md p-4 animate-in fade-in duration-200">
      <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl overflow-hidden">
        <div className="bg-green-500 p-6">
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-black text-white">Пополнить баланс</h3>
            <button onClick={onClose} className="text-white/80 hover:text-white transition-colors">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
          <p className="text-white/80 text-sm mt-2">{booking.customerName}</p>
        </div>

        <div className="p-6 space-y-4">
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">
                Сумма пополнения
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

          <div className="pt-4 border-t border-gray-200">
            <div className="flex items-center justify-between mb-4">
              <span className="text-sm font-bold text-gray-600">Итого:</span>
              <span className="text-2xl font-black text-gray-900">{amount} ₽</span>
            </div>

            <div className="flex gap-3">
              <button
                onClick={onClose}
                className="flex-1 px-4 py-3 bg-gray-100 text-gray-700 rounded-xl font-bold hover:bg-gray-200 transition-colors"
              >
                Отмена
              </button>
              <button
                onClick={handleSubmit}
                className="flex-1 px-4 py-3 bg-green-500 text-white rounded-xl font-bold hover:bg-green-600 transition-colors"
              >
                Пополнить
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AddBalanceModal;

