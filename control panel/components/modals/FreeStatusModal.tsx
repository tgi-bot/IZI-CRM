import React from 'react';

interface FreeStatusModalProps {
  isOpen: boolean;
  onClose: () => void;
  freeStatusHours: number;
  setFreeStatusHours: React.Dispatch<React.SetStateAction<number>>;
  freeStatusMins: number;
  setFreeStatusMins: React.Dispatch<React.SetStateAction<number>>;
  onSave: (totalMinutes: number) => void;
}

const FreeStatusModal: React.FC<FreeStatusModalProps> = ({
  isOpen,
  onClose,
  freeStatusHours,
  setFreeStatusHours,
  freeStatusMins,
  setFreeStatusMins,
  onSave
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[400] flex items-center justify-center bg-black/60 backdrop-blur-md p-4 animate-in fade-in duration-200">
      <div className="bg-white w-full max-w-md rounded-[32px] shadow-2xl overflow-hidden flex flex-col scale-in-center">
        <div className="px-8 py-6 border-b border-gray-100">
          <h2 className="text-2xl font-black text-gray-900">Настройка статуса "Свободен на"</h2>
          <p className="text-sm text-gray-500 mt-2">Установите порог времени до следующей брони, при котором будет показываться статус "Свободен на" с обратным отсчетом</p>
        </div>
        
        <div className="px-8 py-6 space-y-6">
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-4 text-center">
              Порог времени
            </label>
            
            <div className="flex items-center justify-center gap-6">
              {/* Часы */}
              <div className="flex flex-col items-center">
                <label className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Часы</label>
                <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 flex flex-col items-center gap-2 shadow-sm">
                  <button
                    onClick={() => {
                      if (freeStatusHours < 24) {
                        setFreeStatusHours(prev => prev + 1);
                      }
                    }}
                    disabled={freeStatusHours >= 24}
                    className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-white transition-all disabled:opacity-30 disabled:cursor-not-allowed"
                  >
                    <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 15l7-7 7 7" />
                    </svg>
                  </button>
                  <div className="text-3xl font-black text-gray-900 min-w-[60px] text-center">
                    {freeStatusHours.toString().padStart(2, '0')}
                  </div>
                  <button
                    onClick={() => {
                      setFreeStatusHours(prev => Math.max(0, prev - 1));
                    }}
                    disabled={freeStatusHours === 0 && freeStatusMins === 0}
                    className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-white transition-all disabled:opacity-30 disabled:cursor-not-allowed"
                  >
                    <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 9l-7 7-7-7" />
                    </svg>
                  </button>
                </div>
              </div>
              
              <div className="text-2xl font-black text-gray-400 pt-8">:</div>
              
              {/* Минуты */}
              <div className="flex flex-col items-center">
                <label className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Минуты</label>
                <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 flex flex-col items-center gap-2 shadow-sm">
                  <button
                    onClick={() => {
                      let newMins = freeStatusMins + 15;
                      if (newMins >= 60) {
                        if (freeStatusHours < 24) {
                          setFreeStatusHours(prev => prev + 1);
                          newMins = newMins - 60;
                        } else {
                          newMins = 0;
                        }
                      }
                      setFreeStatusMins(newMins);
                    }}
                    disabled={freeStatusHours >= 24 && freeStatusMins >= 45}
                    className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-white transition-all disabled:opacity-30 disabled:cursor-not-allowed"
                  >
                    <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 15l7-7 7 7" />
                    </svg>
                  </button>
                  <div className="text-3xl font-black text-gray-900 min-w-[60px] text-center">
                    {freeStatusMins.toString().padStart(2, '0')}
                  </div>
                  <button
                    onClick={() => {
                      let newMins = freeStatusMins - 15;
                      let newHours = freeStatusHours;
                      if (newMins < 0) {
                        if (newHours > 0) {
                          newHours = newHours - 1;
                          newMins = 60 + newMins;
                        } else {
                          newMins = 0;
                        }
                      }
                      const totalMinutes = (newHours * 60) + newMins;
                      if (totalMinutes >= 0) {
                        setFreeStatusHours(newHours);
                        setFreeStatusMins(newMins);
                      }
                    }}
                    disabled={freeStatusHours === 0 && freeStatusMins === 0}
                    className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-white transition-all disabled:opacity-30 disabled:cursor-not-allowed"
                  >
                    <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 9l-7 7-7-7" />
                    </svg>
                  </button>
                </div>
              </div>
            </div>
            
            <p className="text-xs text-gray-500 mt-4 text-center">
              Порог в минутах, после которого ПК считается "Свободным на X мин"
            </p>

            <div className="flex gap-3 pt-6">
              <button
                onClick={() => {
                  const totalMinutes = freeStatusHours * 60 + freeStatusMins;
                  onSave(totalMinutes);
                }}
                className="flex-1 px-6 py-3 bg-blue-600 text-white rounded-xl text-[14px] font-black hover:bg-blue-700 transition-all"
              >
                Сохранить
              </button>
              <button
                onClick={onClose}
                className="flex-1 px-6 py-3 bg-gray-100 text-gray-700 rounded-xl text-[14px] font-black hover:bg-gray-200 transition-all"
              >
                Отмена
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default FreeStatusModal;




