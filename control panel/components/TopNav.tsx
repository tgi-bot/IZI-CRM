
import React from 'react';

interface TopNavProps {
  onOpenBooking?: () => void;
}

const TopNav: React.FC<TopNavProps> = ({ onOpenBooking }) => {
  return (
    <header className="h-[64px] border-b border-gray-100 bg-white flex items-center justify-between px-8 shrink-0">
      <div className="flex-1">
        <svg className="w-5 h-5 text-gray-400 cursor-pointer" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" /></svg>
      </div>

      <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-full">
        <button className="px-6 py-1.5 rounded-full text-[13px] font-medium transition-colors text-slate-500">Организации</button>
        <button className="px-6 py-1.5 rounded-full text-[13px] font-medium transition-colors bg-slate-600 text-white shadow-sm">Клубы</button>
      </div>

      <div className="flex-1 flex items-center justify-end gap-6">
        <div className="flex bg-gray-100 p-1 rounded-lg text-[11px] font-bold">
          <div className="px-2.5 py-1 rounded-md cursor-pointer hover:bg-white transition-all text-gray-400">RU</div>
          <div className="px-2.5 py-1 rounded-md cursor-pointer hover:bg-white transition-all text-gray-400">EN</div>
          <div className="px-2.5 py-1 rounded-md cursor-pointer hover:bg-white transition-all text-gray-400">AR</div>
        </div>
        
        <div className="flex items-center gap-5 border-l pl-6 border-gray-100">
           <button className="text-gray-400 hover:text-black transition-colors">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" /></svg>
           </button>
           <button className="text-gray-400 hover:text-black transition-colors relative">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" /></svg>
            <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-red-500 rounded-full border-2 border-white"></span>
           </button>
           <div className="flex items-center gap-2 cursor-pointer group">
             <div className="w-8 h-8 rounded-full bg-gray-100 border border-gray-200 flex items-center justify-center text-gray-500 font-bold text-xs group-hover:bg-gray-200 transition-all">
               👤
             </div>
             <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" /></svg>
           </div>
        </div>
      </div>
    </header>
  );
};

export default TopNav;
