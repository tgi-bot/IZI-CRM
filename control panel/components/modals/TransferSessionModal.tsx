import React, { useState } from 'react';
import { Booking, PC, ZoneType } from '../../types';

interface TransferSessionModalProps {
  booking: Booking;
  currentPc: PC;
  allPcs: PC[];
  onClose: () => void;
  onConfirm: (newPcId: string) => void;
}

const TransferSessionModal: React.FC<TransferSessionModalProps> = ({
  booking,
  currentPc,
  allPcs,
  onClose,
  onConfirm
}) => {
  const [selectedPcId, setSelectedPcId] = useState<string>('');

  // Фильтруем ПК только в той же зоне
  const pcsInSameZone = allPcs.filter(pc => 
    pc.zone === currentPc.zone && pc.id !== currentPc.id
  );

  const handleSubmit = () => {
    if (!selectedPcId) {
      alert('Выберите ПК для пересадки');
      return;
    }
    onConfirm(selectedPcId);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[500] flex items-center justify-center bg-black/60 backdrop-blur-md p-4 animate-in fade-in duration-200">
      <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl overflow-hidden">
        <div className="bg-blue-500 p-6">
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-black text-white">Пересадить сессию</h3>
            <button onClick={onClose} className="text-white/80 hover:text-white transition-colors">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
          <p className="text-white/80 text-sm mt-2">{booking.customerName}</p>
          <p className="text-white/60 text-xs mt-1">Текущий ПК: {currentPc.name} ({currentPc.zone})</p>
        </div>

        <div className="p-6">
          <div className="mb-4">
            <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-3">
              Выберите ПК в зоне {currentPc.zone}
            </label>
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {pcsInSameZone.length === 0 ? (
                <p className="text-gray-500 text-sm">Нет доступных ПК в этой зоне</p>
              ) : (
                pcsInSameZone.map((pc) => (
                  <button
                    key={pc.id}
                    onClick={() => setSelectedPcId(pc.id)}
                    className={`w-full px-4 py-3 border-2 rounded-xl font-bold transition-all text-left ${
                      selectedPcId === pc.id
                        ? 'border-blue-500 bg-blue-50 text-blue-700'
                        : 'border-gray-200 hover:border-gray-300 text-gray-700'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span>{pc.name} · {pc.zone}</span>
                      {selectedPcId === pc.id && (
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
                        </svg>
                      )}
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>

          <div className="flex gap-3 pt-4 border-t border-gray-200">
            <button
              onClick={onClose}
              className="flex-1 px-4 py-3 bg-gray-100 text-gray-700 rounded-xl font-bold hover:bg-gray-200 transition-colors"
            >
              Отмена
            </button>
            <button
              onClick={handleSubmit}
              disabled={!selectedPcId}
              className="flex-1 px-4 py-3 bg-blue-500 text-white rounded-xl font-bold hover:bg-blue-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Пересадить
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TransferSessionModal;




