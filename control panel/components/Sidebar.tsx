
import React from 'react';

const Sidebar: React.FC = () => {
  const menuItems = [
    { name: 'Заказы', icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
    ), active: false },
    { name: 'Центр управления', icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
    ), active: true },
    { name: 'Выдача заказов', icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" /></svg>
    ), active: false },
    { name: 'Клиенты', icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" /></svg>
    ), active: false },
    { name: 'Транзакции', icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M9 8h6m-2 10a3 3 0 11-6 0 3 3 0 016 0zM2 5h20M2 19h20M5 5v14m14-14v14" /></svg>
    ), active: false },
    { name: 'Склад', icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" /></svg>
    ), active: false },
  ];

  const settingItems = [
    { name: 'Тарифы', icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M15 5v2m0 4v2m0 4v2M5 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" /></svg>
    ) },
    { name: 'Товары', icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" /></svg>
    ) },
    { name: 'Комбо-наборы', icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" /></svg>
    ) },
    { name: 'Девайсы', icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>
    ) },
    { name: 'Баннеры', icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
    ) },
  ];

  return (
    <aside className="w-[260px] border-r border-gray-100 bg-white flex flex-col h-full overflow-y-auto">
      {/* Logo */}
      <div className="p-8 pt-6">
        <div className="flex items-center gap-1.5 cursor-pointer">
          <div className="w-5 h-5 flex flex-col items-center justify-center gap-0.5">
             <svg className="w-6 h-6 text-[#D7FF3B]" viewBox="0 0 24 24" fill="currentColor"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg>
          </div>
          <span className="text-[#D7FF3B] font-black text-2xl tracking-tighter">IRI.IS</span>
        </div>
      </div>

      {/* Club Selector */}
      <div className="px-4 mb-8">
        <div className="bg-[#F8F9FA] rounded-2xl p-4 flex items-center justify-between cursor-pointer hover:bg-gray-100 transition-all border border-gray-50 group">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-white shadow-sm border border-gray-100 rounded-xl flex items-center justify-center text-[11px] font-black text-gray-800 italic group-hover:scale-105 transition-transform">
               <svg className="w-5 h-5 opacity-80" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg>
            </div>
            <span className="font-bold text-[14px] text-gray-900 tracking-tight">Test Club</span>
          </div>
          <svg className="w-4 h-4 text-gray-300 group-hover:text-gray-500 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 9l-7 7-7-7" /></svg>
        </div>
      </div>

      <nav className="flex-1 px-3 space-y-1">
        <div className="text-[11px] font-black text-gray-400 uppercase px-5 py-3 tracking-widest opacity-80">Основное</div>
        <div className="space-y-1">
          {menuItems.map((item) => (
            <div
              key={item.name}
              className={`flex items-center gap-4 px-5 py-3 rounded-2xl cursor-pointer transition-all ${
                item.active 
                  ? 'bg-[#D7FF3B] text-black font-bold shadow-[0_4px_12px_rgba(215,255,59,0.25)]' 
                  : 'text-gray-500 hover:bg-gray-50 hover:text-gray-900'
              }`}
            >
              <div className={`transition-colors ${item.active ? 'text-black' : 'text-gray-400 opacity-80'}`}>
                {item.icon}
              </div>
              <span className="text-[14px] tracking-tight">{item.name}</span>
            </div>
          ))}
        </div>

        <div className="text-[11px] font-black text-gray-400 uppercase px-5 py-6 tracking-widest opacity-80">Настройки</div>
        <div className="space-y-1">
          {settingItems.map((item) => (
            <div
              key={item.name}
              className="flex items-center gap-4 px-5 py-3 rounded-2xl cursor-pointer text-gray-500 hover:bg-gray-50 hover:text-gray-900 transition-all group"
            >
              <div className="text-gray-400 opacity-80 group-hover:opacity-100 transition-opacity">
                {item.icon}
              </div>
              <span className="text-[14px] tracking-tight">{item.name}</span>
            </div>
          ))}
        </div>
      </nav>
      
      <div className="p-4 mt-auto">
        <div className="text-[10px] text-gray-300 font-medium px-4">v. 2.4.12</div>
      </div>
    </aside>
  );
};

export default Sidebar;
