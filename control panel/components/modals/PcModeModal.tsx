import React from 'react';
import { PC, PcModePeriod, PcModeType } from '../../types';

interface PcModeModalProps {
  pc: PC;
  pcModePeriods: PcModePeriod[];
  onAddPcModePeriod: (period: Omit<PcModePeriod, 'id' | 'createdAt'>) => void;
  onUpdatePcModePeriod: (id: string, updates: Partial<PcModePeriod>) => void;
  onRemovePcModePeriod: (id: string) => void;
  setShowPcModeModal: (show: boolean) => void;
  setSelectedPcForMode: (id: string | null) => void;
  onToggleStatus: (id: string, field: 'isLocked' | 'isProtected') => void;
  allPcs: PC[];
  
  // States from parent
  newModeType: PcModeType;
  setNewModeType: (type: PcModeType) => void;
  newModeFromDate: string;
  setNewModeFromDate: (date: string) => void;
  newModeFromTime: string;
  setNewModeFromTime: (time: string) => void;
  newModeToDate: string;
  setNewModeToDate: (date: string) => void;
  newModeToTime: string;
  setNewModeToTime: (time: string) => void;
}

const PcModeModal: React.FC<PcModeModalProps> = ({
  pc,
  pcModePeriods,
  onAddPcModePeriod,
  onUpdatePcModePeriod,
  onRemovePcModePeriod,
  setShowPcModeModal,
  setSelectedPcForMode,
  onToggleStatus,
  allPcs,
  newModeType,
  setNewModeType,
  newModeFromDate,
  setNewModeFromDate,
  newModeFromTime,
  setNewModeFromTime,
  newModeToDate,
  setNewModeToDate,
  newModeToTime,
  setNewModeToTime
}) => {
  const handleClose = () => {
    setShowPcModeModal(false);
    setSelectedPcForMode(null);
  };

  const pcPeriods = pcModePeriods.filter(p => p.pcId === pc.id);
  const now = new Date();

  const activePeriods = pcPeriods.filter(p => {
    const from = new Date(p.from);
    const to = new Date(p.to);
    return now.getTime() >= from.getTime() && now.getTime() < to.getTime();
  });

  const futurePeriods = pcPeriods.filter(p => {
    const from = new Date(p.from);
    return now.getTime() < from.getTime();
  });

  const checkPeriodOverlap = (fromDate: Date, toDate: Date): boolean => {
    return pcPeriods.some(period => {
      const periodFrom = new Date(period.from);
      const periodTo = new Date(period.to);
      return fromDate.getTime() < periodTo.getTime() && toDate.getTime() > periodFrom.getTime();
    });
  };

  const handleAddPeriod = () => {
    const fromDateTime = new Date(`${newModeFromDate}T${newModeFromTime}`);
    const toDateTime = new Date(`${newModeToDate}T${newModeToTime}`);

    if (toDateTime <= fromDateTime) {
      alert('Дата окончания должна быть позже даты начала');
      return;
    }

    if (checkPeriodOverlap(fromDateTime, toDateTime)) {
      alert('Период пересекается с уже заданным режимом');
      return;
    }

    onAddPcModePeriod({
      pcId: pc.id,
      type: newModeType,
      from: fromDateTime.toISOString(),
      to: toDateTime.toISOString()
    });

    const resetNow = new Date();
    setNewModeFromDate(resetNow.toISOString().split('T')[0]);
    setNewModeFromTime(`${resetNow.getHours().toString().padStart(2, '0')}:${resetNow.getMinutes().toString().padStart(2, '0')}`);
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    setNewModeToDate(tomorrow.toISOString().split('T')[0]);
    setNewModeToTime('23:59');
  };

  const formatDateTime = (isoString: string) => {
    const date = new Date(isoString);
    const dateStr = date.toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric' });
    const timeStr = date.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
    return `${dateStr} ${timeStr}`;
  };

  return (
    <div 
      className="fixed inset-0 z-[500] pointer-events-none"
    >
      <div 
        className="fixed right-0 top-0 bottom-0 w-[500px] bg-white shadow-2xl border-l border-gray-200 flex flex-col pointer-events-auto"
      >
        <div className="px-4 py-3 border-b border-gray-100 flex-shrink-0 flex items-center justify-between bg-gray-50">
          <h2 className="text-base font-black text-gray-900">Режим ПК - {pc.name}</h2>
          <button
            onClick={handleClose}
            className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-gray-200 text-gray-400 hover:text-gray-600 transition-colors"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
          <div className="bg-gray-50/50 rounded-lg p-3 space-y-2.5 border border-gray-100">
            <h3 className="text-sm font-bold text-gray-900">Новый период</h3>
            
            <div>
              <label className="block text-[10px] font-semibold text-gray-600 mb-1">Тип режима</label>
              <div className="flex gap-1.5">
                <button
                  onClick={() => setNewModeType('maintenance')}
                  className={`flex-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-all ${
                    newModeType === 'maintenance'
                      ? 'bg-amber-600 text-white shadow-sm'
                      : 'bg-white text-gray-700 border border-gray-200 hover:border-amber-300'
                  }`}
                >
                  Обслуживание
                </button>
                <button
                  onClick={() => setNewModeType('reserve')}
                  className={`flex-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-all ${
                    newModeType === 'reserve'
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'bg-white text-gray-700 border border-gray-200 hover:border-blue-300'
                  }`}
                >
                  Резерв
                </button>
              </div>
            </div>
            
            <div>
              <label className="block text-[10px] font-semibold text-gray-600 mb-1">С:</label>
              <div className="grid grid-cols-2 gap-1.5">
                <input
                  type="date"
                  value={newModeFromDate}
                  onChange={(e) => setNewModeFromDate(e.target.value)}
                  className="w-full px-2 py-1.5 bg-white border border-gray-200 rounded-lg text-xs font-medium text-gray-900 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                />
                <input
                  type="time"
                  value={newModeFromTime}
                  onChange={(e) => setNewModeFromTime(e.target.value)}
                  className="w-full px-2 py-1.5 bg-white border border-gray-200 rounded-lg text-xs font-medium text-gray-900 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                />
              </div>
            </div>
            
            <div>
              <label className="block text-[10px] font-semibold text-gray-600 mb-1">По:</label>
              <div className="grid grid-cols-2 gap-1.5">
                <input
                  type="date"
                  value={newModeToDate}
                  onChange={(e) => setNewModeToDate(e.target.value)}
                  className="w-full px-2 py-1.5 bg-white border border-gray-200 rounded-lg text-xs font-medium text-gray-900 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                />
                <input
                  type="time"
                  value={newModeToTime}
                  onChange={(e) => setNewModeToTime(e.target.value)}
                  className="w-full px-2 py-1.5 bg-white border border-gray-200 rounded-lg text-xs font-medium text-gray-900 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                />
              </div>
            </div>
            
            <button
              onClick={handleAddPeriod}
              className="w-full py-2 bg-gray-900 text-white rounded-lg text-xs font-black hover:bg-black transition-all shadow-sm"
            >
              Добавить период
            </button>
          </div>
          
          {(activePeriods.length > 0 || futurePeriods.length > 0) && (
            <div className="space-y-3">
              {activePeriods.length > 0 && (
                <div>
                  <h3 className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1.5">Активный режим</h3>
                  <div className="space-y-1.5">
                    {activePeriods.map(period => (
                      <div key={period.id} className={`flex items-center justify-between p-2 rounded-lg border ${period.type === 'maintenance' ? 'bg-amber-50 border-amber-100' : 'bg-blue-50 border-blue-100'}`}>
                        <div className="flex flex-col min-w-0 flex-1">
                          <span className={`text-[10px] font-black uppercase ${period.type === 'maintenance' ? 'text-amber-600' : 'text-blue-600'}`}>
                            {period.type === 'maintenance' ? 'Обслуживание' : 'Резерв'}
                          </span>
                          <span className="text-[11px] font-bold text-gray-900 truncate">
                            {formatDateTime(period.from)} — {formatDateTime(period.to)}
                          </span>
                        </div>
                        <button 
                          onClick={() => onRemovePcModePeriod(period.id)}
                          className="w-7 h-7 flex items-center justify-center rounded-lg bg-white/50 text-red-500 hover:bg-red-500 hover:text-white transition-all shrink-0 ml-2"
                        >
                          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12" />
                          </svg>
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              
              {futurePeriods.length > 0 && (
                <div>
                  <h3 className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1.5">Запланированные</h3>
                  <div className="space-y-1.5">
                    {futurePeriods.map(period => (
                      <div key={period.id} className="flex items-center justify-between p-2 rounded-lg bg-gray-50 border border-gray-100">
                        <div className="flex flex-col min-w-0 flex-1">
                          <span className={`text-[10px] font-black uppercase ${period.type === 'maintenance' ? 'text-amber-500' : 'text-blue-500'}`}>
                            {period.type === 'maintenance' ? 'Обслуживание' : 'Резерв'}
                          </span>
                          <span className="text-[11px] font-bold text-gray-700 truncate">
                            {formatDateTime(period.from)} — {formatDateTime(period.to)}
                          </span>
                        </div>
                        <button 
                          onClick={() => onRemovePcModePeriod(period.id)}
                          className="w-7 h-7 flex items-center justify-center rounded-lg bg-white text-red-500 hover:bg-red-500 hover:text-white transition-all shrink-0 ml-2"
                        >
                          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12" />
                          </svg>
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default PcModeModal;

