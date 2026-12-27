'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import NextLink from 'next/link';
import { STORE_URL } from '@/lib/api';
import { Icons } from './Icons';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  pendingOrdersCount?: number;
  totalProductsCount?: number;
  lowStockAlertCount?: number;
}

export const Sidebar: React.FC<SidebarProps> = ({
  isOpen,
  onClose,
  pendingOrdersCount = 0,
  totalProductsCount = 0,
  lowStockAlertCount = 0,
}) => {
  const pathname = usePathname();

  const navGroups = [
    {
      title: 'Chức năng chính',
      items: [
        {
          name: 'Tổng quan',
          href: '/',
          icon: Icons.Dashboard,
        },
        {
          name: 'Đơn hàng',
          href: '/orders',
          icon: Icons.Orders,
          badge: pendingOrdersCount > 0 ? pendingOrdersCount : undefined,
          badgeColor: 'bg-[#23201d] text-white font-semibold',
        },
        {
          name: 'Sản phẩm',
          href: '/products',
          icon: Icons.Products,
          badge: totalProductsCount > 0 ? totalProductsCount : undefined,
          badgeColor: 'bg-[#f1f0ec] text-[#5c574f] font-semibold',
        },
        {
          name: 'Quản lý tồn kho',
          href: '/inventory',
          icon: Icons.Inventory,
          badge: lowStockAlertCount > 0 ? lowStockAlertCount : undefined,
          badgeColor: 'bg-rose-600 text-white font-semibold',
        },
        {
          name: 'Danh mục',
          href: '/categories',
          icon: Icons.Categories,
        },
        {
          name: 'Thương hiệu',
          href: '/brands',
          icon: Icons.Store,
        },
      ],
    },
    {
      title: 'Tiếp thị & Khách hàng',
      items: [
        {
          name: 'Mã giảm giá',
          href: '/coupons',
          icon: Icons.Coupons,
        },
        {
          name: 'Đánh giá sản phẩm',
          href: '/reviews',
          icon: Icons.Star,
        },
        {
          name: 'Bài viết / Tin tức',
          href: '/posts',
          icon: Icons.Posts,
        },
        {
          name: 'Người dùng & Quyền',
          href: '/users',
          icon: Icons.Users,
        },
      ],
    },
  ];

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm lg:hidden transition-opacity"
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-40 w-64 bg-white border-r border-[#e5e3dd] flex flex-col transition-transform duration-200 ease-in-out lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Header */}
        <div className="h-16 px-5 flex items-center justify-between border-b border-[#e5e3dd]">
          <NextLink href="/" className="flex items-center gap-2.5">
            <img
              src="/logo.png"
              alt="Lunihome Logo"
              className="h-9 w-auto object-contain"
            />
            <div>
              <div className="font-bold text-sm tracking-wide text-[#1f1d1a]">
                LUNIHOME
              </div>
              <div className="text-[10px] uppercase tracking-wider font-medium text-[#7b756d]">
                Quản trị cửa hàng
              </div>
            </div>
          </NextLink>

          {/* Close button on mobile */}
          <button
            onClick={onClose}
            className="lg:hidden p-1.5 rounded-md text-[#6b665f] hover:text-[#1f1d1a] hover:bg-[#f3f2ee]"
          >
            <Icons.Close className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation */}
        <div className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
          {navGroups.map((group, idx) => (
            <div key={idx} className="space-y-0.5">
              <div className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#8c867d]">
                {group.title}
              </div>
              {group.items.map((item) => {
                const isActive = pathname === item.href;
                const Icon = item.icon;
                return (
                  <NextLink
                    key={item.href}
                    href={item.href}
                    onClick={() => {
                      if (window.innerWidth < 1024) onClose();
                    }}
                    className={`flex items-center gap-3 px-3 py-2 rounded-lg text-[13.5px] transition-colors ${
                      isActive
                        ? 'bg-[#f1f0ec] text-[#1f1d1a] font-semibold'
                        : 'text-[#5c574f] font-medium hover:text-[#1f1d1a] hover:bg-[#f6f5f2]'
                    }`}
                  >
                    <Icon
                      className={`w-[18px] h-[18px] ${
                        isActive ? 'text-[#1f1d1a]' : 'text-[#8c867d]'
                      }`}
                    />
                    <span className="flex-1">{item.name}</span>
                    {item.badge !== undefined && (
                      <span
                        className={`text-[11px] px-2 py-0.5 rounded-md ${
                          item.badgeColor || 'bg-[#f1f0ec] text-[#5c574f]'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </NextLink>
                );
              })}
            </div>
          ))}

          {/* Hệ thống */}
          <div className="pt-2 border-t border-[#eceae4]">
            <a
              href={STORE_URL}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-[#5c574f] hover:text-[#1f1d1a] hover:bg-[#f3f2ee] transition-colors"
            >
              <Icons.Store className="w-4 h-4 text-[#8c867d]" />
              <span className="flex-1">Xem trang bán hàng</span>
              <Icons.ExternalLink className="w-3.5 h-3.5 opacity-60" />
            </a>
          </div>
        </div>
      </aside>
    </>
  );
};
