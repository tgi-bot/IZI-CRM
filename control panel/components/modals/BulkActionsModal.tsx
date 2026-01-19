import React, { useState, useMemo } from 'react';
import { PC, PcModeType } from '../../types';

interface BulkActionsModalProps {
  isOpen: boolean;
  onClose: () => void;
  pcs: PC[];
  selectedPcIds: Set<string>;
  onSelectAll: () => void;
  onDeselectAll: () => void;
  onTogglePc: (pcId: string) => void;
  onBulkAction: (action: string, pcIds: string[], params?: any) => void;
  getPcOnlineStatus: (pcId: string, pcNumber: number) => { isOnline: boolean; isRebooting: boolean };
  protectionDisableMaintenanceMinutes: number;
}

const BulkActionsModal: React.FC<BulkActionsModalProps> = ({
  isOpen,
  onClose,
  pcs,
  selectedPcIds,
  onSelectAll,
  onDeselectAll,
  onTogglePc,
  onBulkAction,
  getPcOnlineStatus,
  protectionDisableMaintenanceMinutes
}) => {
  const [actionType, setActionType] = useState<string>('');
  const [modeType, setModeType] = useState<PcModeType>('maintenance');
  const [modeHours, setModeHours] = useState(2);
  const [modeMinutes, setModeMinutes] = useState(0);
  const [modeFromDate, setModeFromDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [modeFromTime, setModeFromTime] = useState(() => {
    const now = new Date();
    return `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
  });
  const [modeToDate, setModeToDate] = useState(() => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return tomorrow.toISOString().split('T')[0];
  });
  const [modeToTime, setModeToTime] = useState('23:59');

  const selectedPcs = useMemo(() => {
    return pcs.filter(pc => selectedPcIds.has(pc.id));
  }, [pcs, selectedPcIds]);

  // Проверяем статусы выбранных ПК
  const selectedPcsStatuses = useMemo(() => {
    const statuses = {
      online: [] as PC[],
      offline: [] as PC[],
      protected: [] as PC[],
      unprotected: [] as PC[]
    };
    if (selectedPcs.length === 0) return statuses;
    selectedPcs.forEach(pc => {
      const pcNumber = pcs.findIndex(p => p.id === pc.id) + 1;
      const { isOnline } = getPcOnlineStatus(pc.id, pcNumber > 0 ? pcNumber : 1);
      if (isOnline) {
        statuses.online.push(pc);
      } else {
        statuses.offline.push(pc);
      }
      if (pc.isProtected) {
        statuses.protected.push(pc);
      } else {
        statuses.unprotected.push(pc);
      }
    });
    return statuses;
  }, [selectedPcs, pcs, getPcOnlineStatus]);

  const canPerformAction = useMemo(() => {
    if (selectedPcs.length === 0) return false;
    
    switch (actionType) {
      case 'mode':
        // Для режима нельзя выбирать отключенные ПК
        if (selectedPcsStatuses.offline.length > 0) return false;
        return modeFromDate && modeFromTime && modeToDate && modeToTime;
      case 'turnOn':
        // Включение доступно только если выбраны выключенные ПК
        return selectedPcsStatuses.offline.length > 0 && selectedPcsStatuses.online.length === 0;
      case 'turnOff':
        // Выключение доступно только если выбраны включенные ПК
        return selectedPcsStatuses.online.length > 0 && selectedPcsStatuses.offline.length === 0;
      case 'reboot':
      case 'archive':
        return true;
      case 'disableProtection':
        // Отключение защиты доступно только если выбраны ПК с включенной защитой
        return selectedPcsStatuses.protected.length > 0 && selectedPcsStatuses.unprotected.length === 0;
      case 'enableProtection':
        // Включение защиты доступно только если выбраны ПК с отключенной защитой
        return selectedPcsStatuses.unprotected.length > 0 && selectedPcsStatuses.protected.length === 0;
      default:
        return false;
    }
  }, [actionType, selectedPcs.length, selectedPcsStatuses, modeFromDate, modeFromTime, modeToDate, modeToTime]);

  const handleSubmit = () => {
    if (!canPerformAction) return;
    
    const pcIds = Array.from(selectedPcIds);
    
    switch (actionType) {
      case 'mode':
        const fromDateTime = new Date(`${modeFromDate}T${modeFromTime}`);
        const toDateTime = new Date(`${modeToDate}T${modeToTime}`);
        onBulkAction('mode', pcIds, {
          type: modeType,
          from: fromDateTime.toISOString(),
          to: toDateTime.toISOString()
        });
        break;
      case 'reboot':
      case 'turnOn':
      case 'turnOff':
      case 'archive':
        onBulkAction(actionType, pcIds);
        break;
      case 'disableProtection':
        // При отключении защиты создаем период обслуживания для каждого ПК
        const now = new Date();
        const maintenanceEnd = new Date(now.getTime() + protectionDisableMaintenanceMinutes * 60 * 1000);
        onBulkAction(actionType, pcIds, {
          maintenanceFrom: now.toISOString(),
          maintenanceTo: maintenanceEnd.toISOString()
        });
        break;
      case 'enableProtection':
        onBulkAction(actionType, pcIds);
        break;
    }
    
    // Сброс формы
    setActionType('');
    onClose();
  };

  if (!isOpen) return null;

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] pointer-events-none">
      <div 
        className="fixed right-0 top-0 bottom-0 w-[500px] bg-white shadow-2xl border-l border-gray-200 flex flex-col pointer-events-auto"
        onMouseDown={(e) => e.stopPropagation()}
        onMouseUp={(e) => e.stopPropagation()}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-3 border-b border-gray-200 flex items-center justify-between bg-gray-50">
          <div>
            <h2 className="text-lg font-black text-gray-900">Массовые действия</h2>
            <p className="text-xs text-gray-500 mt-0.5">Выбрано: {selectedPcs.length}</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4">
          {/* Выбор действия */}
          <div className="mb-4">
            <label className="block text-xs font-bold text-gray-700 mb-2">Выберите действие</label>
            <div className="grid grid-cols-1 gap-2">
              <button
                onClick={() => setActionType('mode')}
                disabled={selectedPcsStatuses.offline.length > 0}
                className={`px-3 py-2 rounded-lg border transition-all text-left ${
                  selectedPcsStatuses.offline.length > 0
                    ? 'border-gray-200 bg-gray-100 text-gray-400 cursor-not-allowed opacity-50'
                    : actionType === 'mode' 
                    ? 'border-blue-500 bg-blue-50' 
                    : 'border-gray-200 hover:border-gray-300'
                }`}
                title={selectedPcsStatuses.offline.length > 0 ? 'Нельзя выбрать режим для отключенных ПК' : ''}
              >
                <div className="font-bold text-xs">Режим ПК</div>
                <div className="text-[10px] text-gray-500 mt-0.5">Обслуживание / Резерв</div>
              </button>
              
              <button
                onClick={() => setActionType('reboot')}
                className={`px-3 py-2 rounded-lg border transition-all text-left ${
                  actionType === 'reboot' 
                    ? 'border-blue-500 bg-blue-50' 
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <div className="font-bold text-xs text-gray-900">Перезагрузка</div>
              </button>
              
              <button
                onClick={() => setActionType('turnOn')}
                disabled={selectedPcsStatuses.online.length > 0 || selectedPcs.length === 0}
                className={`px-3 py-2 rounded-lg border transition-all text-left ${
                  selectedPcsStatuses.online.length > 0 || selectedPcs.length === 0
                    ? 'border-gray-200 bg-gray-100 text-gray-400 cursor-not-allowed opacity-50'
                    : actionType === 'turnOn' 
                    ? 'border-blue-500 bg-blue-50' 
                    : 'border-gray-200 hover:border-gray-300'
                }`}
                title={selectedPcsStatuses.online.length > 0 ? 'Нельзя включить уже включенные ПК' : ''}
              >
                <div className="font-bold text-xs">Включение</div>
              </button>
              
              <button
                onClick={() => setActionType('turnOff')}
                disabled={selectedPcsStatuses.offline.length > 0 || selectedPcs.length === 0}
                className={`px-3 py-2 rounded-lg border transition-all text-left ${
                  selectedPcsStatuses.offline.length > 0 || selectedPcs.length === 0
                    ? 'border-gray-200 bg-gray-100 text-gray-400 cursor-not-allowed opacity-50'
                    : actionType === 'turnOff' 
                    ? 'border-blue-500 bg-blue-50' 
                    : 'border-gray-200 hover:border-gray-300'
                }`}
                title={selectedPcsStatuses.offline.length > 0 ? 'Нельзя выключить уже выключенные ПК' : ''}
              >
                <div className="font-bold text-xs">Выключение</div>
              </button>
              
              <button
                onClick={() => setActionType('disableProtection')}
                disabled={selectedPcsStatuses.unprotected.length > 0 || selectedPcs.length === 0}
                className={`px-3 py-2 rounded-lg border transition-all text-left ${
                  selectedPcsStatuses.unprotected.length > 0 || selectedPcs.length === 0
                    ? 'border-gray-200 bg-gray-100 text-gray-400 cursor-not-allowed opacity-50'
                    : actionType === 'disableProtection' 
                    ? 'border-blue-500 bg-blue-50' 
                    : 'border-gray-200 hover:border-gray-300'
                }`}
                title={selectedPcsStatuses.unprotected.length > 0 ? 'Нельзя отключить защиту на ПК с уже отключенной защитой' : ''}
              >
                <div className="font-bold text-xs">Отключить защиту</div>
              </button>
              
              <button
                onClick={() => setActionType('enableProtection')}
                disabled={selectedPcsStatuses.protected.length > 0 || selectedPcs.length === 0}
                className={`px-3 py-2 rounded-lg border transition-all text-left ${
                  selectedPcsStatuses.protected.length > 0 || selectedPcs.length === 0
                    ? 'border-gray-200 bg-gray-100 text-gray-400 cursor-not-allowed opacity-50'
                    : actionType === 'enableProtection' 
                    ? 'border-blue-500 bg-blue-50' 
                    : 'border-gray-200 hover:border-gray-300'
                }`}
                title={selectedPcsStatuses.protected.length > 0 ? 'Нельзя включить защиту на ПК с уже включенной защитой' : ''}
              >
                <div className="font-bold text-xs">Включить защиту</div>
              </button>
              
              <button
                onClick={() => setActionType('archive')}
                className={`px-3 py-2 rounded-lg border transition-all text-left ${
                  actionType === 'archive' 
                    ? 'border-blue-500 bg-blue-50' 
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <div className="font-bold text-xs text-gray-900">Архив</div>
              </button>
            </div>
          </div>

          {/* Параметры для режима ПК */}
          {actionType === 'mode' && (
            <div className="mb-4 p-3 bg-gray-50 rounded-lg border border-gray-200">
              <div className="mb-3">
                <label className="block text-xs font-bold text-gray-700 mb-2">Тип режима</label>
                <div className="flex gap-2">
                  <button
                    onClick={() => setModeType('maintenance')}
                    className={`px-3 py-1.5 rounded-lg font-bold text-xs transition-all ${
                      modeType === 'maintenance'
                        ? 'bg-amber-500 text-white'
                        : 'bg-white text-gray-700 border border-gray-200 hover:bg-gray-50'
                    }`}
                  >
                    Обслуживание
                  </button>
                  <button
                    onClick={() => setModeType('reserve')}
                    className={`px-3 py-1.5 rounded-lg font-bold text-xs transition-all ${
                      modeType === 'reserve'
                        ? 'bg-blue-500 text-white'
                        : 'bg-white text-gray-700 border border-gray-200 hover:bg-gray-50'
                    }`}
                  >
                    Резерв
                  </button>
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-2 mb-2">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Дата начала</label>
                  <input
                    type="date"
                    value={modeFromDate}
                    onChange={(e) => setModeFromDate(e.target.value)}
                    className="w-full px-2 py-1.5 bg-white border border-gray-200 rounded-lg text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Время начала</label>
                  <input
                    type="time"
                    value={modeFromTime}
                    onChange={(e) => setModeFromTime(e.target.value)}
                    className="w-full px-2 py-1.5 bg-white border border-gray-200 rounded-lg text-xs"
                  />
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Дата окончания</label>
                  <input
                    type="date"
                    value={modeToDate}
                    onChange={(e) => setModeToDate(e.target.value)}
                    className="w-full px-2 py-1.5 bg-white border border-gray-200 rounded-lg text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Время окончания</label>
                  <input
                    type="time"
                    value={modeToTime}
                    onChange={(e) => setModeToTime(e.target.value)}
                    className="w-full px-2 py-1.5 bg-white border border-gray-200 rounded-lg text-xs"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Список выбранных ПК */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-xs font-bold text-gray-700">Выбранные ПК ({selectedPcs.length})</label>
              <div className="flex gap-2">
                <button
                  onClick={onSelectAll}
                  className="text-[10px] text-blue-600 hover:text-blue-800 font-medium"
                >
                  Все
                </button>
                <span className="text-gray-300">|</span>
                <button
                  onClick={onDeselectAll}
                  className="text-[10px] text-blue-600 hover:text-blue-800 font-medium"
                >
                  Снять
                </button>
              </div>
            </div>
            <div className="max-h-32 overflow-y-auto border border-gray-200 rounded-lg">
              {selectedPcs.length === 0 ? (
                <div className="px-4 py-8 text-center text-sm text-gray-400">
                  Нет выбранных ПК
                </div>
              ) : (
                selectedPcs.map(pc => {
                  const pcNumber = pcs.findIndex(p => p.id === pc.id) + 1;
                  const { isOnline, isRebooting } = getPcOnlineStatus(pc.id, pcNumber > 0 ? pcNumber : 1);
                  return (
                    <div key={pc.id} className="px-3 py-1.5 border-b border-gray-100 last:border-b-0 flex items-center gap-2 hover:bg-gray-50">
                      <input
                        type="checkbox"
                        checked={true}
                        onChange={() => onTogglePc(pc.id)}
                        className="w-3.5 h-3.5 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="font-bold text-xs text-gray-900 truncate">{pc.name}</div>
                        <div className="text-[10px] text-gray-500 truncate">{pc.zone}</div>
                      </div>
                      <div className="text-[10px] text-gray-400 shrink-0">
                        {isRebooting ? 'Перезагрузка' : !isOnline ? 'Отключен' : 'Онлайн'}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-4 py-3 border-t border-gray-200 flex items-center justify-end gap-2 bg-gray-50">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg text-xs font-bold hover:bg-gray-200 transition-all"
          >
            Отмена
          </button>
          <button
            onClick={handleSubmit}
            disabled={!canPerformAction}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${
              canPerformAction
                ? 'bg-black text-white hover:bg-gray-800'
                : 'bg-gray-200 text-gray-400 cursor-not-allowed'
            }`}
          >
            Применить
          </button>
        </div>
      </div>
    </div>
  );
};

export default BulkActionsModal;

