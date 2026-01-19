import React from 'react';

interface SettingsTabProps {
  horizonMinutes: number;
  freeStatusThresholdMinutes: number;
  setFreeStatusHours: (h: number) => void;
  setFreeStatusMins: (m: number) => void;
  setShowFreeStatusModal: (show: boolean) => void;
  protectionDisableMaintenanceMinutes: number;
  setProtectionDisableHours: (h: number) => void;
  setProtectionDisableMins: (m: number) => void;
  setShowProtectionDisableModal: (show: boolean) => void;
}

const SettingsTab: React.FC<SettingsTabProps> = ({
  horizonMinutes,
  freeStatusThresholdMinutes,
  setFreeStatusHours,
  setFreeStatusMins,
  setShowFreeStatusModal,
  protectionDisableMaintenanceMinutes,
  setProtectionDisableHours,
  setProtectionDisableMins,
  setShowProtectionDisableModal
}) => {
  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-auto bg-gray-50">
      <div className="max-w-2xl mx-auto w-full p-8">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-8">
          <h2 className="text-2xl font-black text-gray-900 mb-2">Настройки</h2>
          <p className="text-sm text-gray-500 mb-8">Управление параметрами системы</p>
          
          <div className="space-y-6">
            <div className="border-b border-gray-100 pb-6">
              <h3 className="text-lg font-bold text-gray-900 mb-4">Статус "Свободен на"</h3>
              <p className="text-sm text-gray-600 mb-4">Установите порог времени до следующей брони, при котором будет показываться статус "Свободен на" с обратным отсчетом</p>
              <button 
                onClick={() => {
                  setFreeStatusHours(Math.floor(freeStatusThresholdMinutes / 60));
                  setFreeStatusMins(freeStatusThresholdMinutes % 60);
                  setShowFreeStatusModal(true);
                }}
                className="px-6 py-3 bg-gray-50 text-gray-700 border border-gray-200 rounded-xl text-[14px] font-bold hover:bg-gray-100 transition-all shadow-sm"
              >
                Порог: {Math.floor(freeStatusThresholdMinutes / 60)}ч{freeStatusThresholdMinutes % 60 > 0 ? ` ${freeStatusThresholdMinutes % 60}мин` : ''}
              </button>
            </div>
            
            <div className="border-b border-gray-100 pb-6">
              <h3 className="text-lg font-bold text-gray-900 mb-4">Обслуживание при отключении защиты</h3>
              <p className="text-sm text-gray-600 mb-4">Установите длительность периода обслуживания, который будет создаваться автоматически при отключении защиты ПК</p>
              <button 
                onClick={() => {
                  const hours = Math.floor(protectionDisableMaintenanceMinutes / 60);
                  const mins = protectionDisableMaintenanceMinutes % 60;
                  setProtectionDisableHours(hours);
                  setProtectionDisableMins(mins);
                  setShowProtectionDisableModal(true);
                }}
                className="px-6 py-3 bg-gray-50 text-gray-700 border border-gray-200 rounded-xl text-[14px] font-bold hover:bg-gray-100 transition-all shadow-sm"
              >
                Длительность: {Math.floor(protectionDisableMaintenanceMinutes / 60)}ч{protectionDisableMaintenanceMinutes % 60 > 0 ? ` ${protectionDisableMaintenanceMinutes % 60}мин` : ''}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SettingsTab;

