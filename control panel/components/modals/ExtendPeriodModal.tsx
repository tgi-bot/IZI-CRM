import React from 'react';
import { PcModePeriod } from '../../types';

interface ExtendPeriodModalProps {
  isOpen: boolean;
  onClose: () => void;
  period: PcModePeriod;
  onUpdatePcModePeriod: (id: string, updates: Partial<PcModePeriod>) => void;
  extendHours: number;
  setExtendHours: (hours: number) => void;
  extendMinutes: number;
  setExtendMinutes: (minutes: number) => void;
}

const ExtendPeriodModal: React.FC<ExtendPeriodModalProps> = ({
  isOpen,
  onClose,
  period,
  onUpdatePcModePeriod,
  extendHours,
  setExtendHours,
  extendMinutes,
  setExtendMinutes,
}) => {
  if (!isOpen) return null;

  const handleExtend = () => {
    const periodTo = new Date(period.to);
    const totalExtendMinutes = extendHours * 60 + extendMinutes;
    const newTo = new Date(periodTo.getTime() + totalExtendMinutes * 60 * 1000);

    onUpdatePcModePeriod(period.id, {
      to: newTo.toISOString(),
    });

    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[500] flex items-center justify-center bg-black/60 backdrop-blur-md p-4 animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="bg-white w-full max-w-sm rounded-2xl shadow-2xl overflow-hidden flex flex-col scale-in-center"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-gray-100 flex-shrink-0 flex items-center justify-between">
          <h2 className="text-xl font-black text-gray-900">Продлить период</h2>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="px-6 py-5 space-y-6">
          <div className="flex items-center justify-center gap-6">
            {/* Часы */}
            <div className="flex flex-col items-center">
              <label className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Часы</label>
              <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 flex flex-col items-center gap-2 shadow-sm">
                <button
                  onClick={() => {
                    if (extendHours < 24) {
                      setExtendHours(extendHours + 1);
                    }
                  }}
                  disabled={extendHours >= 24}
                  className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-white transition-all disabled:opacity-30 disabled:cursor-not-allowed"
                >
                  <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 15l7-7 7 7" />
                  </svg>
                </button>
                <div className="text-3xl font-black text-gray-900 min-w-[60px] text-center">
                  {extendHours.toString().padStart(2, '0')}
                </div>
                <button
                  onClick={() => {
                    setExtendHours(Math.max(0, extendHours - 1));
                  }}
                  disabled={extendHours === 0 && extendMinutes === 0}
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
                    let newMins = extendMinutes + 15;
                    if (newMins >= 60) {
                      if (extendHours < 24) {
                        setExtendHours(extendHours + 1);
                        newMins = newMins - 60;
                      } else {
                        newMins = 0;
                      }
                    }
                    setExtendMinutes(newMins);
                  }}
                  disabled={extendHours >= 24 && extendMinutes >= 45}
                  className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-white transition-all disabled:opacity-30 disabled:cursor-not-allowed"
                >
                  <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 15l7-7 7 7" />
                  </svg>
                </button>
                <div className="text-3xl font-black text-gray-900 min-w-[60px] text-center">
                  {extendMinutes.toString().padStart(2, '0')}
                </div>
                <button
                  onClick={() => {
                    let newMins = extendMinutes - 15;
                    let newHours = extendHours;

                    if (newMins < 0) {
                      if (newHours > 0) {
                        newHours = newHours - 1;
                        newMins = 60 + newMins;
                      } else {
                        newMins = 0;
                      }
                    }

                    setExtendHours(newHours);
                    setExtendMinutes(newMins);
                  }}
                  disabled={extendHours === 0 && extendMinutes <= 0}
                  className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-white transition-all disabled:opacity-30 disabled:cursor-not-allowed"
                >
                  <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 9l-7 7-7-7" />
                  </svg>
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="px-6 py-4 border-t border-gray-100 flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-3 bg-gray-100 text-gray-700 rounded-xl text-[14px] font-black hover:bg-gray-200 transition-all"
          >
            Отмена
          </button>
          <button
            onClick={handleExtend}
            disabled={extendHours === 0 && extendMinutes === 0}
            className="flex-2 px-4 py-3 bg-blue-600 text-white rounded-xl text-[14px] font-black hover:bg-blue-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Продлить
          </button>
        </div>
      </div>
    </div>
  );
};

export default ExtendPeriodModal;