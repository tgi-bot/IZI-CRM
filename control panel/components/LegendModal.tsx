import React from 'react';

interface LegendModalProps {
  onClose: () => void;
}

const LegendModal: React.FC<LegendModalProps> = ({ onClose }) => {
  return (
    <div className="fixed inset-0 z-[600] flex items-center justify-center bg-black/70 backdrop-blur-md p-4 animate-in fade-in duration-200" onClick={onClose}>
      <div className="bg-white w-full max-w-2xl rounded-[32px] shadow-2xl overflow-hidden flex flex-col max-h-[90vh] scale-in-center" onClick={(e) => e.stopPropagation()}>
        <div className="px-8 py-6 border-b border-gray-100 flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-black text-gray-900">Легенда карты бронирования</h2>
            <p className="text-sm text-gray-500 mt-1">Статусы сессий и их визуальное представление</p>
          </div>
          <button
            onClick={onClose}
            className="w-10 h-10 flex items-center justify-center text-gray-400 hover:text-black hover:bg-gray-100 rounded-full transition-all"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-8 space-y-8">
          {/* Статусы сессий */}
          <div>
            <h3 className="text-lg font-bold text-gray-900 mb-4">Статусы сессий</h3>
            <div className="space-y-3">
              {/* Текущая сессия */}
              <div className="flex items-start gap-4 p-4 bg-gray-50 rounded-xl border border-gray-200">
                <div className="w-16 h-12 rounded-lg bg-emerald-600 shrink-0"></div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-base font-bold text-gray-900">Текущая сессия</span>
                    <span className="px-2 py-0.5 bg-emerald-100 text-emerald-700 text-xs font-bold rounded">Активна</span>
                  </div>
                  <p className="text-sm text-gray-600 mb-2">Сессия активна в данный момент. Цвет: <span className="font-bold text-emerald-600">зеленый (emerald-600)</span></p>
                  <ul className="text-xs text-gray-500 space-y-1">
                    <li>• Отображает обратный отсчет или прошедшее время (для безлимита)</li>
                    <li>• Самая высокая яркость и контрастность</li>
                    <li>• Визуально доминирует на таймлайне</li>
                  </ul>
                </div>
              </div>

              {/* Будущая сессия */}
              <div className="flex items-start gap-4 p-4 bg-gray-50 rounded-xl border border-gray-200">
                <div className="w-16 h-12 rounded-lg shrink-0" style={{ backgroundColor: '#f59e0b', opacity: 0.65 }}></div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-base font-bold text-gray-900">Будущая сессия</span>
                    <span className="px-2 py-0.5 bg-amber-100 text-amber-700 text-xs font-bold rounded">Запланирована</span>
                  </div>
                  <p className="text-sm text-gray-600 mb-2">Сессия запланирована на будущее. Цвет: <span className="font-bold">оранжевый (amber-500)</span></p>
                  <ul className="text-xs text-gray-500 space-y-1">
                    <li>• Отображает только время начала (без таймера)</li>
                    <li>• Более приглушенный цвет (opacity: 0.65)</li>
                    <li>• Та же высота, что и текущие сессии</li>
                  </ul>
                </div>
              </div>

              {/* Завершенная сессия */}
              <div className="flex items-start gap-4 p-4 bg-gray-50 rounded-xl border border-gray-200">
                <div className="w-16 h-12 rounded-lg shrink-0" style={{ backgroundColor: '#94a3b8', opacity: 0.6 }}></div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-base font-bold text-gray-900">Завершенная сессия</span>
                    <span className="px-2 py-0.5 bg-gray-100 text-gray-700 text-xs font-bold rounded">История</span>
                  </div>
                  <p className="text-sm text-gray-600 mb-2">Сессия уже завершилась. Цвет: <span className="font-bold">серый (slate-400)</span></p>
                  <ul className="text-xs text-gray-500 space-y-1">
                    <li>• Отображает время начала и окончания: "начало — конец"</li>
                    <li>• Нейтральный приглушенный цвет (opacity: 0.6)</li>
                    <li>• Визуально читается как история</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>

          {/* Сегменты карточек */}
          <div>
            <h3 className="text-lg font-bold text-gray-900 mb-4">Сегменты карточек</h3>
            <div className="space-y-3">
              {/* Base сегмент */}
              <div className="flex items-start gap-4 p-4 bg-gray-50 rounded-xl border border-gray-200">
                <div className="w-16 h-12 rounded-lg shrink-0 bg-gradient-to-r from-emerald-400 to-emerald-600"></div>
                <div className="flex-1">
                  <span className="text-base font-bold text-gray-900 block mb-1">Base (Основной период)</span>
                  <p className="text-sm text-gray-600 mb-2">Сплошная заливка. Купленный базовый тариф.</p>
                </div>
              </div>

              {/* Extension сегмент */}
              <div className="flex items-start gap-4 p-4 bg-gray-50 rounded-xl border border-gray-200">
                <div className="w-16 h-12 rounded-lg shrink-0" style={{
                  backgroundImage: 'repeating-linear-gradient(45deg, transparent, transparent 4px, rgba(255,255,255,0.3) 4px, rgba(255,255,255,0.3) 8px)',
                  backgroundColor: '#10b981',
                  opacity: 0.75
                }}></div>
                <div className="flex-1">
                  <span className="text-base font-bold text-gray-900 block mb-1">Extension (Продление)</span>
                  <p className="text-sm text-gray-600 mb-2">Диагональная штриховка. Продление базового тарифа. Соединяется с base стрелкой.</p>
                </div>
              </div>

              {/* Played сегмент */}
              <div className="flex items-start gap-4 p-4 bg-gray-50 rounded-xl border border-gray-200">
                <div className="w-16 h-12 rounded-lg shrink-0 bg-gradient-to-r from-emerald-400 to-emerald-600"></div>
                <div className="flex-1">
                  <span className="text-base font-bold text-gray-900 block mb-1">Played (Прошедшее время)</span>
                  <p className="text-sm text-gray-600 mb-2">Сплошная заливка. Время, которое клиент уже отыграл. Используется для безлимитных и длинных сессий.</p>
                </div>
              </div>

              {/* Hold сегмент */}
              <div className="flex items-start gap-4 p-4 bg-gray-50 rounded-xl border border-gray-200">
                <div className="w-16 h-12 rounded-lg shrink-0" style={{
                  backgroundImage: 'repeating-linear-gradient(90deg, transparent, transparent 3px, rgba(0,0,0,0.2) 3px, rgba(0,0,0,0.2) 6px)',
                  backgroundColor: '#10b981',
                  opacity: 0.7
                }}></div>
                <div className="flex-1">
                  <span className="text-base font-bold text-gray-900 block mb-1">Hold (Окно удержания)</span>
                  <p className="text-sm text-gray-600 mb-2">Вертикальная штриховка. Скользящее окно удержания (по умолчанию 12 часов от текущего времени). Применяется для безлимитных и длинных сессий (&gt;12 часов).</p>
                </div>
              </div>
            </div>
          </div>

          {/* Особенности */}
          <div>
            <h3 className="text-lg font-bold text-gray-900 mb-4">Особенности системы</h3>
            <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 space-y-2">
              <div className="flex items-start gap-2">
                <svg className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <p className="text-sm text-blue-900"><span className="font-bold">Скользящее удержание:</span> Окно удержания всегда отсчитывается от текущего времени (now + N часов), а не от начала сессии. Это позволяет динамически обрезать удержание при появлении будущих броней.</p>
              </div>
              <div className="flex items-start gap-2">
                <svg className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <p className="text-sm text-blue-900"><span className="font-bold">Одна карточка на сессию:</span> Все продления и сегменты отображаются внутри одной карточки. Продления визуально соединяются стрелкой, а не отображаются как отдельные карточки.</p>
              </div>
              <div className="flex items-start gap-2">
                <svg className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <p className="text-sm text-blue-900"><span className="font-bold">Цвет зависит от статуса:</span> Цвет карточки определяется только статусом во времени (current / future / completed), а не типом тарифа. Все текущие сессии имеют одинаковый зеленый цвет.</p>
              </div>
              <div className="flex items-start gap-2">
                <svg className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <p className="text-sm text-blue-900"><span className="font-bold">Единая высота:</span> Все карточки (текущие, будущие, завершенные) и все сегменты имеют одинаковую высоту. Отличия только в стиле заливки и opacity.</p>
              </div>
            </div>
          </div>

          {/* Линия "сейчас" */}
          <div>
            <h3 className="text-lg font-bold text-gray-900 mb-4">Элементы таймлайна</h3>
            <div className="space-y-3">
              <div className="flex items-start gap-4 p-4 bg-gray-50 rounded-xl border border-gray-200">
                <div className="w-16 h-12 relative shrink-0">
                  <div className="absolute top-0 bottom-0 left-1/2 w-[1px] bg-red-500/60"></div>
                  <div className="absolute top-0 left-1/2 -translate-x-1/2 w-2.5 h-2.5 bg-red-500/70 rounded-full border border-white/50"></div>
                </div>
                <div className="flex-1">
                  <span className="text-base font-bold text-gray-900 block mb-1">Линия "Сейчас"</span>
                  <p className="text-sm text-gray-600">Тонкая красная вертикальная линия с точкой указывает текущее время на таймлайне. Обновляется в реальном времени.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
        
        <div className="px-8 py-4 border-t border-gray-100 bg-gray-50">
          <button
            onClick={onClose}
            className="w-full px-6 py-3 bg-gray-900 text-white rounded-xl text-[14px] font-black hover:bg-gray-800 transition-all"
          >
            Закрыть
          </button>
        </div>
      </div>
    </div>
  );
};

export default LegendModal;

