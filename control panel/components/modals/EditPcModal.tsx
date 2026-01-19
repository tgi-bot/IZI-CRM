import React from 'react';
import { PC, ZoneType } from '../../types';

interface EditPcModalProps {
  isOpen: boolean;
  onClose: () => void;
  editingPc: PC | null;
  editPcName: string;
  setEditPcName: (name: string) => void;
  editPcZone: ZoneType;
  setEditPcZone: (zone: ZoneType) => void;
  onUpdatePc: (pcId: string, updates: Partial<PC>) => void;
  zones: { name: ZoneType; label: string }[];
}

const EditPcModal: React.FC<EditPcModalProps> = ({
  isOpen,
  onClose,
  editingPc,
  editPcName,
  setEditPcName,
  editPcZone,
  setEditPcZone,
  onUpdatePc,
  zones
}) => {
  if (!isOpen || !editingPc) return null;

  return (
    <div 
      className="fixed inset-0 z-[500] flex items-center justify-center bg-black/60 backdrop-blur-md p-4 animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div 
        className="bg-white w-full max-w-md rounded-2xl shadow-2xl overflow-hidden flex flex-col scale-in-center"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-gray-100 flex-shrink-0 flex items-center justify-between">
          <h2 className="text-xl font-black text-gray-900">Редактировать ПК</h2>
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
            <label className="block text-xs font-semibold text-gray-600 mb-1.5">Номер ПК</label>
            <input
              type="text"
              value={editPcName}
              onChange={(e) => setEditPcName(e.target.value)}
              maxLength={3}
              className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg text-[13px] font-medium text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Например: V14"
            />
          </div>
          
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1.5">Зона</label>
            <div className="grid grid-cols-3 gap-2">
              {zones.map(zone => (
                <button
                  key={zone.name}
                  onClick={() => setEditPcZone(zone.name)}
                  className={`px-3 py-2 rounded-lg text-xs font-bold transition-all ${
                    editPcZone === zone.name
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'bg-white text-gray-700 border border-gray-200 hover:border-blue-300'
                  }`}
                >
                  {zone.label}
                </button>
              ))}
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
            onClick={() => {
              const nameToSave = editPcName.trim();
              if (!nameToSave) {
                alert('Номер ПК не может быть пустым');
                return;
              }
              onUpdatePc(editingPc.id, {
                name: nameToSave,
                zone: editPcZone
              });
              onClose();
            }}
            className="flex-1 px-4 py-3 bg-blue-600 text-white rounded-xl text-[14px] font-black hover:bg-blue-700 transition-all"
          >
            Сохранить
          </button>
        </div>
      </div>
    </div>
  );
};

export default EditPcModal;




