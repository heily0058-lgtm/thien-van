import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';

export type AppView = 'explore' | 'astronaut' | 'phenomena' | 'compare' | 'game' | 'portal';

interface TopBarProps {
  activeView: AppView;
  onChangeView: (view: AppView) => void;
}

export const TopBar: React.FC<TopBarProps> = ({ activeView, onChangeView }) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems: { id: AppView; label: string }[] = [
    { id: 'explore', label: 'Hệ Mặt Trời 3D' },
    { id: 'astronaut', label: 'Phi hành gia' },
    { id: 'phenomena', label: 'Hiện tượng' },
    { id: 'compare', label: 'So sánh' },
    { id: 'portal', label: 'Từ điển & Nguồn' },
  ];

  const mobileNavItems: { id: AppView; label: string }[] = [
    ...navItems,
    { id: 'game', label: 'Thử thách Vũ trụ' },
  ];

  const handleNav = (id: AppView) => {
    onChangeView(id);
    setMobileMenuOpen(false);
  };

  return (
    <header className="fixed top-0 left-0 right-0 z-40 bg-[#070b17]/95 border-b border-slate-800/90">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element Brand wordmark */}
        <button
          type="button"
          onClick={() => handleNav('explore')}
          className="font-display text-lg font-bold tracking-tight text-white hover:text-cyan-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Thiên Hà Học Đường
        </button>

        {/* Zone 2: 5 concise single-line text navigation links */}
        <nav className="hidden md:flex items-center gap-6" aria-label="Điều hướng chính">
          {navItems.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`text-sm font-medium whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                  isActive
                    ? 'text-cyan-300 border-cyan-400'
                    : 'text-slate-300 border-transparent hover:text-white hover:border-slate-600'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => handleNav(activeView === 'game' ? 'explore' : 'game')}
            className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-xs font-semibold rounded-lg bg-cyan-500 text-slate-950 hover:bg-cyan-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {activeView === 'game' ? 'Về Mô hình 3D' : 'Thử thách Vũ trụ'}
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label={mobileMenuOpen ? 'Đóng menu' : 'Mở menu'}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg border border-slate-700 text-slate-200 hover:bg-slate-800 transition-colors"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-[#080d1b] border-b border-slate-800 px-4 py-3 space-y-1">
          {mobileNavItems.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`w-full text-left px-3 min-h-[44px] rounded-lg text-sm font-medium flex items-center justify-between transition-colors ${
                  isActive ? 'bg-cyan-500/15 text-cyan-300' : 'text-slate-200 hover:bg-slate-800/70'
                }`}
              >
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      )}
    </header>
  );
};
