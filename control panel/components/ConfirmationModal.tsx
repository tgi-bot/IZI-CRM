import React from 'react';

interface ConfirmationModalProps {
  title: string;
  message: string;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
  isDestructive?: boolean;
  isLoading?: boolean;
  pcName?: string;
  buttonPosition?: { x: number; y: number };
}

const ConfirmationModal: React.FC<ConfirmationModalProps> = ({ 
  title, 
  message, 
  confirmLabel, 
  onConfirm, 
  onCancel, 
  isDestructive, 
  isLoading = false, 
  pcName, 
  buttonPosition 
}) => {
  // Вычисляем позицию окна относительно кнопки
  const getModalStyle = (): React.CSSProperties => {
    if (buttonPosition) {
      const modalWidth = 320;
      const offsetX = modalWidth / 2;
      const offsetY = 12; // Отступ от кнопки
      
      let left = buttonPosition.x - offsetX;
      let top = buttonPosition.y + offsetY;
      
      // Проверяем границы экрана
      if (left < 16) left = 16;
      if (left + modalWidth > window.innerWidth - 16) {
        left = window.innerWidth - modalWidth - 16;
      }
      if (top + 200 > window.innerHeight - 16) {
        // Если не помещается снизу, показываем сверху
        top = buttonPosition.y - 200 - offsetY;
      }
      
      return {
        position: 'fixed',
        left: `${left}px`,
        top: `${top}px`,
        width: `${modalWidth}px`,
        zIndex: 500
      };
    }
    
    return {};
  };

  const isPositioned = !!buttonPosition;

  return (
    <>
      {/* Затемнение фона (только если не позиционировано у кнопки) */}
      {!isPositioned && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[450] animate-in fade-in duration-200" onClick={onCancel} />
      )}
      
      {/* Контент модального окна */}
      <div 
        style={getModalStyle()}
        className={`${!isPositioned ? 'fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[360px] z-[500]' : ''} bg-white rounded-[24px] shadow-2xl border border-gray-100 overflow-hidden animate-in zoom-in-95 duration-200`}
      >
        <div className="p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${isDestructive ? 'bg-red-50 text-red-500' : 'bg-blue-50 text-blue-500'}`}>
              {isDestructive ? (
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
              ) : (
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              )}
            </div>
            <div>
              <h3 className="text-lg font-black text-gray-900">{title}</h3>
              {pcName && <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">{pcName}</p>}
            </div>
          </div>
          
          <p className="text-sm text-gray-600 leading-relaxed mb-6">
            {message}
          </p>
          
          <div className="flex gap-3">
            <button
              onClick={onCancel}
              disabled={isLoading}
              className="flex-1 px-4 py-3 bg-gray-50 text-gray-700 rounded-xl text-sm font-bold hover:bg-gray-100 transition-all disabled:opacity-50"
            >
              Отмена
            </button>
            <button
              onClick={onConfirm}
              disabled={isLoading}
              className={`flex-1 px-4 py-3 text-white rounded-xl text-sm font-black transition-all flex items-center justify-center gap-2 ${isDestructive ? 'bg-red-500 hover:bg-red-600 shadow-lg shadow-red-100' : 'bg-black hover:bg-gray-800 shadow-lg shadow-gray-200'}`}
            >
              {isLoading && (
                <svg className="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
              )}
              {confirmLabel}
            </button>
          </div>
        </div>
      </div>
    </>
  );
};

export default ConfirmationModal;

