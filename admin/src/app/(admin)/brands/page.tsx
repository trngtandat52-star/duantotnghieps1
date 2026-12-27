'use client';

import React, { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { Brand } from '@/lib/types';
import { Icons } from '@/components/Icons';
import { CustomSelect } from '@/components/CustomSelect';
import { useToast } from '@/context/ToastContext';

export default function BrandsPage() {
  const [brands, setBrands] = useState<Brand[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingBrand, setEditingBrand] = useState<Brand | null>(null);
  const [saving, setSaving] = useState(false);

  // Form fields
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [logo, setLogo] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState('hien');

  const { showToast } = useToast();

  const loadBrands = async () => {
    setLoading(true);
    try {
      const res = await api.brands.getAll();
      if (res.success && res.data) {
        setBrands(res.data);
      } else {
        showToast(res.message || 'Không thể tải danh sách thương hiệu', 'error');
      }
    } catch {
      showToast('Lỗi kết nối khi tải thương hiệu', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBrands();
  }, []);

  const openCreateModal = () => {
    setEditingBrand(null);
    setName('');
    setSlug('');
    setLogo('');
    setDescription('');
    setStatus('hien');
    setIsModalOpen(true);
  };

  const openEditModal = (brand: Brand) => {
    setEditingBrand(brand);
    setName(brand.name || '');
    setSlug(brand.slug || '');
    setLogo(brand.logo || '');
    setDescription(brand.description || '');
    setStatus(brand.status === 'an' ? 'an' : 'hien');
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      showToast('Vui lòng nhập tên thương hiệu', 'error');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        slug: slug.trim() || undefined,
        logo: logo.trim() || null,
        description: description.trim() || null,
        status,
      };

      const res = editingBrand
        ? await api.brands.update(editingBrand.id, payload)
        : await api.brands.create(payload);

      if (res.success) {
        showToast(
          editingBrand ? 'Cập nhật thương hiệu thành công!' : 'Thêm thương hiệu mới thành công!',
          'success'
        );
        setIsModalOpen(false);
        loadBrands();
      } else {
        showToast(res.message || 'Không thể lưu thương hiệu', 'error');
      }
    } catch {
      showToast('Lỗi kết nối khi lưu thương hiệu', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (brand: Brand) => {
    const nextStatus = brand.status === 'an' ? 'hien' : 'an';
    try {
      const res = await api.brands.update(brand.id, { status: nextStatus });
      if (res.success) {
        showToast(
          nextStatus === 'hien' ? 'Đã mở hiển thị thương hiệu!' : 'Đã ẩn thương hiệu khỏi website!',
          'success'
        );
        setBrands((prev) =>
          prev.map((b) => (b.id === brand.id ? { ...b, status: nextStatus } : b))
        );
      } else {
        showToast(res.message || 'Không thể đổi trạng thái', 'error');
      }
    } catch {
      showToast('Lỗi kết nối khi đổi trạng thái', 'error');
    }
  };

  const handleDelete = async (brand: Brand) => {
    if (!window.confirm(`Bạn có chắc muốn xóa thương hiệu "${brand.name}"? Các sản phẩm thuộc thương hiệu này sẽ không bị xóa.`)) {
      return;
    }
    try {
      const res = await api.brands.delete(brand.id);
      if (res.success) {
        showToast('Đã xóa thương hiệu thành công!', 'success');
        setBrands((prev) => prev.filter((b) => b.id !== brand.id));
      } else {
        showToast(res.message || 'Không thể xóa thương hiệu', 'error');
      }
    } catch {
      showToast('Lỗi kết nối khi xóa thương hiệu', 'error');
    }
  };

  const filteredBrands = brands.filter((b) => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return true;
    return (
      b.name.toLowerCase().includes(q) ||
      (b.slug && b.slug.toLowerCase().includes(q))
    );
  });

  return (
    <div className="space-y-5 max-w-6xl mx-auto">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-[#e5e3dd] rounded-lg p-5">
        <div>
          <h2 className="text-lg font-bold text-[#1f1d1a]">Quản lý thương hiệu</h2>
          <p className="text-xs text-[#6b665f] mt-1">
            Tổng cộng: <strong className="text-[#1f1d1a] font-mono">{brands.length}</strong> thương hiệu trong hệ thống
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative">
            <Icons.Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#8c867d]" />
            <input
              type="text"
              placeholder="Tìm thương hiệu..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9 pr-3 py-2 rounded-lg bg-[#f6f6f4] border border-[#e5e3dd] text-xs text-[#1f1d1a] focus:outline-none focus:border-[#23201d] w-52"
            />
          </div>

          <button
            onClick={openCreateModal}
            className="px-4 py-2 rounded-lg bg-[#23201d] hover:bg-[#3a342e] text-white font-semibold text-xs flex items-center gap-2 transition-colors cursor-pointer"
          >
            <Icons.Plus className="w-4 h-4" />
            <span>Thêm thương hiệu</span>
          </button>
        </div>
      </div>

      {/* Brands Table */}
      <div className="bg-white border border-[#e5e3dd] rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-[#f6f6f4] text-[#6b665f] border-b border-[#e5e3dd] font-semibold uppercase tracking-wider">
                <th className="py-3 px-4">Thương hiệu</th>
                <th className="py-3 px-3">Đường dẫn (Slug)</th>
                <th className="py-3 px-3">Số sản phẩm</th>
                <th className="py-3 px-3">Trạng thái</th>
                <th className="py-3 px-4 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#eceae4]">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-[#6b665f]">
                    <Icons.Refresh className="w-5 h-5 animate-spin mx-auto mb-2 text-[#23201d]" />
                    <span>Đang tải danh sách thương hiệu...</span>
                  </td>
                </tr>
              ) : filteredBrands.length > 0 ? (
                filteredBrands.map((brand) => {
                  const isHidden = brand.status === 'an';
                  return (
                    <tr key={brand.id} className={`hover:bg-[#faf9f7] transition-colors ${isHidden ? 'opacity-70' : ''}`}>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          {brand.logo ? (
                            <img
                              src={brand.logo}
                              alt={brand.name}
                              className="w-10 h-10 rounded-lg object-contain bg-[#f6f6f4] border border-[#e5e3dd] p-1 shrink-0"
                            />
                          ) : (
                            <div className="w-10 h-10 rounded-lg bg-[#f1f0ec] border border-[#e5e3dd] flex items-center justify-center font-bold text-[#3d3934] shrink-0">
                              {brand.name.slice(0, 2).toUpperCase()}
                            </div>
                          )}
                          <div>
                            <div className="font-semibold text-[#1f1d1a]">{brand.name}</div>
                            {brand.description && (
                              <div className="text-[11px] text-[#7b756d] truncate max-w-xs mt-0.5">
                                {brand.description}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3 font-mono text-[#6b665f]">{brand.slug}</td>
                      <td className="py-3 px-3">
                        <span className="px-2 py-0.5 rounded-md bg-[#f1f0ec] text-[#1f1d1a] font-mono font-semibold">
                          {brand.product_count ?? 0}
                        </span>
                      </td>
                      <td className="py-3 px-3">
                        {isHidden ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold bg-[#f1f0ec] text-[#6b665f]">
                            Đã ẩn
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            Đang hiển thị
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            onClick={() => openEditModal(brand)}
                            title="Chỉnh sửa"
                            className="p-1.5 rounded-md border border-[#e5e3dd] text-[#3d3934] hover:bg-[#f1f0ec] transition-colors cursor-pointer"
                          >
                            <Icons.Edit className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleToggleStatus(brand)}
                            title={isHidden ? 'Hiện thương hiệu' : 'Ẩn thương hiệu'}
                            className="p-1.5 rounded-md border border-[#e5e3dd] text-[#3d3934] hover:bg-[#f1f0ec] transition-colors cursor-pointer"
                          >
                            {isHidden ? <Icons.Eye className="w-3.5 h-3.5 text-emerald-700" /> : <Icons.EyeOff className="w-3.5 h-3.5 text-[#7b756d]" />}
                          </button>
                          <button
                            onClick={() => handleDelete(brand)}
                            title="Xóa thương hiệu"
                            className="p-1.5 rounded-md border border-rose-200 text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                          >
                            <Icons.Trash className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-[#6b665f]">
                    Không tìm thấy thương hiệu nào.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create / Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="bg-white border border-[#e5e3dd] rounded-xl w-full max-w-md shadow-xl animate-slide-up">
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#e5e3dd]">
              <h3 className="text-sm font-bold text-[#1f1d1a]">
                {editingBrand ? 'Cập nhật thương hiệu' : 'Thêm thương hiệu mới'}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1 rounded-md text-[#6b665f] hover:bg-[#f1f0ec] cursor-pointer"
              >
                <Icons.Close className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#3d3934] mb-1.5">
                  Tên thương hiệu <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ví dụ: Philips, Rạng Đông, LumiHome..."
                  className="w-full px-3 py-2 rounded-lg border border-[#e5e3dd] text-xs text-[#1f1d1a] focus:outline-none focus:border-[#23201d]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#3d3934] mb-1.5">
                  Đường dẫn (Slug)
                </label>
                <input
                  type="text"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  placeholder="Để trống sẽ tự tạo từ tên thương hiệu"
                  className="w-full px-3 py-2 rounded-lg border border-[#e5e3dd] text-xs text-[#1f1d1a] font-mono focus:outline-none focus:border-[#23201d]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#3d3934] mb-1.5">
                  Link ảnh Logo (tùy chọn)
                </label>
                <input
                  type="url"
                  value={logo}
                  onChange={(e) => setLogo(e.target.value)}
                  placeholder="https://..."
                  className="w-full px-3 py-2 rounded-lg border border-[#e5e3dd] text-xs text-[#1f1d1a] focus:outline-none focus:border-[#23201d]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#3d3934] mb-1.5">
                  Mô tả ngắn
                </label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Giới thiệu ngắn về thương hiệu..."
                  className="w-full px-3 py-2 rounded-lg border border-[#e5e3dd] text-xs text-[#1f1d1a] focus:outline-none focus:border-[#23201d]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#3d3934] mb-1.5">
                  Trạng thái hiển thị
                </label>
                <CustomSelect
                  value={status}
                  onChange={(val) => setStatus(val)}
                  options={[
                    { value: 'hien', label: 'Hiển thị (Công khai trên cửa hàng)' },
                    { value: 'an', label: 'Ẩn (Tạm ngưng hiển thị)' },
                  ]}
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#eceae4]">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-[#e5e3dd] text-xs font-semibold text-[#5c574f] hover:bg-[#f1f0ec] cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-lg bg-[#23201d] hover:bg-[#3a342e] text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
                >
                  {saving ? 'Đang lưu...' : editingBrand ? 'Lưu thay đổi' : 'Thêm thương hiệu'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
