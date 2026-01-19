import React from 'react';

interface MinPerMinuteModalProps {
  isOpen: boolean;
  onClose: () => void;
  value: number;
  setValue: React.Dispatch<React.SetStateAction<number>>;
  onSave: (value: number) => void;
}

const MinPerMinuteModal: React.FC<MinPerMinuteModalProps> = ({
  isOpen,
  onClose,
  value,
  setValue,
  onSave
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[600] flex items-center justify-center bg-black/70 backdrop-blur-md p-4 animate-in fade-in duration-200" onClick={onClose}>
      <div className="bg-white w-full max-w-md rounded-[32px] shadow-2xl overflow-hidden scale-in-center" onClick={(e) => e.stopPropagation()}>
        <div className="px-8 py-6 border-b border-gray-100 flex items-center justify-between">
          <h2 className="text-xl font-black text-gray-900">Минимальное время поминутного тарифа</h2>
          <button
            onClick={onClose}
            className="w-10 h-10 flex items-center justify-center text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-xl transition-all"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        
        <div className="px-8 py-6">
          <div className="flex items-center justify-center gap-4 mb-6">
            <button
              onClick={() => setValue(prev => Math.max(1, prev - 1))}
              className="w-12 h-12 flex items-center justify-center rounded-xl bg-gray-100 hover:bg-gray-200 transition-all"
            >
              <svg className="w-6 h-6 text-gray-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
              </svg>
            </button>
            <div className="text-4xl font-black text-gray-900 min-w-[80px] text-center">
              {value}
            </div>
            <button
              onClick={() => setValue(prev => prev + 1)}
              className="w-12 h-12 flex items-center justify-center rounded-xl bg-gray-100 hover:bg-gray-200 transition-all"
            >
              <svg className="w-6 h-6 text-gray-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 15l7-7 7 7" />
              </svg>
            </button>
          </div>
          
          <p className="text-xs text-gray-500 text-center mb-6">
            Минимум: 1 минута
          </p>
          
          <div className="flex gap-3">
            <button
              onClick={() => onSave(value)}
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
  );
};

export default MinPerMinuteModal;




