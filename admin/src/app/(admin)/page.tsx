'use client';

export const dynamic = 'force-dynamic';

import React, { useEffect, useMemo, useState } from 'react';
import NextLink from 'next/link';
import { api, formatCurrency, formatDate } from '@/lib/api';
import { DashboardStats, MonthlyRevenueItem, Order } from '@/lib/types';
import { Icons } from '@/components/Icons';
import { useToast } from '@/context/ToastContext';

function formatCompactVnd(value: number): string {
  if (!value || value <= 0) return '0';
  if (value >= 1_000_000_000) return `${(value / 1_000_000_000).toFixed(1).replace(/\.0$/, '')}tỷ`;
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1).replace(/\.0$/, '')}tr`;
  if (value >= 1_000) return `${Math.round(value / 1_000)}k`;
  return String(value);
}

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedYear, setSelectedYear] = useState<number | undefined>(undefined);
  const [activeMonth, setActiveMonth] = useState<number | null>(null);
  const { showToast } = useToast();

  const fetchDashboardData = async (year?: number) => {
    setLoading(true);
    try {
      const res = await api.admin.getStats(year);
      if (res.success && res.data) {
        setStats(res.data);
        if (res.data.selectedYear) {
          setSelectedYear(res.data.selectedYear);
        }
      } else {
        showToast(res.message || 'Không thể tải thống kê', 'error');
      }
    } catch {
      showToast('Lỗi kết nối khi tải số liệu tổng quan', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const handleYearChange = (yr: number) => {
    setSelectedYear(yr);
    setActiveMonth(null);
    fetchDashboardData(yr);
  };

  const monthlyData: MonthlyRevenueItem[] = useMemo(() => {
    if (stats?.monthlyRevenue && stats.monthlyRevenue.length === 12) {
      return stats.monthlyRevenue;
    }
    return Array.from({ length: 12 }, (_, idx) => ({
      month: idx + 1,
      label: `T${idx + 1}`,
      revenue: 0,
      orderCount: 0,
    }));
  }, [stats]);

  const monthlySummary = useMemo(() => {
    const yearTotal = monthlyData.reduce((sum, m) => sum + (Number(m.revenue) || 0), 0);
    const yearOrders = monthlyData.reduce((sum, m) => sum + (Number(m.orderCount) || 0), 0);
    const maxRevenue = Math.max(...monthlyData.map((m) => Number(m.revenue) || 0), 0);
    const peakMonth = monthlyData.find((m) => m.revenue === maxRevenue && maxRevenue > 0) || null;
    const activeMonthsCount = monthlyData.filter((m) => m.revenue > 0).length;
    const avgPerActiveMonth = activeMonthsCount > 0 ? Math.round(yearTotal / activeMonthsCount) : 0;
    return { yearTotal, yearOrders, maxRevenue, peakMonth, avgPerActiveMonth };
  }, [monthlyData]);

  const focusedMonthData = useMemo(() => {
    if (activeMonth !== null) {
      return monthlyData.find((m) => m.month === activeMonth) || null;
    }
    return monthlySummary.peakMonth;
  }, [activeMonth, monthlyData, monthlySummary.peakMonth]);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'pending':
        return <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200">Chờ duyệt</span>;
      case 'processing':
        return <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-sky-50 text-sky-800 border border-sky-200">Đang đóng gói</span>;
      case 'shipping':
        return <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-purple-50 text-purple-800 border border-purple-200">Đang giao hàng</span>;
      case 'completed':
        return <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">Hoàn thành</span>;
      case 'cancelled':
        return <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-800 border border-rose-200">Đã hủy</span>;
      default:
        return <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-[#f7efe5] text-[#72675f] border border-[#eedfca]">{status}</span>;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="flex items-center gap-3 text-[#72675f] text-sm">
          <Icons.Refresh className="w-5 h-5 animate-spin text-[#d6a963]" />
          <span>Đang tải số liệu bảng điều khiển...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {/* 1. KPI Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Doanh thu */}
        <div className="bg-white border border-[#e5e3dd] rounded-lg p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#6b665f]">
              Tổng doanh thu
            </span>
            <Icons.Revenue className="w-4 h-4 text-[#8c867d]" />
          </div>
          <div className="mt-3">
            <h3 className="text-2xl font-bold text-[#1f1d1a] tracking-tight">
              {formatCurrency(stats?.totalRevenue || 0)}
            </h3>
            <p className="text-xs text-[#6b665f] mt-1.5">
              Đơn hàng đã hoàn tất
            </p>
          </div>
        </div>

        {/* Đơn hàng */}
        <div className="bg-white border border-[#e5e3dd] rounded-lg p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#6b665f]">
              Tổng đơn hàng
            </span>
            <Icons.Orders className="w-4 h-4 text-[#8c867d]" />
          </div>
          <div className="mt-3">
            <h3 className="text-2xl font-bold text-[#1f1d1a] tracking-tight">
              {stats?.totalOrders || 0}
            </h3>
            <p className="text-xs text-amber-700 mt-1.5">
              {stats?.pendingOrders || 0} đơn chờ xác nhận
            </p>
          </div>
        </div>

        {/* Sản phẩm */}
        <div className="bg-white border border-[#e5e3dd] rounded-lg p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#6b665f]">
              Sản phẩm
            </span>
            <Icons.Products className="w-4 h-4 text-[#8c867d]" />
          </div>
          <div className="mt-3">
            <h3 className="text-2xl font-bold text-[#1f1d1a] tracking-tight">
              {stats?.totalProducts || 0}
            </h3>
            <p className="text-xs text-[#6b665f] mt-1.5">
              {Number(stats?.lowStock || 0) > 0 ? (
                <span className="text-rose-600 font-medium">
                  {stats?.lowStock} mẫu sắp hết hàng
                </span>
              ) : (
                <span>Tồn kho ổn định</span>
              )}
            </p>
          </div>
        </div>

        {/* Khách hàng */}
        <div className="bg-white border border-[#e5e3dd] rounded-lg p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#6b665f]">
              Khách hàng
            </span>
            <Icons.Users className="w-4 h-4 text-[#8c867d]" />
          </div>
          <div className="mt-3">
            <h3 className="text-2xl font-bold text-[#1f1d1a] tracking-tight">
              {stats?.totalUsers || 0}
            </h3>
            <p className="text-xs text-[#6b665f] mt-1.5">
              Tài khoản đã đăng ký
            </p>
          </div>
        </div>
      </div>

      {/* 1.5. Doanh thu theo tháng */}
      <div className="bg-white border border-[#e5e3dd] rounded-lg p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#efede8]">
          <div>
            <h2 className="text-base font-bold text-[#1f1d1a]">
              Doanh thu theo tháng ({selectedYear || new Date().getFullYear()})
            </h2>
            <p className="text-xs text-[#6b665f] mt-0.5">
              Tính trên các đơn hàng đã hoàn tất hoặc đã thanh toán trong năm
            </p>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            {(stats?.availableYears && stats.availableYears.length > 0
              ? stats.availableYears
              : [new Date().getFullYear()]
            ).map((yr) => (
              <button
                key={yr}
                type="button"
                onClick={() => handleYearChange(yr)}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold border transition-colors cursor-pointer ${
                  yr === (selectedYear || new Date().getFullYear())
                    ? 'bg-[#1f1d1a] text-white border-[#1f1d1a]'
                    : 'bg-white text-[#5c574f] border-[#e5e3dd] hover:bg-[#f7f5f0]'
                }`}
              >
                Năm {yr}
              </button>
            ))}
          </div>
        </div>

        {/* Summary strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-4 mb-6">
          <div className="rounded-md bg-[#faf9f6] border border-[#efede8] px-4 py-3">
            <div className="text-[11px] text-[#6b665f] font-medium">
              Doanh thu năm {selectedYear || new Date().getFullYear()}
            </div>
            <div className="text-base font-bold text-[#1f1d1a] mt-0.5 font-mono">
              {formatCurrency(monthlySummary.yearTotal)}
            </div>
            <div className="text-[11px] text-[#8c867d] mt-0.5">
              {monthlySummary.yearOrders} đơn hàng ghi nhận
            </div>
          </div>

          <div className="rounded-md bg-[#faf9f6] border border-[#efede8] px-4 py-3">
            <div className="text-[11px] text-[#6b665f] font-medium">
              {activeMonth !== null ? `Chi tiết Tháng ${activeMonth}` : 'Tháng cao nhất'}
            </div>
            <div className="text-base font-bold text-[#9f7228] mt-0.5 font-mono">
              {focusedMonthData ? formatCurrency(focusedMonthData.revenue) : '0 ₫'}
            </div>
            <div className="text-[11px] text-[#8c867d] mt-0.5">
              {focusedMonthData
                ? `Tháng ${focusedMonthData.month} • ${focusedMonthData.orderCount} đơn`
                : 'Chưa có đơn phát sinh'}
            </div>
          </div>

          <div className="rounded-md bg-[#faf9f6] border border-[#efede8] px-4 py-3">
            <div className="text-[11px] text-[#6b665f] font-medium">
              Trung bình / tháng có đơn
            </div>
            <div className="text-base font-bold text-[#1f1d1a] mt-0.5 font-mono">
              {formatCurrency(monthlySummary.avgPerActiveMonth)}
            </div>
            <div className="text-[11px] text-[#8c867d] mt-0.5">
              Bấm vào từng cột để xem chi tiết tháng
            </div>
          </div>
        </div>

        {/* 12-Month Bar Chart */}
        <div className="overflow-x-auto pb-1">
          <div className="min-w-[600px] grid grid-cols-12 gap-2.5 items-end h-52 pt-7 px-2 border-b border-[#e5e3dd]">
            {monthlyData.map((m) => {
              const heightPct =
                monthlySummary.maxRevenue > 0
                  ? Math.max(m.revenue > 0 ? 8 : 2, Math.round((m.revenue / monthlySummary.maxRevenue) * 100))
                  : 2;
              const isSelected = activeMonth === m.month;
              const isPeak =
                monthlySummary.peakMonth?.month === m.month && m.revenue > 0;

              return (
                <button
                  key={m.month}
                  type="button"
                  onClick={() => setActiveMonth(isSelected ? null : m.month)}
                  title={`Tháng ${m.month}: ${formatCurrency(m.revenue)} (${m.orderCount} đơn)`}
                  className="group flex flex-col items-center justify-end h-full focus:outline-none cursor-pointer"
                >
                  <span
                    className={`text-[10px] font-mono mb-1.5 transition-colors ${
                      m.revenue > 0
                        ? isSelected || isPeak
                          ? 'text-[#1f1d1a] font-bold'
                          : 'text-[#6b665f] group-hover:text-[#1f1d1a]'
                        : 'text-transparent'
                    }`}
                  >
                    {formatCompactVnd(m.revenue)}
                  </span>
                  <div className="w-full flex-1 flex items-end justify-center">
                    <div
                      style={{ height: `${heightPct}%` }}
                      className={`w-full max-w-[36px] rounded-t transition-all ${
                        m.revenue <= 0
                          ? 'bg-[#efede8]'
                          : isSelected
                          ? 'bg-[#1f1d1a]'
                          : isPeak
                          ? 'bg-[#b58636] group-hover:bg-[#9f7228]'
                          : 'bg-[#d6a963] group-hover:bg-[#b58636]'
                      }`}
                    />
                  </div>
                </button>
              );
            })}
          </div>
          <div className="min-w-[600px] grid grid-cols-12 gap-2.5 px-2 pt-2">
            {monthlyData.map((m) => {
              const isSelected = activeMonth === m.month;
              return (
                <div
                  key={m.month}
                  className={`text-center text-[11px] font-medium ${
                    isSelected ? 'text-[#1f1d1a] font-bold' : 'text-[#6b665f]'
                  }`}
                >
                  {m.label}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* 2. Main Dashboard Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left (2 Cols): Đơn hàng mới nhất */}
        <div className="lg:col-span-2 bg-white border border-[#eedfca] rounded-2xl p-6 shadow-sm">
          <div className="flex items-center justify-between pb-5 border-b border-[#eedfca]">
            <div className="flex items-center gap-2.5">
              <Icons.Orders className="w-5 h-5 text-[#d6a963]" />
              <h2 className="text-base font-bold text-[#2b251f]">Đơn hàng mới nhất</h2>
            </div>
            <NextLink
              href="/orders"
              className="text-xs font-semibold text-[#b58636] hover:text-[#d6a963] flex items-center gap-1 transition-colors"
            >
              <span>Xem tất cả</span>
              <Icons.ArrowRight className="w-3.5 h-3.5" />
            </NextLink>
          </div>

          <div className="overflow-x-auto mt-4">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="text-[#72675f] border-b border-[#eedfca] font-bold uppercase tracking-wider bg-[#fbf7f1]">
                  <th className="py-3 px-3">Mã đơn</th>
                  <th className="py-3 px-3">Khách hàng</th>
                  <th className="py-3 px-3">Tổng tiền</th>
                  <th className="py-3 px-3">Trạng thái</th>
                  <th className="py-3 px-3">Thời gian</th>
                  <th className="py-3 px-3 text-right">Chi tiết</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f2e7d7]">
                {stats?.recentOrders && stats.recentOrders.length > 0 ? (
                  stats.recentOrders.map((order: Order) => (
                    <tr key={order.id} className="hover:bg-[#fffdfa] transition-colors">
                      <td className="py-3 px-3 font-mono font-bold text-[#b58636]">
                        {order.order_code || `#${order.id}`}
                      </td>
                      <td className="py-3 px-3 text-[#2b251f] font-medium">
                        <div>{order.customer_name}</div>
                        <div className="text-[10px] text-[#72675f]">{order.customer_phone}</div>
                      </td>
                      <td className="py-3 px-3 font-semibold text-[#2b251f]">
                        {formatCurrency(order.total_amount)}
                      </td>
                      <td className="py-3 px-3">
                        {getStatusBadge(order.order_status)}
                      </td>
                      <td className="py-3 px-3 text-[#72675f] text-[11px]">
                        {formatDate(order.created_at)}
                      </td>
                      <td className="py-3 px-3 text-right">
                        <NextLink
                          href={`/orders?id=${order.id}`}
                          className="px-2.5 py-1 rounded-lg bg-[#f7efe5] hover:bg-[#eedfca] text-[#2b251f] border border-[#eedfca] font-semibold transition-all inline-block"
                        >
                          Xem
                        </NextLink>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-[#72675f]">
                      Chưa có đơn hàng nào
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right (1 Col): Breakdown & Thao tác nhanh */}
        <div className="space-y-6">
          {/* Status Breakdown */}
          <div className="bg-white border border-[#eedfca] rounded-2xl p-6 shadow-sm">
            <h2 className="text-base font-bold text-[#2b251f] mb-4 flex items-center gap-2">
              <Icons.Dashboard className="w-4 h-4 text-[#d6a963]" />
              <span>Phân loại tình trạng đơn</span>
            </h2>
            <div className="space-y-3">
              {[
                { key: 'pending', label: 'Chờ xác nhận', color: 'bg-amber-400' },
                { key: 'processing', label: 'Đang xử lý / Đóng gói', color: 'bg-sky-400' },
                { key: 'shipping', label: 'Đang vận chuyển', color: 'bg-purple-400' },
                { key: 'completed', label: 'Đã hoàn tất', color: 'bg-emerald-400' },
                { key: 'cancelled', label: 'Đã hủy đơn', color: 'bg-rose-400' },
              ].map((item) => {
                const count =
                  stats?.statusBreakdown?.find((s) => s.order_status === item.key)
                    ?.count || 0;
                return (
                  <div
                    key={item.key}
                    className="flex items-center justify-between p-2.5 rounded-xl bg-[#fbf7f1] border border-[#eedfca]"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className={`w-2.5 h-2.5 rounded-full ${item.color}`} />
                      <span className="text-xs text-[#2b251f] font-medium">
                        {item.label}
                      </span>
                    </div>
                    <span className="text-xs font-bold text-[#2b251f] font-mono">
                      {count}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Quick Actions */}
          <div className="bg-white border border-[#eedfca] rounded-2xl p-6 shadow-sm">
            <h2 className="text-base font-bold text-[#2b251f] mb-4 flex items-center gap-2">
              <span>⚡</span>
              <span>Thao tác nhanh</span>
            </h2>
            <div className="space-y-2.5">
              <NextLink
                href="/products"
                className="w-full flex items-center justify-between p-3 rounded-xl bg-[#f7efe5] border border-[#eedfca] text-[#b58636] text-xs font-bold hover:bg-[#eedfca] transition-all"
              >
                <div className="flex items-center gap-2">
                  <Icons.Plus className="w-4 h-4" />
                  <span>Thêm sản phẩm mới</span>
                </div>
                <Icons.ArrowRight className="w-3.5 h-3.5" />
              </NextLink>

              <NextLink
                href="/coupons"
                className="w-full flex items-center justify-between p-3 rounded-xl bg-white hover:bg-[#f7efe5] text-[#2b251f] text-xs font-semibold transition-all border border-[#eedfca]"
              >
                <div className="flex items-center gap-2">
                  <Icons.Coupons className="w-4 h-4 text-[#d6a963]" />
                  <span>Tạo mã giảm giá mới</span>
                </div>
                <Icons.ArrowRight className="w-3.5 h-3.5" />
              </NextLink>

              <NextLink
                href="/posts"
                className="w-full flex items-center justify-between p-3 rounded-xl bg-white hover:bg-[#f7efe5] text-[#2b251f] text-xs font-semibold transition-all border border-[#eedfca]"
              >
                <div className="flex items-center gap-2">
                  <Icons.Posts className="w-4 h-4 text-purple-600" />
                  <span>Đăng bài viết mới</span>
                </div>
                <Icons.ArrowRight className="w-3.5 h-3.5" />
              </NextLink>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
