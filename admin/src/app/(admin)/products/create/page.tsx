'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { api, formatCurrency } from '@/lib/api';
import { Brand, Category, Product, ProductVariant } from '@/lib/types';
import { Icons } from '@/components/Icons';
import { CustomSelect } from '@/components/CustomSelect';
import { useToast } from '@/context/ToastContext';

const PRESET_IMAGES = [
  { name: 'Đèn chùm Aurora', url: 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=600' },
  { name: 'Đèn thả Minimalist', url: 'https://images.unsplash.com/photo-1513694203232-719a280e022f?w=600' },
  { name: 'Đèn bàn Vintage', url: 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?w=600' },
  { name: 'Đèn ngủ Bắc Âu', url: 'https://images.unsplash.com/photo-1484154218962-a197022b5858?w=600' },
  { name: 'Đèn tường Luxury', url: 'https://images.unsplash.com/photo-1494526585095-c41746248156?w=600' },
];

function parseVariants(input: any, defaults: string[]): string[] {
  if (!input) return defaults;
  if (Array.isArray(input)) return input;
  try {
    const parsed = JSON.parse(input);
    if (Array.isArray(parsed)) return parsed;
  } catch {
    if (typeof input === 'string') {
      return input.split(',').map((s) => s.trim()).filter(Boolean);
    }
  }
  return defaults;
}

function ProductFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const editId = searchParams.get('id') || searchParams.get('edit');
  const isEditing = Boolean(editId);

  const { showToast } = useToast();

  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    name: '',
    sku: '',
    category_id: '',
    brand_id: '',
    price: '',
    original_price: '',
    stock: '10',
    thumbnail: 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=500',
    short_description: '',
    is_active: true,
    is_featured: false,
    is_hot: false,
  });

  // Danh sách ảnh phụ (Gallery)
  const [extraImages, setExtraImages] = useState<string[]>([]);
  const [newImageUrl, setNewImageUrl] = useState('');

  const handleAddExtraImage = () => {
    const trimmed = newImageUrl.trim();
    if (!trimmed) return;
    if (!/^https?:\/\//i.test(trimmed)) {
      showToast('Đường dẫn ảnh phụ cần bắt đầu bằng http:// hoặc https://', 'warning');
      return;
    }
    if (trimmed === formData.thumbnail.trim() || extraImages.includes(trimmed)) {
      showToast('Ảnh này đã có trong danh sách rồi', 'warning');
      return;
    }
    setExtraImages((prev) => [...prev, trimmed]);
    setNewImageUrl('');
  };

  const handleRemoveExtraImage = (idx: number) => {
    setExtraImages((prev) => prev.filter((_, i) => i !== idx));
  };

  // Biến thể sản phẩm theo đúng bảng ERD bien_the_san_pham
  type VariantDraft = {
    ma_sku: string;
    kich_thuoc: string;
    mau_sac: string;
    gia: string;
    so_luong_ton: string;
    trang_thai: 'hien' | 'an';
  };

  const SIZE_PRESETS = [
    '12W (Ø30cm)',
    '24W (Ø40cm)',
    '36W (Ø50cm)',
    '48W (Ø60cm)',
    '60W (Ø80cm)',
    '9W (Chống cận)',
    '5W (Đèn ngủ)',
  ];

  const COLOR_PRESETS = [
    'Vàng ấm (3000K)',
    'Trung tính (4000K)',
    'Trắng sáng (6500K)',
    'Đổi màu 3 chế độ',
    'Vàng đồng',
    'Đen mờ',
    'Trắng tinh tế',
  ];

  const [variants, setVariants] = useState<VariantDraft[]>([
    { ma_sku: 'LH-24W-VA', kich_thuoc: '24W (Ø40cm)', mau_sac: 'Vàng ấm (3000K)', gia: '0', so_luong_ton: '0', trang_thai: 'hien' },
  ]);
  const [existingSpecs, setExistingSpecs] = useState<Record<string, any>>({});

  // Phát hiện dòng biến thể bị trùng giá
  const duplicatePriceIndices = useMemo(() => {
    const duplicates = new Set<number>();
    if (variants.length <= 1) return duplicates;
    const priceToIdx = new Map<number, number[]>();
    variants.forEach((v, idx) => {
      const num = Number(v.gia);
      if (num > 0) {
        const list = priceToIdx.get(num) || [];
        list.push(idx);
        priceToIdx.set(num, list);
      }
    });
    priceToIdx.forEach((indices) => {
      if (indices.length > 1) {
        indices.forEach((i) => duplicates.add(i));
      }
    });
    return duplicates;
  }, [variants]);

  const handleVariantFieldChange = (index: number, field: keyof VariantDraft, value: string) => {
    setVariants((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, [field]: value } : item))
    );
  };

  const handleToggleVariantStatus = (index: number) => {
    setVariants((prev) =>
      prev.map((item, idx) =>
        idx === index ? { ...item, trang_thai: item.trang_thai === 'hien' ? 'an' : 'hien' } : item
      )
    );
  };

  const handleAddVariantRow = () => {
    const nextIdx = variants.length + 1;
    const prefix = (formData.sku || 'LH').trim().toUpperCase().slice(0, 12);
    setVariants((prev) => [
      ...prev,
      {
        ma_sku: `${prefix}-BT${nextIdx}`,
        kich_thuoc: SIZE_PRESETS[(nextIdx - 1) % SIZE_PRESETS.length] || '24W (Ø40cm)',
        mau_sac: COLOR_PRESETS[(nextIdx - 1) % COLOR_PRESETS.length] || 'Vàng ấm (3000K)',
        gia: '0',
        so_luong_ton: '0',
        trang_thai: 'hien',
      },
    ]);
  };

  const handleRemoveVariantRow = (index: number) => {
    if (variants.length <= 1) return;
    setVariants((prev) => prev.filter((_, idx) => idx !== index));
  };

  // Tải danh mục & dữ liệu sản phẩm nếu đang ở chế độ chỉnh sửa
  useEffect(() => {
    async function initData() {
      setLoading(true);
      try {
        const [catRes, brandRes] = await Promise.all([
          api.categories.getAll(),
          api.brands.getAll(),
        ]);
        if (catRes.success && catRes.data) {
          setCategories(catRes.data);
          if (!isEditing && catRes.data && catRes.data.length > 0) {
            setFormData((prev) => ({ ...prev, category_id: String(catRes.data![0].id) }));
          }
        }
        if (brandRes.success && brandRes.data) {
          setBrands(brandRes.data);
        }

        if (editId) {
          const prodRes = await api.products.getById(editId);
          if (prodRes.success && prodRes.data) {
            const p = prodRes.data;
            setFormData({
              name: p.name || '',
              sku: p.sku || '',
              category_id: p.category_id ? String(p.category_id) : '',
              brand_id: p.brand_id ? String(p.brand_id) : '',
              price: String(Number(p.price) || ''),
              original_price:
                Number(p.original_price) > Number(p.price)
                  ? String(Number(p.original_price))
                  : '',
              stock: String(p.stock ?? 10),
              thumbnail: p.thumbnail || '',
              short_description: p.short_description || '',
              is_active: Boolean(p.is_active),
              is_featured: Boolean(p.is_featured),
              is_hot: Boolean(p.is_hot),
            });

            // Nạp danh sách ảnh phụ từ p.images (loại bỏ ảnh đại diện để tránh trùng)
            const parsedImgs = parseVariants(p.images, []);
            const thumbTrimmed = (p.thumbnail || '').trim();
            const galleryExtras = Array.from(
              new Set(
                parsedImgs
                  .map((u) => (typeof u === 'string' ? u.trim() : ''))
                  .filter((u) => u && u !== thumbTrimmed)
              )
            );
            setExtraImages(galleryExtras);

            // Tải thông số kỹ thuật hiện có
            let parsedSpecs: Record<string, any> = {};
            if (p.specifications) {
              if (typeof p.specifications === 'string') {
                try {
                  parsedSpecs = JSON.parse(p.specifications);
                } catch {
                  parsedSpecs = {};
                }
              } else if (typeof p.specifications === 'object') {
                parsedSpecs = { ...p.specifications };
              }
              const restSpecs = { ...parsedSpecs };
              delete restSpecs._variant_prices;
              setExistingSpecs(restSpecs);
            }

            // Ưu tiên nạp biến thể từ bảng bien_the_san_pham (p.variants)
            if (Array.isArray(p.variants) && p.variants.length > 0) {
              setVariants(
                p.variants.map((v, idx) => ({
                  ma_sku: v.ma_sku || `${(p.sku || 'LH').toUpperCase()}-BT${idx + 1}`,
                  kich_thuoc: v.kich_thuoc || 'Tiêu chuẩn',
                  mau_sac: v.mau_sac || 'Mặc định',
                  gia: String(Number(v.gia) || Number(p.price) || 0),
                  so_luong_ton: String(Number(v.so_luong_ton) ?? 10),
                  trang_thai: v.trang_thai === 'an' ? 'an' : 'hien',
                }))
              );
            } else {
              const sizes = parseVariants(p.variants_size, ['24W (Ø40cm)', '36W (Ø50cm)', '48W (Ø60cm)']);
              const colors = parseVariants(p.variants_color, ['Vàng ấm (3000K)', 'Trung tính (4000K)', 'Trắng sáng (6500K)']);
              const savedPrices = parsedSpecs._variant_prices && typeof parsedSpecs._variant_prices === 'object'
                ? parsedSpecs._variant_prices
                : {};
              const basePrice = Number(p.price) || 500000;
              const prefix = (p.sku || 'LH').toUpperCase();
              setVariants(
                sizes.map((sz, idx) => {
                  const col = colors[idx % colors.length] || 'Vàng ấm (3000K)';
                  const savedVal = savedPrices[sz] ?? savedPrices[`${sz}|${col}`];
                  return {
                    ma_sku: `${prefix}-BT${idx + 1}`,
                    kich_thuoc: sz,
                    mau_sac: col,
                    gia: String(savedVal ? Number(savedVal) : basePrice + idx * 100000),
                    so_luong_ton: String(Math.max(1, Math.round((Number(p.stock) || 10) / Math.max(1, sizes.length)))),
                    trang_thai: 'hien',
                  };
                })
              );
            }
          } else {
            showToast('Không tìm thấy thông tin sản phẩm', 'error');
            router.push('/products');
          }
        }
      } catch {
        showToast('Lỗi khi tải dữ liệu ban đầu', 'error');
      } finally {
        setLoading(false);
      }
    }

    initData();
  }, [editId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.name.trim()) {
      showToast('Vui lòng nhập tên sản phẩm', 'warning');
      return;
    }

    // Kiểm tra từng biến thể theo chuẩn bảng bien_the_san_pham
    if (variants.length === 0) {
      showToast('Vui lòng thêm ít nhất 1 biến thể sản phẩm', 'warning');
      return;
    }

    const formattedVariants: ProductVariant[] = [];
    const numericVariantPrices: Record<string, number> = {};
    for (let i = 0; i < variants.length; i++) {
      const v = variants[i];
      const kichThuoc = v.kich_thuoc.trim();
      const mauSac = v.mau_sac.trim();
      const gia = Number(v.gia);
      const soLuongTon = Math.max(0, parseInt(v.so_luong_ton, 10) || 0);

      if (!kichThuoc || !mauSac) {
        showToast(`Vui lòng nhập đầy đủ kích thước và màu sắc cho biến thể #${i + 1}`, 'warning');
        return;
      }
      if (!gia || gia <= 0) {
        showToast(`Vui lòng nhập giá hợp lệ (> 0đ) cho biến thể #${i + 1} (${kichThuoc})`, 'warning');
        return;
      }

      formattedVariants.push({
        ma_sku: v.ma_sku.trim() || `${(formData.sku || 'LH').trim().toUpperCase()}-BT${i + 1}`,
        mau_sac: mauSac,
        kich_thuoc: kichThuoc,
        gia,
        so_luong_ton: soLuongTon,
        trang_thai: v.trang_thai === 'an' ? 'an' : 'hien',
      });
      numericVariantPrices[`${kichThuoc}|${mauSac}`] = gia;
      if (numericVariantPrices[kichThuoc] === undefined) {
        numericVariantPrices[kichThuoc] = gia;
      }
    }

    if (variants.length > 1 && duplicatePriceIndices.size > 0) {
      showToast(
        'Mỗi biến thể phải có một mức giá khác nhau! Vui lòng chỉnh lại các dòng báo "Trùng giá".',
        'warning'
      );
      return;
    }

    const activeVariants = formattedVariants.filter((v) => v.trang_thai === 'hien');
    const displayVariants = activeVariants.length > 0 ? activeVariants : formattedVariants;
    const uniqueSizes = Array.from(new Set(displayVariants.map((v) => v.kich_thuoc)));
    const uniqueColors = Array.from(new Set(displayVariants.map((v) => v.mau_sac)));
    const derivedPrice = Math.min(...displayVariants.map((v) => v.gia));
    const derivedStock = displayVariants.reduce((sum, v) => sum + v.so_luong_ton, 0);

    setSaving(true);
    try {
      const mainThumb = formData.thumbnail.trim();
      const allImages = Array.from(
        new Set([mainThumb, ...extraImages.map((u) => u.trim()).filter(Boolean)].filter(Boolean))
      );

      const payload: Partial<Product> = {
        name: formData.name.trim(),
        sku: formData.sku.trim() || undefined,
        category_id: formData.category_id ? Number(formData.category_id) : undefined,
        brand_id: formData.brand_id ? Number(formData.brand_id) : null,
        price: derivedPrice,
        original_price: formData.original_price && Number(formData.original_price) > 0 ? Number(formData.original_price) : 0,
        stock: derivedStock,
        thumbnail: mainThumb,
        images: JSON.stringify(allImages),
        short_description: formData.short_description.trim() || undefined,
        variants_size: JSON.stringify(uniqueSizes.length > 0 ? uniqueSizes : ['Tiêu chuẩn']),
        variants_color: JSON.stringify(uniqueColors.length > 0 ? uniqueColors : ['Mặc định']),
        variants: formattedVariants,
        specifications: {
          ...existingSpecs,
          _variant_prices: numericVariantPrices,
        },
        is_active: formData.is_active,
        is_featured: formData.is_featured,
        is_hot: formData.is_hot,
      };

      if (isEditing && editId) {
        const res = await api.products.update(Number(editId), payload);
        if (res.success) {
          showToast('Cập nhật sản phẩm & biến thể thành công!', 'success');
          router.push('/products');
        } else {
          showToast(res.message || 'Không thể cập nhật sản phẩm', 'error');
        }
      } else {
        const res = await api.products.create(payload);
        if (res.success) {
          showToast('Đã tạo mới sản phẩm đèn kèm biến thể thành công!', 'success');
          router.push('/products');
        } else {
          showToast(res.message || 'Không thể thêm sản phẩm', 'error');
        }
      }
    } catch {
      showToast('Lỗi máy chủ khi lưu sản phẩm', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] text-[#72675f] space-y-3">
        <Icons.Refresh className="w-8 h-8 animate-spin text-[#d6a963]" />
        <p className="text-sm font-medium">Đang chuẩn bị trang soạn thảo sản phẩm...</p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-6xl mx-auto pb-12">
      {/* Top Navigation & Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-[#eedfca] rounded-2xl p-6 shadow-sm">
        <div>
          <div className="flex items-center gap-2 text-xs text-[#a4998f] mb-1.5 font-medium">
            <Link href="/" className="hover:text-[#d6a963] transition-colors">Trang chủ</Link>
            <span>/</span>
            <Link href="/products" className="hover:text-[#d6a963] transition-colors">Quản lý sản phẩm</Link>
            <span>/</span>
            <span className="text-[#2b251f] font-semibold">
              {isEditing ? 'Chỉnh sửa sản phẩm' : 'Thêm sản phẩm mới'}
            </span>
          </div>
          <h1 className="text-2xl font-bold text-[#2b251f] flex items-center gap-2.5">
            <Icons.Products className="w-7 h-7 text-[#d6a963]" />
            <span>{isEditing ? 'Chỉnh sửa sản phẩm đèn' : 'Thêm sản phẩm mới'}</span>
          </h1>
          <p className="text-xs text-[#72675f] mt-1">
            {isEditing
              ? `Cập nhật thông tin và biến thể cho sản phẩm #${editId} trong cơ sở dữ liệu Lunihome`
              : 'Điền đầy đủ thông tin và các biến thể để niêm yết sản phẩm lên trang bán hàng'}
          </p>
        </div>

        {/* Action Buttons Top */}
        <div className="flex items-center gap-2.5">
          <Link
            href="/products"
            className="px-4 py-2.5 rounded-xl border border-[#eedfca] bg-[#fffdfa] hover:bg-[#f6ebd9] text-[#72675f] font-semibold text-xs flex items-center gap-2 transition-all"
          >
            <Icons.ArrowLeft className="w-4 h-4" />
            <span>Quay lại</span>
          </Link>
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#d6a963] to-[#b58636] hover:from-[#c5964e] hover:to-[#9f7228] text-[#2b251f] font-bold text-xs shadow-md shadow-[#d6a963]/25 flex items-center gap-2 transition-all cursor-pointer disabled:opacity-50"
          >
            {saving ? (
              <Icons.Refresh className="w-4 h-4 animate-spin text-[#2b251f]" />
            ) : (
              <Icons.Check className="w-4 h-4" />
            )}
            <span>{saving ? 'Đang lưu...' : isEditing ? 'Cập nhật sản phẩm' : 'Lưu sản phẩm'}</span>
          </button>
        </div>
      </div>

      {/* Main 2-Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* CỘT TRÁI: Thông tin chính (2/3 width) */}
        <div className="lg:col-span-2 space-y-6">
          {/* Card 1: Thông tin cơ bản */}
          <div className="bg-white border border-[#eedfca] rounded-2xl p-6 shadow-sm space-y-4">
            <h2 className="text-base font-bold text-[#2b251f] pb-3 border-b border-[#f2e7d7] flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[#d6a963]"></span>
              Thông tin cơ bản
            </h2>

            {/* Tên sản phẩm */}
            <div>
              <label className="block text-xs font-bold text-[#2b251f] mb-1.5">
                Tên sản phẩm đèn <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="VD: Đèn chùm pha lê cao cấp Lunihome Aurora..."
                className="w-full px-4 py-3 rounded-xl bg-[#fffdfa] border border-[#eedfca] text-[#2b251f] placeholder-[#a4998f] text-sm focus:outline-none focus:border-[#d6a963] focus:ring-2 focus:ring-[#d6a963]/20 transition-all font-medium"
              />
            </div>

            {/* Danh mục, Thương hiệu & Mã SKU */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#2b251f] mb-1.5">
                  Danh mục sản phẩm <span className="text-red-500">*</span>
                </label>
                <CustomSelect
                  value={formData.category_id}
                  onChange={(val) => setFormData({ ...formData, category_id: val })}
                  placeholder="-- Chọn danh mục đèn --"
                  options={[
                    { value: '', label: '-- Chọn danh mục đèn --' },
                    ...categories.map((c) => ({ value: String(c.id), label: c.name })),
                  ]}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#2b251f] mb-1.5">
                  Thương hiệu
                </label>
                <CustomSelect
                  value={formData.brand_id}
                  onChange={(val) => setFormData({ ...formData, brand_id: val })}
                  placeholder="-- Chọn thương hiệu --"
                  options={[
                    { value: '', label: '-- Chọn thương hiệu --' },
                    ...brands.map((b) => ({
                      value: String(b.id),
                      label: b.status === 'an' ? `${b.name} (Đang ẩn)` : b.name,
                    })),
                  ]}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#2b251f] mb-1.5">
                  Mã SKU sản phẩm
                </label>
                <input
                  type="text"
                  value={formData.sku}
                  onChange={(e) => setFormData({ ...formData, sku: e.target.value.toUpperCase() })}
                  placeholder="VD: LUNI-CR-01"
                  className="w-full px-4 py-2.5 rounded-xl bg-[#fffdfa] border border-[#eedfca] text-[#2b251f] font-mono placeholder-[#a4998f] text-xs focus:outline-none focus:border-[#d6a963] focus:ring-2 focus:ring-[#d6a963]/20"
                />
              </div>
            </div>

            {/* Giá gốc / Giá niêm yết để hiển thị gạch ngang & % giảm giá */}
            {(() => {
              const validPrices = variants
                .filter((v) => v.trang_thai === 'hien')
                .map((v) => Number(v.gia))
                .filter((n) => n > 0);
              const lowestPrice = validPrices.length > 0 ? Math.min(...validPrices) : 0;
              const origNum = Number(formData.original_price) || 0;
              const discountPct =
                origNum > 0 && lowestPrice > 0 && origNum > lowestPrice
                  ? Math.round(((origNum - lowestPrice) / origNum) * 100)
                  : 0;
              return (
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <label className="block text-xs font-bold text-[#2b251f]">
                      Giá gốc / Giá niêm yết (VNĐ){' '}
                      <span className="font-normal text-[#a4998f]">(Không bắt buộc)</span>
                    </label>
                    {discountPct > 0 && (
                      <span className="px-2 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200 text-[11px] font-bold">
                        Giảm -{discountPct}%
                      </span>
                    )}
                  </div>
                  <div className="relative">
                    <input
                      type="number"
                      min="0"
                      step="1000"
                      value={formData.original_price}
                      onChange={(e) => setFormData({ ...formData, original_price: e.target.value })}
                      placeholder="Để trống nếu không giảm giá (VD: 1590000)"
                      className="w-full px-4 py-2.5 pr-9 rounded-xl bg-[#fffdfa] border border-[#eedfca] text-[#2b251f] placeholder-[#a4998f] text-xs font-semibold focus:outline-none focus:border-[#d6a963] focus:ring-2 focus:ring-[#d6a963]/20"
                    />
                    <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-[#a4998f]">
                      ₫
                    </span>
                  </div>
                  <p className="text-[11px] text-[#72675f] mt-1">
                    {origNum > 0 && lowestPrice > 0 && origNum <= lowestPrice
                      ? 'Giá gốc cần lớn hơn giá bán biến thể để hiện gạch ngang và % giảm giá trên web.'
                      : 'Nhập cao hơn giá bán biến thể để trang sản phẩm tự động hiện giá gạch ngang và nhãn -% giảm giá.'}
                  </p>
                </div>
              );
            })()}

          </div>

          {/* Card 2: Biến thể sản phẩm theo đúng bảng ERD bien_the_san_pham */}
          <div className="bg-white border border-[#eedfca] rounded-2xl p-6 shadow-sm space-y-4">
            <div className="pb-3 border-b border-[#f2e7d7] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-[#2b251f] flex items-center gap-2 flex-wrap">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#d6a963]"></span>
                  <span>Biến thể sản phẩm (Giá & Kho hàng)</span>
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#f7efe5] text-[#b58636] border border-[#eedfca]">
                    {variants.length} biến thể
                  </span>
                </h2>
                <p className="text-[11px] text-[#72675f] mt-0.5">
                  Giá hiển thị và tổng tồn kho sản phẩm sẽ tự động tính từ các biến thể bên dưới — mỗi biến thể có giá khác nhau.
                </p>
              </div>
            </div>

            {duplicatePriceIndices.size > 0 && (
              <div className="px-3.5 py-2 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
                ⚠ Có {duplicatePriceIndices.size} biến thể đang bị trùng giá. Vui lòng nhập giá riêng cho từng dòng.
              </div>
            )}

            {/* Danh sách thẻ biến thể (dễ nhìn, không cần cuộn ngang, đầy đủ cột ERD) */}
            <div className="space-y-3">
              {variants.map((v, index) => {
                const numVal = Number(v.gia);
                const stockVal = Math.max(0, Number(v.so_luong_ton) || 0);
                const isDup = duplicatePriceIndices.has(index);
                const isInvalid = !numVal || numVal <= 0;
                const isCustomSize = !SIZE_PRESETS.includes(v.kich_thuoc);
                const isCustomColor = !COLOR_PRESETS.includes(v.mau_sac);

                return (
                  <div
                    key={index}
                    className={`rounded-xl border p-4 transition-all space-y-3 ${
                      isDup || isInvalid
                        ? 'bg-rose-50/50 border-rose-300'
                        : v.trang_thai === 'an'
                          ? 'bg-[#faf7f2] border-[#eedfca] opacity-80'
                          : 'bg-[#fffdfa] border-[#eedfca] hover:border-[#d6a963]'
                    }`}
                  >
                    {/* Thanh tiêu đề từng biến thể */}
                    <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#f2e7d7] flex-wrap">
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <span className="inline-flex items-center justify-center px-2.5 py-0.5 rounded-lg bg-[#f7efe5] text-[#9f7228] font-bold text-xs border border-[#e6d1b1]">
                          Biến thể #{index + 1}
                        </span>
                        {numVal > 0 && !isDup ? (
                          <span className="text-sm font-extrabold text-emerald-700">
                            {formatCurrency(numVal)}
                          </span>
                        ) : (
                          <span className="text-xs font-bold text-rose-600">
                            {isDup ? '⚠ Trùng giá với biến thể khác' : '⚠ Chưa nhập giá'}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleToggleVariantStatus(index)}
                          className={`px-3 py-1 rounded-full text-[11px] font-bold border transition-colors cursor-pointer ${
                            v.trang_thai === 'hien'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                              : 'bg-stone-100 text-stone-500 border-stone-200 hover:bg-stone-200'
                          }`}
                          title="Bấm để đổi trạng thái Hiển thị / Đang ẩn"
                        >
                          {v.trang_thai === 'hien' ? '● Hiển thị' : '○ Đang ẩn'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveVariantRow(index)}
                          disabled={variants.length <= 1}
                          title={variants.length <= 1 ? 'Cần giữ lại ít nhất 1 biến thể' : 'Xóa biến thể này'}
                          className="px-2.5 py-1 rounded-lg text-xs font-semibold text-[#a4998f] hover:text-rose-600 hover:bg-rose-50 disabled:opacity-30 transition-colors cursor-pointer"
                        >
                          Xóa ✕
                        </button>
                      </div>
                    </div>

                    {/* Hàng 1: Kích thước, Màu sắc, Mã SKU */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="space-y-1.5">
                        <label className="block text-[11px] font-bold text-[#72675f]">
                          Kích thước / Công suất
                        </label>
                        <CustomSelect
                          value={isCustomSize ? '__custom__' : v.kich_thuoc}
                          onChange={(val) => {
                            if (val === '__custom__') {
                              handleVariantFieldChange(index, 'kich_thuoc', '');
                            } else {
                              handleVariantFieldChange(index, 'kich_thuoc', val);
                            }
                          }}
                          placeholder="Chọn kích thước..."
                          options={[
                            ...SIZE_PRESETS.map((sizeOpt) => ({ value: sizeOpt, label: sizeOpt })),
                            { value: '__custom__', label: '+ Tự nhập kích thước khác...' },
                          ]}
                        />
                        {isCustomSize && (
                          <input
                            type="text"
                            value={v.kich_thuoc}
                            onChange={(e) => handleVariantFieldChange(index, 'kich_thuoc', e.target.value)}
                            placeholder="Nhập kích thước / công suất..."
                            className="w-full px-3 py-2 rounded-xl bg-white border border-[#d6a963] text-[#2b251f] font-semibold text-xs focus:outline-none focus:ring-2 focus:ring-[#d6a963]/20"
                          />
                        )}
                      </div>

                      <div className="space-y-1.5">
                        <label className="block text-[11px] font-bold text-[#72675f]">
                          Màu sắc / Ánh sáng
                        </label>
                        <CustomSelect
                          value={isCustomColor ? '__custom__' : v.mau_sac}
                          onChange={(val) => {
                            if (val === '__custom__') {
                              handleVariantFieldChange(index, 'mau_sac', '');
                            } else {
                              handleVariantFieldChange(index, 'mau_sac', val);
                            }
                          }}
                          placeholder="Chọn màu sắc..."
                          options={[
                            ...COLOR_PRESETS.map((colorOpt) => ({ value: colorOpt, label: colorOpt })),
                            { value: '__custom__', label: '+ Tự nhập màu khác...' },
                          ]}
                        />
                        {isCustomColor && (
                          <input
                            type="text"
                            value={v.mau_sac}
                            onChange={(e) => handleVariantFieldChange(index, 'mau_sac', e.target.value)}
                            placeholder="Nhập màu sắc / ánh sáng..."
                            className="w-full px-3 py-2 rounded-xl bg-white border border-[#d6a963] text-[#2b251f] text-xs focus:outline-none focus:ring-2 focus:ring-[#d6a963]/20"
                          />
                        )}
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-[#72675f] mb-1">
                          Mã SKU
                        </label>
                        <input
                          type="text"
                          value={v.ma_sku}
                          onChange={(e) => handleVariantFieldChange(index, 'ma_sku', e.target.value)}
                          placeholder="VD: LH-24W-VA"
                          className="w-full px-3 py-2 rounded-lg bg-white border border-[#eedfca] text-[#2b251f] font-mono text-xs focus:outline-none focus:border-[#d6a963] focus:ring-2 focus:ring-[#d6a963]/20"
                        />
                      </div>
                    </div>

                    {/* Hàng 2: Giá bán & Tồn kho */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-bold text-[#72675f] mb-1">
                          Giá bán riêng (VNĐ) <span className="text-red-500">*</span>
                        </label>
                        <div className="relative">
                          <input
                            type="number"
                            min="1"
                            step="1"
                            value={v.gia}
                            onChange={(e) => handleVariantFieldChange(index, 'gia', e.target.value)}
                            placeholder="Nhập giá biến thể..."
                            className={`w-full px-3 py-2 pr-8 rounded-lg text-sm font-bold focus:outline-none focus:ring-2 ${
                              isDup || isInvalid
                                ? 'bg-white border border-rose-400 text-rose-700 focus:border-rose-500 focus:ring-rose-200'
                                : 'bg-white border border-[#eedfca] text-[#2b251f] focus:border-[#d6a963] focus:ring-[#d6a963]/20'
                            }`}
                          />
                          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-[#a4998f]">
                            ₫
                          </span>
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-[#72675f] mb-1">
                          Số lượng tồn kho
                        </label>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleVariantFieldChange(index, 'so_luong_ton', String(Math.max(0, stockVal - 1)))}
                            className="w-9 h-9 rounded-lg bg-white border border-[#eedfca] hover:bg-[#f7efe5] text-[#2b251f] font-bold text-sm cursor-pointer"
                            title="Giảm 1"
                          >
                            −
                          </button>
                          <input
                            type="number"
                            min="0"
                            value={v.so_luong_ton}
                            onChange={(e) => handleVariantFieldChange(index, 'so_luong_ton', e.target.value)}
                            placeholder="10"
                            className="w-full px-3 py-2 rounded-lg bg-white border border-[#eedfca] text-[#2b251f] font-bold text-sm text-center focus:outline-none focus:border-[#d6a963] focus:ring-2 focus:ring-[#d6a963]/20"
                          />
                          <button
                            type="button"
                            onClick={() => handleVariantFieldChange(index, 'so_luong_ton', String(stockVal + 1))}
                            className="w-9 h-9 rounded-lg bg-white border border-[#eedfca] hover:bg-[#f7efe5] text-[#2b251f] font-bold text-sm cursor-pointer"
                            title="Tăng 1"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex items-center justify-between gap-2 flex-wrap">
              <button
                type="button"
                onClick={handleAddVariantRow}
                className="px-3.5 py-1.5 rounded-lg bg-[#fffdfa] hover:bg-[#f7efe5] text-[#9f7228] font-bold text-xs border border-dashed border-[#d6a963] transition-colors cursor-pointer"
              >
                + Thêm biến thể mới
              </button>
              <span className="text-[11px] text-[#a4998f]">
                Tổng tồn kho biến thể đang hiện:{' '}
                <strong className="text-[#2b251f]">
                  {variants
                    .filter((v) => v.trang_thai === 'hien')
                    .reduce((sum, v) => sum + (Math.max(0, Number(v.so_luong_ton) || 0)), 0)}
                </strong>{' '}
                sản phẩm
              </span>
            </div>
          </div>

          {/* Card 4: Mô tả chi tiết & Thông số đèn */}
          <div className="bg-white border border-[#eedfca] rounded-2xl p-6 shadow-sm space-y-4">
            <h2 className="text-base font-bold text-[#2b251f] pb-3 border-b border-[#f2e7d7] flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[#d6a963]"></span>
              Mô tả chi tiết & Thông số đèn
            </h2>

            <div>
              <label className="block text-xs font-bold text-[#2b251f] mb-1.5">
                Mô tả đặc điểm & kích thước
              </label>
              <textarea
                rows={5}
                value={formData.short_description}
                onChange={(e) => setFormData({ ...formData, short_description: e.target.value })}
                placeholder="Ví dụ: Thiết kế phong cách Bắc Âu hiện đại, khung kim loại mạ vàng cao cấp chống gỉ, kích thước đường kính 60cm, phù hợp cho phòng khách và bàn ăn..."
                className="w-full px-4 py-3 rounded-xl bg-[#fffdfa] border border-[#eedfca] text-[#2b251f] placeholder-[#a4998f] text-xs focus:outline-none focus:border-[#d6a963] focus:ring-2 focus:ring-[#d6a963]/20"
              />
            </div>
          </div>
        </div>

        {/* CỘT PHẢI: Hình ảnh & Cài đặt (1/3 width) */}
        <div className="space-y-6">
          {/* Card Hình ảnh sản phẩm */}
          <div className="bg-white border border-[#eedfca] rounded-2xl p-6 shadow-sm space-y-4">
            <h2 className="text-base font-bold text-[#2b251f] pb-3 border-b border-[#f2e7d7] flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[#d6a963]"></span>
              Ảnh đại diện sản phẩm
            </h2>

            {/* Preview hình ảnh */}
            <div className="relative aspect-square w-full rounded-xl overflow-hidden bg-[#fbf7f1] border-2 border-dashed border-[#eedfca] flex items-center justify-center group">
              {formData.thumbnail ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={formData.thumbnail}
                  alt="Xem trước sản phẩm"
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = 'https://placehold.co/400x400/F7EFE5/2B251F?text=Loi+Hinh+Anh';
                  }}
                />
              ) : (
                <div className="text-center p-4 text-[#a4998f]">
                  <Icons.Products className="w-12 h-12 mx-auto mb-2 opacity-40" />
                  <p className="text-xs">Chưa có ảnh đại diện</p>
                </div>
              )}

            </div>

            {/* Input URL */}
            <div>
              <label className="block text-xs font-bold text-[#2b251f] mb-1.5">
                Đường dẫn hình ảnh (URL) <span className="text-red-500">*</span>
              </label>
              <input
                type="url"
                required
                value={formData.thumbnail}
                onChange={(e) => setFormData({ ...formData, thumbnail: e.target.value })}
                placeholder="https://images.unsplash.com/..."
                className="w-full px-3.5 py-2 rounded-xl bg-[#fffdfa] border border-[#eedfca] text-[#2b251f] placeholder-[#a4998f] text-xs focus:outline-none focus:border-[#d6a963] focus:ring-2 focus:ring-[#d6a963]/20"
              />
            </div>

            {/* Thư viện ảnh mẫu */}
            <div>
              <label className="block text-[11px] font-semibold text-[#72675f] mb-1.5">
                Chọn nhanh ảnh mẫu đèn đẹp:
              </label>
              <div className="grid grid-cols-2 gap-2">
                {PRESET_IMAGES.map((preset) => (
                  <button
                    key={preset.name}
                    type="button"
                    onClick={() => setFormData({ ...formData, thumbnail: preset.url })}
                    className="p-1.5 rounded-lg border border-[#eedfca] bg-[#fffdfa] hover:bg-[#f6ebd9] text-left text-[11px] text-[#2b251f] truncate transition-colors flex items-center gap-1.5 cursor-pointer"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={preset.url} alt={preset.name} className="w-5 h-5 rounded object-cover" />
                    <span className="truncate">{preset.name}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Ảnh phụ sản phẩm (Gallery) */}
            <div className="pt-3 border-t border-[#f2e7d7] space-y-2.5">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-bold text-[#2b251f]">
                  Ảnh phụ sản phẩm{' '}
                  <span className="font-normal text-[#a4998f]">({extraImages.length} ảnh)</span>
                </label>
              </div>
              <div className="flex gap-2">
                <input
                  type="url"
                  value={newImageUrl}
                  onChange={(e) => setNewImageUrl(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddExtraImage();
                    }
                  }}
                  placeholder="Dán URL ảnh phụ (https://...)"
                  className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-[#fffdfa] border border-[#eedfca] text-[#2b251f] placeholder-[#a4998f] text-xs focus:outline-none focus:border-[#d6a963] focus:ring-2 focus:ring-[#d6a963]/20"
                />
                <button
                  type="button"
                  onClick={handleAddExtraImage}
                  className="px-3 py-2 rounded-xl bg-[#f7efe5] hover:bg-[#eedfca] text-[#2b251f] font-bold text-xs border border-[#eedfca] transition-colors shrink-0 cursor-pointer"
                >
                  + Thêm
                </button>
              </div>

              {extraImages.length > 0 && (
                <div className="grid grid-cols-3 gap-2 pt-1">
                  {extraImages.map((imgUrl, idx) => (
                    <div
                      key={`${imgUrl}-${idx}`}
                      className="relative aspect-square rounded-lg overflow-hidden border border-[#eedfca] bg-[#fbf7f1] group"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={imgUrl}
                        alt={`Ảnh phụ ${idx + 1}`}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src =
                            'https://placehold.co/200x200/F7EFE5/2B251F?text=Loi';
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveExtraImage(idx)}
                        title="Xóa ảnh phụ này"
                        className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/65 hover:bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center cursor-pointer transition-colors"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Card Cài đặt hiển thị & Phân loại */}
          <div className="bg-white border border-[#eedfca] rounded-2xl p-6 shadow-sm space-y-4">
            <h2 className="text-base font-bold text-[#2b251f] pb-3 border-b border-[#f2e7d7] flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[#d6a963]"></span>
              Trạng thái & Hiển thị
            </h2>

            <div className="space-y-3.5">
              {/* Hiển thị trên website */}
              <label className="flex items-start gap-3 p-3 rounded-xl bg-[#fffdfa] border border-[#eedfca] cursor-pointer hover:border-[#d6a963] transition-colors">
                <input
                  type="checkbox"
                  checked={formData.is_active}
                  onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                  className="mt-0.5 w-4 h-4 text-[#d6a963] rounded border-[#eedfca] focus:ring-[#d6a963]"
                />
                <div>
                  <div className="text-xs font-bold text-[#2b251f]">Hiển thị trên website</div>
                  <div className="text-[11px] text-[#72675f]">
                    Cho phép khách hàng nhìn thấy và mua sản phẩm này trên cửa hàng
                  </div>
                </div>
              </label>

              {/* Nổi bật */}
              <label className="flex items-start gap-3 p-3 rounded-xl bg-[#fffdfa] border border-[#eedfca] cursor-pointer hover:border-[#d6a963] transition-colors">
                <input
                  type="checkbox"
                  checked={formData.is_featured}
                  onChange={(e) => setFormData({ ...formData, is_featured: e.target.checked })}
                  className="mt-0.5 w-4 h-4 text-[#d6a963] rounded border-[#eedfca] focus:ring-[#d6a963]"
                />
                <div>
                  <div className="text-xs font-bold text-[#2b251f]">Sản phẩm nổi bật (Featured)</div>
                  <div className="text-[11px] text-[#72675f]">
                    Ưu tiên hiển thị tại trang chủ và banner nổi bật
                  </div>
                </div>
              </label>

            </div>
          </div>

          {/* Card Nút Lưu / Hủy */}
          <div className="bg-white border border-[#eedfca] rounded-2xl p-6 shadow-sm space-y-3">
            <button
              type="submit"
              disabled={saving}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-[#d6a963] to-[#b58636] hover:from-[#c5964e] hover:to-[#9f7228] text-[#2b251f] font-bold text-sm shadow-md shadow-[#d6a963]/25 flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50"
            >
              {saving ? (
                <Icons.Refresh className="w-4 h-4 animate-spin text-[#2b251f]" />
              ) : (
                <Icons.Check className="w-4 h-4" />
              )}
              <span>{saving ? 'Đang lưu sản phẩm...' : isEditing ? 'Cập nhật thay đổi' : 'Lưu sản phẩm mới'}</span>
            </button>

            <Link
              href="/products"
              className="w-full py-2.5 rounded-xl border border-[#eedfca] bg-[#fffdfa] hover:bg-[#f6ebd9] text-[#72675f] font-semibold text-xs flex items-center justify-center gap-2 transition-all"
            >
              <span>Hủy bỏ và quay lại</span>
            </Link>
          </div>
        </div>
      </div>
    </form>
  );
}

export default function CreateProductPage() {
  return (
    <Suspense
      fallback={
        <div className="flex flex-col items-center justify-center min-h-[400px] text-[#72675f] space-y-3">
          <Icons.Refresh className="w-8 h-8 animate-spin text-[#d6a963]" />
          <p className="text-sm font-medium">Đang tải...</p>
        </div>
      }
    >
      <ProductFormContent />
    </Suspense>
  );
}
