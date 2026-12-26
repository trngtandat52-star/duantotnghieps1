'use client';

import React, { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { STORE_URL } from '@/lib/api';
import { Icons } from './Icons';

interface TopbarProps {
  title: string;
  subtitle?: string;
  onRefresh?: () => Promise<void> | void;
  onOpenSidebar: () => void;
}

export const Topbar: React.FC<TopbarProps> = ({
  title,
  subtitle,
  onRefresh,
  onOpenSidebar,
}) => {
  const { user, logout } = useAuth();
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleRefresh = async () => {
    if (!onRefresh) return;
    setIsRefreshing(true);
    try {
      await onRefresh();
    } finally {
      setTimeout(() => setIsRefreshing(false), 500);
    }
  };

  const handleLogout = () => {
    if (window.confirm('Bạn có chắc chắn muốn đăng xuất khỏi trang quản trị Lunihome?')) {
      logout();
    }
  };

  const userInitial = (user?.name ? user.name.charAt(0) : 'A').toUpperCase();

  return (
    <header className="sticky top-0 z-30 h-16 bg-white border-b border-[#e5e3dd] px-4 sm:px-6 flex items-center justify-between">
      {/* Left: Mobile Toggle & Page Title */}
      <div className="flex items-center gap-3">
        <button
          onClick={onOpenSidebar}
          aria-label="Open Sidebar"
          className="lg:hidden p-2 rounded-lg text-[#6b665f] hover:text-[#1f1d1a] hover:bg-[#f3f2ee] transition-colors"
        >
          <Icons.Menu className="w-5 h-5" />
        </button>

        <div>
          <h1 className="text-base sm:text-lg font-bold text-[#1f1d1a] tracking-tight">
            {title}
          </h1>
          {subtitle && (
            <p className="text-xs text-[#7b756d] hidden sm:block">
              {subtitle}
            </p>
          )}
        </div>
      </div>

      {/* Right: Actions & User Info */}
      <div className="flex items-center gap-2 sm:gap-3">
        {/* Quay về trang web chính */}
        <a
          href={STORE_URL}
          target="_blank"
          rel="noreferrer"
          className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-[#3d3934] bg-white border border-[#dedbd4] hover:bg-[#f6f5f2] transition-colors"
        >
          <Icons.Store className="w-3.5 h-3.5 text-[#6b665f]" />
          <span>Cửa hàng</span>
        </a>

        {/* Nút Làm mới */}
        {onRefresh && (
          <button
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-[#3d3934] bg-white hover:bg-[#f6f5f2] border border-[#dedbd4] transition-colors disabled:opacity-50"
          >
            <Icons.Refresh className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-[#1f1d1a]' : 'text-[#6b665f]'}`} />
            <span className="hidden sm:inline">Làm mới</span>
          </button>
        )}

        {/* User Profile */}
        <div className="flex items-center gap-2.5 pl-2 sm:pl-3 border-l border-[#e5e3dd]">
          <div className="w-8 h-8 rounded-lg bg-[#23201d] text-white font-semibold flex items-center justify-center text-xs">
            {userInitial}
          </div>
          <div className="hidden sm:block text-left">
            <div className="text-xs font-semibold text-[#1f1d1a] truncate max-w-[120px]">
              {user?.name || 'Admin'}
            </div>
            <div className="text-[11px] text-[#7b756d]">
              Quản trị viên
            </div>
          </div>

          <button
            onClick={handleLogout}
            title="Đăng xuất"
            className="p-1.5 rounded-lg text-[#7b756d] hover:text-rose-600 hover:bg-rose-50 transition-colors"
          >
            <Icons.Logout className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
};
