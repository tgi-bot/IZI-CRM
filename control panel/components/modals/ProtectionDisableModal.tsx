import React from 'react';

interface ProtectionDisableModalProps {
  isOpen: boolean;
  onClose: () => void;
  protectionDisableHours: number;
  setProtectionDisableHours: React.Dispatch<React.SetStateAction<number>>;
  protectionDisableMins: number;
  setProtectionDisableMins: React.Dispatch<React.SetStateAction<number>>;
  onSave: (totalMinutes: number) => void;
}

const ProtectionDisableModal: React.FC<ProtectionDisableModalProps> = ({
  isOpen,
  onClose,
  protectionDisableHours,
  setProtectionDisableHours,
  protectionDisableMins,
  setProtectionDisableMins,
  onSave
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[400] flex items-center justify-center bg-black/60 backdrop-blur-md p-4 animate-in fade-in duration-200">
      <div className="bg-white w-full max-w-md rounded-[32px] shadow-2xl overflow-hidden flex flex-col scale-in-center">
        <div className="px-8 py-6 border-b border-gray-100">
          <h2 className="text-2xl font-black text-gray-900">Настройка обслуживания при отключении защиты</h2>
          <p className="text-sm text-gray-500 mt-2">Установите длительность периода обслуживания, который будет создаваться автоматически при отключении защиты ПК</p>
        </div>
        
        <div className="px-8 py-6 space-y-6">
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-4 text-center">
              Длительность обслуживания
            </label>
            
            <div className="flex items-center justify-center gap-6">
              {/* Часы */}
              <div className="flex flex-col items-center">
                <label className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Часы</label>
                <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 flex flex-col items-center gap-2 shadow-sm">
                  <button
                    onClick={() => {
                      if (protectionDisableHours < 24) {
                        setProtectionDisableHours(prev => prev + 1);
                      }
                    }}
                    disabled={protectionDisableHours >= 24}
                    className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-white transition-all disabled:opacity-30 disabled:cursor-not-allowed"
                  >
                    <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 15l7-7 7 7" />
                    </svg>
                  </button>
                  <div className="text-3xl font-black text-gray-900 min-w-[60px] text-center">
                    {protectionDisableHours.toString().padStart(2, '0')}
                  </div>
                  <button
                    onClick={() => {
                      setProtectionDisableHours(prev => {
                        const newHours = Math.max(0, prev - 1);
                        if (newHours === 0 && protectionDisableMins < 15) {
                          setProtectionDisableMins(15);
                        }
                        return newHours;
                      });
                    }}
                    disabled={protectionDisableHours === 0 && protectionDisableMins <= 15}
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
                      let newMins = protectionDisableMins + 15;
                      if (newMins >= 60) {
                        if (protectionDisableHours < 24) {
                          setProtectionDisableHours(prev => prev + 1);
                          newMins = newMins - 60;
                        } else {
                          newMins = 0;
                        }
                      }
                      setProtectionDisableMins(newMins);
                    }}
                    disabled={protectionDisableHours >= 24 && protectionDisableMins >= 45}
                    className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-white transition-all disabled:opacity-30 disabled:cursor-not-allowed"
                  >
                    <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 15l7-7 7 7" />
                    </svg>
                  </button>
                  <div className="text-3xl font-black text-gray-900 min-w-[60px] text-center">
                    {protectionDisableMins.toString().padStart(2, '0')}
                  </div>
                  <button
                    onClick={() => {
                      let newMins = protectionDisableMins - 15;
                      let newHours = protectionDisableHours;
                      if (newMins < 0) {
                        if (newHours > 0) {
                          newHours = newHours - 1;
                          newMins = 60 + newMins;
                        } else {
                          newMins = 0;
                        }
                      }
                      const totalMinutes = (newHours * 60) + newMins;
                      if (totalMinutes >= 15) {
                        setProtectionDisableHours(newHours);
                        setProtectionDisableMins(newMins);
                      }
                    }}
                    disabled={protectionDisableHours * 60 + protectionDisableMins <= 15}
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
              Минимум: 15 минут, Максимум: 24 часа
            </p>

            <div className="flex gap-3 pt-6">
              <button
                onClick={() => {
                  const totalMinutes = protectionDisableHours * 60 + protectionDisableMins;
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

export default ProtectionDisableModal;




