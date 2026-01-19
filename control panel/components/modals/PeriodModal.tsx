import React from 'react';
import { PC, PcModePeriod } from '../../types';

interface PeriodModalProps {
  isOpen: boolean;
  onClose: () => void;
  period: PcModePeriod;
  pcs: PC[];
  pcModePeriods: PcModePeriod[];
  onUpdatePcModePeriod: (id: string, updates: Partial<PcModePeriod>) => void;
  onRemovePcModePeriod: (id: string) => void;
  onToggleStatus: (id: string, field: 'isLocked' | 'isProtected') => void;
  modalPosition: { x: number; y: number } | null;
  
  // States for extension
  showInlineExtend: boolean;
  setShowInlineExtend: (show: boolean) => void;
  extendHours: number;
  setExtendHours: React.Dispatch<React.SetStateAction<number>>;
  extendMinutes: number;
  setExtendMinutes: React.Dispatch<React.SetStateAction<number>>;
  
  // Transition to edit
  onStartEdit: () => void;
}

const PeriodModal: React.FC<PeriodModalProps> = ({
  isOpen,
  onClose,
  period,
  pcs,
  pcModePeriods,
  onUpdatePcModePeriod,
  onRemovePcModePeriod,
  onToggleStatus,
  modalPosition,
  showInlineExtend,
  setShowInlineExtend,
  extendHours,
  setExtendHours,
  extendMinutes,
  setExtendMinutes,
  onStartEdit
}) => {
  if (!isOpen) return null;

  const currentPeriod = pcModePeriods.find(p => p.id === period.id) || period;
  const periodFrom = new Date(currentPeriod.from);
  const periodTo = new Date(currentPeriod.to);
  const now = new Date();
  const isActive = now.getTime() >= periodFrom.getTime() && now.getTime() < periodTo.getTime();
  const isFuture = now.getTime() < periodFrom.getTime();
  const isMaintenance = currentPeriod.type === 'maintenance';

  const formatDateTime = (date: Date) => {
    const dateStr = date.toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric' });
    const timeStr = date.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
    return `${dateStr} ${timeStr}`;
  };

  const getModalStyle = (): React.CSSProperties => {
    if (modalPosition) {
      const modalWidth = 360;
      const offsetX = modalWidth / 2;
      const offsetY = 12;
      
      let left = modalPosition.x - offsetX;
      let top = modalPosition.y + offsetY;
      
      if (left < 16) left = 16;
      if (left + modalWidth > window.innerWidth - 16) {
        left = window.innerWidth - modalWidth - 16;
      }
      if (top + 400 > window.innerHeight - 16) {
        top = modalPosition.y - 400 - offsetY;
      }
      
      return {
        position: 'fixed',
        left: `${left}px`,
        top: `${top}px`,
        zIndex: 500
      };
    }
    return {
      position: 'fixed',
      left: '50%',
      top: '50%',
      transform: 'translate(-50%, -50%)',
      zIndex: 500
    };
  };

  return (
    <>
      <div 
        className="fixed inset-0 z-[499] bg-black/10 backdrop-blur-[0.5px] animate-in fade-in duration-200"
        onClick={onClose}
      />
      <div 
        style={getModalStyle()}
        className="bg-white rounded-xl shadow-2xl overflow-hidden border border-gray-200 animate-in fade-in zoom-in duration-200 w-[360px] relative"
        onClick={(e) => e.stopPropagation()}
      >
        {modalPosition && (
          <div className="absolute -top-2 left-1/2 -translate-x-1/2 w-4 h-4 bg-white border-l border-t border-gray-200 rotate-45" />
        )}
        
        <div className="p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-base font-bold text-gray-900">{isMaintenance ? 'Обслуживание' : 'Резерв'}</h3>
            <button
              onClick={onClose}
              className="w-6 h-6 flex items-center justify-center rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition-colors"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
          
          <div className="space-y-2 mb-4">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-gray-600">С:</span>
              <span className="font-bold text-gray-900">{formatDateTime(periodFrom)}</span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-gray-600">По:</span>
              <span className="font-bold text-gray-900">{formatDateTime(periodTo)}</span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-gray-600">Статус:</span>
              <span className={`font-bold ${isActive ? 'text-amber-600' : isFuture ? 'text-blue-600' : 'text-gray-500'}`}>
                {isActive ? 'Активен' : isFuture ? 'Запланирован' : 'Завершен'}
              </span>
            </div>
          </div>
          
          {!(!isActive && !isFuture) && (
            <div className="flex flex-col gap-2">
              {isActive && (
                <button
                  onClick={() => {
                    onUpdatePcModePeriod(currentPeriod.id, { to: now.toISOString() });
                    if (currentPeriod.autoRestoreProtection) {
                      const pc = pcs.find(p => p.id === currentPeriod.pcId);
                      if (pc && !pc.isProtected) {
                        onToggleStatus(currentPeriod.pcId, 'isProtected');
                      }
                    }
                    onClose();
                  }}
                  className="w-full px-3 py-2 bg-red-500 text-white rounded-lg text-xs font-bold hover:bg-red-600 transition-all"
                >
                  Завершить
                </button>
              )}
              {isFuture && (
                <button
                  onClick={() => {
                    onRemovePcModePeriod(currentPeriod.id);
                    onClose();
                  }}
                  className="w-full px-3 py-2 bg-red-500 text-white rounded-lg text-xs font-bold hover:bg-red-600 transition-all"
                >
                  Отменить
                </button>
              )}
              <button
                onClick={onStartEdit}
                className="w-full px-3 py-2 bg-blue-600 text-white rounded-lg text-xs font-bold hover:bg-blue-700 transition-all"
              >
                Изменить
              </button>
              {isActive && (
                <>
                  <button
                    onClick={() => {
                      setExtendHours(0);
                      setExtendMinutes(0);
                      setShowInlineExtend(!showInlineExtend);
                    }}
                    className="w-full px-3 py-2 bg-emerald-600 text-white rounded-lg text-xs font-bold hover:bg-emerald-700 transition-all"
                  >
                    Продлить
                  </button>
                  {showInlineExtend && (
                    <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 space-y-3 animate-in fade-in zoom-in duration-200">
                      <div className="text-xs font-semibold text-gray-700 mb-2">Продлить на:</div>
                      <div className="flex items-center justify-center gap-4">
                        <div className="flex flex-col items-center">
                          <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">Часы</label>
                          <div className="bg-white border border-gray-200 rounded-lg p-2 flex flex-col items-center gap-1">
                            <button
                              onClick={() => { if (extendHours < 24) setExtendHours(prev => prev + 1); }}
                              disabled={extendHours >= 24}
                              className="w-6 h-6 flex items-center justify-center rounded hover:bg-gray-100 transition-all disabled:opacity-30 disabled:cursor-not-allowed"
                            >
                              <svg className="w-3.5 h-3.5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 15l7-7 7 7" />
                              </svg>
                            </button>
                            <div className="text-xl font-black text-gray-900 min-w-[40px] text-center">
                              {extendHours.toString().padStart(2, '0')}
                            </div>
                            <button
                              onClick={() => { setExtendHours(prev => Math.max(0, prev - 1)); }}
                              disabled={extendHours === 0 && extendMinutes === 0}
                              className="w-6 h-6 flex items-center justify-center rounded hover:bg-gray-100 transition-all disabled:opacity-30 disabled:cursor-not-allowed"
                            >
                              <svg className="w-3.5 h-3.5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 9l-7 7-7-7" />
                              </svg>
                            </button>
                          </div>
                        </div>
                        
                        <div className="text-xl font-black text-gray-400 pt-5">:</div>
                        
                        <div className="flex flex-col items-center">
                          <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">Минуты</label>
                          <div className="bg-white border border-gray-200 rounded-lg p-2 flex flex-col items-center gap-1">
                            <button
                              onClick={() => {
                                let newMins = extendMinutes + 15;
                                if (newMins >= 60) {
                                  if (extendHours < 24) {
                                    setExtendHours(prev => prev + 1);
                                    newMins = newMins - 60;
                                  } else {
                                    newMins = 0;
                                  }
                                }
                                setExtendMinutes(newMins);
                              }}
                              disabled={extendHours >= 24 && extendMinutes >= 45}
                              className="w-6 h-6 flex items-center justify-center rounded hover:bg-gray-100 transition-all disabled:opacity-30 disabled:cursor-not-allowed"
                            >
                              <svg className="w-3.5 h-3.5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 15l7-7 7 7" />
                              </svg>
                            </button>
                            <div className="text-xl font-black text-gray-900 min-w-[40px] text-center">
                              {extendMinutes.toString().padStart(2, '0')}
                            </div>
                            <button
                              onClick={() => {
                                let newMins = extendMinutes - 15;
                                let newHours = extendHours;
                                if (newMins < 0) {
                                  if (newHours > 0) {
                                    newHours = newHours - 1;
                                    newMins = 45;
                                  } else {
                                    newMins = 0;
                                  }
                                }
                                setExtendHours(newHours);
                                setExtendMinutes(newMins);
                              }}
                              disabled={extendHours === 0 && extendMinutes <= 0}
                              className="w-6 h-6 flex items-center justify-center rounded hover:bg-gray-100 transition-all disabled:opacity-30 disabled:cursor-not-allowed"
                            >
                              <svg className="w-3.5 h-3.5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 9l-7 7-7-7" />
                              </svg>
                            </button>
                          </div>
                        </div>
                      </div>
                      <div className="flex gap-2 pt-1">
                        <button
                          onClick={() => {
                            setShowInlineExtend(false);
                            setExtendHours(0);
                            setExtendMinutes(0);
                          }}
                          className="flex-1 px-3 py-1.5 bg-gray-200 text-gray-700 rounded-lg text-xs font-bold hover:bg-gray-300 transition-all"
                        >
                          Отмена
                        </button>
                        <button
                          onClick={() => {
                            if (extendHours === 0 && extendMinutes === 0) return;
                            const periodTo = new Date(currentPeriod.to);
                            const totalExtendMinutes = extendHours * 60 + extendMinutes;
                            const newTo = new Date(periodTo.getTime() + totalExtendMinutes * 60 * 1000);
                            onUpdatePcModePeriod(currentPeriod.id, { to: newTo.toISOString() });
                            setShowInlineExtend(false);
                            setExtendHours(0);
                            setExtendMinutes(0);
                          }}
                          disabled={extendHours === 0 && extendMinutes === 0}
                          className="flex-1 px-3 py-1.5 bg-emerald-600 text-white rounded-lg text-xs font-bold hover:bg-emerald-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          Продлить
                        </button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </>
  );
};

export default PeriodModal;




