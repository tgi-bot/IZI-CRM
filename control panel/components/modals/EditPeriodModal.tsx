import React from 'react';
import { PcModePeriod, PcModeType } from '../../types';

interface EditPeriodModalProps {
  isOpen: boolean;
  onClose: () => void;
  period: PcModePeriod;
  pcModePeriods: PcModePeriod[];
  onUpdatePcModePeriod: (id: string, updates: Partial<PcModePeriod>) => void;
  
  // Edit states from parent
  editPeriodType: PcModeType;
  setEditPeriodType: (type: PcModeType) => void;
  editPeriodFromDate: string;
  setEditPeriodFromDate: (date: string) => void;
  editPeriodFromTime: string;
  setEditPeriodFromTime: (time: string) => void;
  editPeriodToDate: string;
  setEditPeriodToDate: (date: string) => void;
  editPeriodToTime: string;
  setEditPeriodToTime: (time: string) => void;
}

const EditPeriodModal: React.FC<EditPeriodModalProps> = ({
  isOpen,
  onClose,
  period,
  pcModePeriods,
  onUpdatePcModePeriod,
  editPeriodType,
  setEditPeriodType,
  editPeriodFromDate,
  setEditPeriodFromDate,
  editPeriodFromTime,
  setEditPeriodFromTime,
  editPeriodToDate,
  setEditPeriodToDate,
  editPeriodToTime,
  setEditPeriodToTime
}) => {
  if (!isOpen) return null;

  const pcPeriods = pcModePeriods.filter(p => p.pcId === period.pcId);

  const checkPeriodOverlap = (fromDate: Date, toDate: Date): boolean => {
    return pcPeriods.some(p => {
      if (p.id === period.id) return false;
      const pFrom = new Date(p.from);
      const pTo = new Date(p.to);
      return fromDate.getTime() < pTo.getTime() && toDate.getTime() > pFrom.getTime();
    });
  };

  const handleSaveEdit = () => {
    const fromDateTime = new Date(`${editPeriodFromDate}T${editPeriodFromTime}`);
    const toDateTime = new Date(`${editPeriodToDate}T${editPeriodToTime}`);

    if (toDateTime <= fromDateTime) {
      alert('Дата окончания должна быть позже даты начала');
      return;
    }

    if (checkPeriodOverlap(fromDateTime, toDateTime)) {
      alert('Период пересекается с уже заданным режимом');
      return;
    }

    onUpdatePcModePeriod(period.id, {
      type: editPeriodType,
      from: fromDateTime.toISOString(),
      to: toDateTime.toISOString()
    });

    onClose();
  };

  return (
    <div 
      className="fixed inset-0 z-[500] flex items-center justify-center bg-black/60 backdrop-blur-md p-4 animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div 
        className="bg-white w-full max-w-xl rounded-2xl shadow-2xl overflow-hidden flex flex-col scale-in-center max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-gray-100 flex-shrink-0 flex items-center justify-between">
          <h2 className="text-xl font-black text-gray-900">Изменить период</h2>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1.5">Тип режима</label>
            <div className="flex gap-2">
              <button
                onClick={() => setEditPeriodType('maintenance')}
                className={`flex-1 px-3 py-2 rounded-lg text-xs font-bold transition-all ${
                  editPeriodType === 'maintenance'
                    ? 'bg-amber-600 text-white shadow-sm'
                    : 'bg-white text-gray-700 border border-gray-200 hover:border-amber-300'
                }`}
              >
                Обслуживание
              </button>
              <button
                onClick={() => setEditPeriodType('reserve')}
                className={`flex-1 px-3 py-2 rounded-lg text-xs font-bold transition-all ${
                  editPeriodType === 'reserve'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'bg-white text-gray-700 border border-gray-200 hover:border-blue-300'
                }`}
              >
                Резерв
              </button>
            </div>
          </div>
          
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1.5">С:</label>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="date"
                value={editPeriodFromDate}
                onChange={(e) => setEditPeriodFromDate(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg text-[13px] font-medium text-gray-900 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent"
              />
              <input
                type="time"
                value={editPeriodFromTime}
                onChange={(e) => setEditPeriodFromTime(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg text-[13px] font-medium text-gray-900 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent"
              />
            </div>
          </div>
          
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1.5">По:</label>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="date"
                value={editPeriodToDate}
                onChange={(e) => setEditPeriodToDate(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg text-[13px] font-medium text-gray-900 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent"
              />
              <input
                type="time"
                value={editPeriodToTime}
                onChange={(e) => setEditPeriodToTime(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg text-[13px] font-medium text-gray-900 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent"
              />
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
            onClick={handleSaveEdit}
            className="flex-1 px-4 py-3 bg-blue-600 text-white rounded-xl text-[14px] font-black hover:bg-blue-700 transition-all"
          >
            Сохранить
          </button>
        </div>
      </div>
    </div>
  );
};

export default EditPeriodModal;




