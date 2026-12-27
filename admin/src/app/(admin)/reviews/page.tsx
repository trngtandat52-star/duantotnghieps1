'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { api, formatDate } from '@/lib/api';
import { ProductReview } from '@/lib/types';
import { Icons } from '@/components/Icons';
import { CustomSelect } from '@/components/CustomSelect';
import { useToast } from '@/context/ToastContext';

export default function ReviewsPage() {
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [ratingFilter, setRatingFilter] = useState('all');
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const { showToast } = useToast();

  const loadReviews = async () => {
    setLoading(true);
    try {
      const res = await api.reviews.getAll();
      if (res.success && Array.isArray(res.data)) {
        setReviews(res.data);
      } else {
        showToast(res.message || 'Không thể tải danh sách đánh giá', 'error');
      }
    } catch {
      showToast('Lỗi kết nối khi tải đánh giá', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReviews();
  }, []);

  const stats = useMemo(() => {
    const total = reviews.length;
    const avg =
      total > 0
        ? (reviews.reduce((sum, r) => sum + (Number(r.rating) || 0), 0) / total).toFixed(1)
        : '0.0';
    const fiveStar = reviews.filter((r) => Number(r.rating) === 5).length;
    const lowRating = reviews.filter((r) => Number(r.rating) <= 2).length;
    return { total, avg, fiveStar, lowRating };
  }, [reviews]);

  const filteredReviews = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return reviews.filter((r) => {
      const matchRating =
        ratingFilter === 'all' ? true : Number(r.rating) === Number(ratingFilter);
      const matchSearch =
        !q ||
        (r.product_name || '').toLowerCase().includes(q) ||
        (r.user_name || '').toLowerCase().includes(q) ||
        (r.comment || '').toLowerCase().includes(q);
      return matchRating && matchSearch;
    });
  }, [reviews, searchTerm, ratingFilter]);

  const handleDelete = async (review: ProductReview) => {
    const confirmed = window.confirm(
      `Bạn có chắc muốn xóa đánh giá ${review.rating} sao của "${review.user_name}"? Điểm trung bình của sản phẩm sẽ được tự động cập nhật lại.`
    );
    if (!confirmed) return;

    setDeletingId(review.id);
    try {
      const res = await api.reviews.delete(review.id);
      if (res.success) {
        setReviews((prev) => prev.filter((item) => item.id !== review.id));
        showToast('Đã xóa đánh giá và cập nhật lại điểm sản phẩm', 'success');
      } else {
        showToast(res.message || 'Không thể xóa đánh giá', 'error');
      }
    } catch {
      showToast('Lỗi máy chủ khi xóa đánh giá', 'error');
    } finally {
      setDeletingId(null);
    }
  };

  const renderStars = (rating: number) => {
    const rounded = Math.max(0, Math.min(5, Math.round(Number(rating) || 0)));
    return (
      <span className="inline-flex items-center gap-0.5 text-sm leading-none" aria-label={`${rounded} sao`}>
        {[1, 2, 3, 4, 5].map((star) => (
          <span key={star} className={star <= rounded ? 'text-[#d4952a]' : 'text-[#d9d2c7]'}>
            ★
          </span>
        ))}
      </span>
    );
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-[#e5e3dd] rounded-lg p-5">
        <div>
          <h2 className="text-lg font-bold text-[#1f1d1a] flex items-center gap-2">
            <Icons.Star className="w-5 h-5 text-[#c8963e]" />
            <span>Quản lý đánh giá sản phẩm</span>
          </h2>
          <p className="text-xs text-[#6e685f] mt-1">
            Theo dõi phản hồi của khách hàng trên từng mẫu đèn và xử lý bình luận không phù hợp.
          </p>
        </div>

        <button
          type="button"
          onClick={loadReviews}
          className="px-3.5 py-2 rounded-md border border-[#e5e3dd] bg-white hover:bg-[#f7f5f0] text-[#1f1d1a] font-semibold text-xs inline-flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          <Icons.Refresh className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Làm mới</span>
        </button>
      </div>

      {/* KPI Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#e5e3dd] rounded-lg p-4">
          <div className="text-xs text-[#6e685f] font-medium">Tổng số đánh giá</div>
          <div className="text-2xl font-bold text-[#1f1d1a] mt-1 font-mono">{stats.total}</div>
        </div>
        <div className="bg-white border border-[#e5e3dd] rounded-lg p-4">
          <div className="text-xs text-[#6e685f] font-medium">Điểm trung bình</div>
          <div className="text-2xl font-bold text-[#c8963e] mt-1 font-mono">{stats.avg} / 5</div>
        </div>
        <div className="bg-white border border-[#e5e3dd] rounded-lg p-4">
          <div className="text-xs text-[#6e685f] font-medium">Đánh giá 5 sao</div>
          <div className="text-2xl font-bold text-emerald-700 mt-1 font-mono">{stats.fiveStar}</div>
        </div>
        <div className="bg-white border border-[#e5e3dd] rounded-lg p-4">
          <div className="text-xs text-[#6e685f] font-medium">Cần chú ý (1–2 sao)</div>
          <div className="text-2xl font-bold text-rose-700 mt-1 font-mono">{stats.lowRating}</div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-white border border-[#e5e3dd] rounded-lg p-4">
        <div className="relative sm:col-span-2">
          <Icons.Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6e685f]" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Tìm theo tên sản phẩm, tên khách hàng hoặc nội dung bình luận..."
            className="w-full pl-10 pr-4 py-2 rounded-md bg-[#faf9f6] border border-[#e5e3dd] text-[#1f1d1a] placeholder-[#9c958c] text-xs focus:outline-none focus:border-[#1f1d1a]"
          />
        </div>

        <CustomSelect
          value={ratingFilter}
          onChange={(val) => setRatingFilter(val)}
          placeholder="Tất cả mức sao"
          options={[
            { value: 'all', label: 'Tất cả mức sao' },
            { value: '5', label: '5 sao' },
            { value: '4', label: '4 sao' },
            { value: '3', label: '3 sao' },
            { value: '2', label: '2 sao' },
            { value: '1', label: '1 sao' },
          ]}
        />
      </div>

      {/* Table */}
      <div className="bg-white border border-[#e5e3dd] rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-[#faf9f6] text-[#6e685f] border-b border-[#e5e3dd] font-semibold uppercase tracking-wider">
                <th className="py-3 px-4">Sản phẩm</th>
                <th className="py-3 px-3">Khách hàng</th>
                <th className="py-3 px-3">Số sao</th>
                <th className="py-3 px-3">Nội dung đánh giá</th>
                <th className="py-3 px-3">Thời gian</th>
                <th className="py-3 px-4 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#efede8]">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-[#6e685f]">
                    <Icons.Refresh className="w-5 h-5 animate-spin mx-auto text-[#c8963e] mb-2" />
                    <span>Đang tải danh sách đánh giá...</span>
                  </td>
                </tr>
              ) : filteredReviews.length > 0 ? (
                filteredReviews.map((r) => (
                  <tr key={r.id} className="hover:bg-[#faf9f6] transition-colors align-top">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2.5 max-w-[240px]">
                        {r.product_thumbnail && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={r.product_thumbnail}
                            alt={r.product_name || 'Sản phẩm'}
                            className="w-10 h-10 rounded-md object-cover border border-[#e5e3dd] shrink-0 bg-[#f7f5f0]"
                          />
                        )}
                        <div className="min-w-0">
                          <div className="font-semibold text-[#1f1d1a] line-clamp-2">
                            {r.product_name || `Sản phẩm #${r.product_id}`}
                          </div>
                          <div className="text-[11px] text-[#8c857b]">ID SP: #{r.product_id}</div>
                        </div>
                      </div>
                    </td>

                    <td className="py-3 px-3">
                      <div className="font-semibold text-[#1f1d1a]">{r.user_name || 'Khách hàng'}</div>
                    </td>

                    <td className="py-3 px-3 whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        {renderStars(r.rating)}
                        <span className="font-mono font-semibold text-[#1f1d1a]">{r.rating}/5</span>
                      </div>
                    </td>

                    <td className="py-3 px-3 max-w-md">
                      <p className="text-[#3a352f] leading-relaxed whitespace-pre-line">
                        {r.comment || <span className="italic text-[#9c958c]">Không có nhận xét kèm theo</span>}
                      </p>
                    </td>

                    <td className="py-3 px-3 text-[#6e685f] whitespace-nowrap">
                      {formatDate(r.created_at)}
                    </td>

                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        disabled={deletingId === r.id}
                        onClick={() => handleDelete(r)}
                        title="Xóa đánh giá spam"
                        className="p-2 rounded-md border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 transition-colors cursor-pointer disabled:opacity-50"
                      >
                        <Icons.Trash className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-[#6e685f]">
                    Chưa có đánh giá nào khớp với bộ lọc hiện tại.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
