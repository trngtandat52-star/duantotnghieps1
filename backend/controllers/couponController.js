const pool = require('../config/db');

let couponDateColumnsReady = false;
async function ensureCouponDateColumns() {
  if (couponDateColumnsReady) return;
  try {
    const [cols] = await pool.query(
      `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
       WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'coupons'
       AND COLUMN_NAME IN ('start_date', 'end_date')`
    );
    const existing = new Set(cols.map((c) => c.COLUMN_NAME));
    if (!existing.has('start_date')) {
      await pool.query('ALTER TABLE coupons ADD COLUMN start_date DATETIME DEFAULT NULL AFTER min_order_value');
    }
    if (!existing.has('end_date')) {
      await pool.query('ALTER TABLE coupons ADD COLUMN end_date DATETIME DEFAULT NULL AFTER start_date');
    }
    couponDateColumnsReady = true;
  } catch (err) {
    console.error('Lỗi ensureCouponDateColumns:', err.message);
  }
}

function normalizeDateBoundary(value, isEndOfDay) {
  if (!value) return null;
  const str = String(value).trim();
  if (!str) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
    return `${str} ${isEndOfDay ? '23:59:59' : '00:00:00'}`;
  }
  const parsed = new Date(str);
  if (Number.isNaN(parsed.getTime())) return null;
  const pad = (n) => String(n).padStart(2, '0');
  return `${parsed.getFullYear()}-${pad(parsed.getMonth() + 1)}-${pad(parsed.getDate())} ${pad(parsed.getHours())}:${pad(parsed.getMinutes())}:${pad(parsed.getSeconds())}`;
}

// [GET] /api/coupons/available - Danh sách mã giảm giá đang còn hiệu lực cho khách hàng chọn
exports.getAvailableCoupons = async (req, res) => {
  try {
    await ensureCouponDateColumns();
    const [rows] = await pool.query(
      `SELECT id, code, discount_type, discount_value, min_order_value, start_date, end_date
       FROM coupons
       WHERE is_active = 1
         AND (start_date IS NULL OR start_date <= NOW())
         AND (end_date IS NULL OR end_date >= NOW())
       ORDER BY min_order_value ASC, discount_value DESC`
    );
    return res.json({
      success: true,
      count: rows.length,
      data: rows.map((row) => ({
        ...row,
        discount_value: Number(row.discount_value) || 0,
        min_order_value: Number(row.min_order_value) || 0
      }))
    });
  } catch (error) {
    console.error('Lỗi getAvailableCoupons:', error);
    return res.status(500).json({
      success: false,
      message: 'Lỗi server khi lấy danh sách voucher khả dụng.',
      error: error.message
    });
  }
};

// [POST] /api/coupons/apply - Áp dụng mã giảm giá
exports.applyCoupon = async (req, res) => {
  try {
    await ensureCouponDateColumns();
    const { code, subtotal } = req.body;

    if (!code) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng cung cấp mã giảm giá.'
      });
    }

    const orderAmount = Number(subtotal) || 0;

    const [rows] = await pool.query(
      'SELECT * FROM coupons WHERE code = ? AND is_active = 1',
      [code.trim().toUpperCase()]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Mã giảm giá không tồn tại hoặc đã bị tạm dừng.'
      });
    }

    const coupon = rows[0];
    const now = new Date();

    if (coupon.start_date && now < new Date(coupon.start_date)) {
      return res.status(400).json({
        success: false,
        message: `Mã giảm giá chỉ bắt đầu áp dụng từ ngày ${new Date(coupon.start_date).toLocaleDateString('vi-VN')}.`
      });
    }

    if (coupon.end_date && now > new Date(coupon.end_date)) {
      return res.status(400).json({
        success: false,
        message: `Mã giảm giá đã hết hạn vào ngày ${new Date(coupon.end_date).toLocaleDateString('vi-VN')}.`
      });
    }

    if (orderAmount < Number(coupon.min_order_value)) {
      return res.status(400).json({
        success: false,
        message: `Đơn hàng tối thiểu phải từ ${new Intl.NumberFormat('vi-VN').format(coupon.min_order_value)}đ mới áp dụng được mã này.`
      });
    }

    let discountAmount = 0;
    if (coupon.discount_type === 'percent') {
      discountAmount = (orderAmount * Number(coupon.discount_value)) / 100;
    } else {
      discountAmount = Number(coupon.discount_value);
    }

    // Không giảm quá tổng tiền
    discountAmount = Math.min(discountAmount, orderAmount);

    return res.json({
      success: true,
      message: 'Áp dụng mã giảm giá thành công!',
      coupon: {
        code: coupon.code,
        discount_type: coupon.discount_type,
        discount_value: coupon.discount_value,
        discount_amount: discountAmount,
        start_date: coupon.start_date || null,
        end_date: coupon.end_date || null
      }
    });
  } catch (error) {
    console.error('Lỗi applyCoupon:', error);
    return res.status(500).json({
      success: false,
      message: 'Lỗi server khi kiểm tra mã giảm giá.',
      error: error.message
    });
  }
};

// [GET] /api/coupons - Danh sách tất cả mã giảm giá (Admin)
exports.getAllCoupons = async (req, res) => {
  try {
    await ensureCouponDateColumns();
    const [rows] = await pool.query('SELECT * FROM coupons ORDER BY id DESC');
    const normalized = rows.map((row) => ({
      ...row,
      min_order_amount: Number(row.min_order_value || 0)
    }));
    return res.json({
      success: true,
      count: normalized.length,
      data: normalized
    });
  } catch (error) {
    console.error('Lỗi getAllCoupons:', error);
    return res.status(500).json({
      success: false,
      message: 'Lỗi server khi lấy danh sách mã giảm giá.',
      error: error.message
    });
  }
};

// [POST] /api/coupons - Tạo mã giảm giá mới (Admin)
exports.createCoupon = async (req, res) => {
  try {
    await ensureCouponDateColumns();
    const {
      code,
      discount_type,
      discount_value,
      min_order_value,
      min_order_amount,
      start_date,
      end_date,
      is_active
    } = req.body;

    if (!code || discount_value === undefined) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng cung cấp Mã giảm giá và Giá trị giảm.'
      });
    }

    const finalType = discount_type === 'percent' ? 'percent' : 'fixed';
    const finalValue = Number(discount_value);
    if (!Number.isFinite(finalValue) || finalValue <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Giá trị giảm phải lớn hơn 0.'
      });
    }
    if (finalType === 'percent' && finalValue > 50) {
      return res.status(400).json({
        success: false,
        message: 'Mức giảm theo phần trăm tối đa là 50% (chỉ được nhập từ 1% đến 50%).'
      });
    }

    const startVal = normalizeDateBoundary(start_date, false);
    const endVal = normalizeDateBoundary(end_date, true);
    if (startVal && endVal && new Date(endVal) < new Date(startVal)) {
      return res.status(400).json({
        success: false,
        message: 'Ngày kết thúc phải lớn hơn hoặc bằng ngày bắt đầu.'
      });
    }

    const cleanCode = code.trim().toUpperCase();

    const [existing] = await pool.query('SELECT id FROM coupons WHERE code = ?', [cleanCode]);
    if (existing.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Mã giảm giá này đã tồn tại.'
      });
    }

    const minOrder = min_order_value !== undefined
      ? Number(min_order_value) || 0
      : (Number(min_order_amount) || 0);

    const [result] = await pool.query(
      `INSERT INTO coupons (code, discount_type, discount_value, min_order_value, start_date, end_date, is_active) 
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        cleanCode,
        discount_type === 'percent' ? 'percent' : 'fixed',
        Number(discount_value) || 0,
        minOrder,
        startVal,
        endVal,
        is_active !== undefined ? (is_active ? 1 : 0) : 1
      ]
    );

    return res.status(201).json({
      success: true,
      message: 'Tạo mã giảm giá thành công!',
      couponId: result.insertId
    });
  } catch (error) {
    console.error('Lỗi createCoupon:', error);
    return res.status(500).json({
      success: false,
      message: 'Lỗi server khi tạo mã giảm giá.',
      error: error.message
    });
  }
};

// [PUT] /api/coupons/:id - Cập nhật mã giảm giá (Admin)
exports.updateCoupon = async (req, res) => {
  try {
    await ensureCouponDateColumns();
    const couponId = req.params.id;
    const {
      code,
      discount_type,
      discount_value,
      min_order_value,
      min_order_amount,
      start_date,
      end_date,
      is_active
    } = req.body;

    const [existing] = await pool.query('SELECT * FROM coupons WHERE id = ?', [couponId]);
    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy mã giảm giá.'
      });
    }

    const finalType = discount_type
      ? (discount_type === 'percent' ? 'percent' : 'fixed')
      : existing[0].discount_type;
    const finalValue = discount_value !== undefined
      ? Number(discount_value)
      : Number(existing[0].discount_value);
    if (!Number.isFinite(finalValue) || finalValue <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Giá trị giảm phải lớn hơn 0.'
      });
    }
    if (finalType === 'percent' && finalValue > 50) {
      return res.status(400).json({
        success: false,
        message: 'Mức giảm theo phần trăm tối đa là 50% (chỉ được nhập từ 1% đến 50%).'
      });
    }

    const startVal = start_date !== undefined
      ? normalizeDateBoundary(start_date, false)
      : existing[0].start_date;
    const endVal = end_date !== undefined
      ? normalizeDateBoundary(end_date, true)
      : existing[0].end_date;

    if (startVal && endVal && new Date(endVal) < new Date(startVal)) {
      return res.status(400).json({
        success: false,
        message: 'Ngày kết thúc phải lớn hơn hoặc bằng ngày bắt đầu.'
      });
    }

    const cleanCode = code ? code.trim().toUpperCase() : existing[0].code;
    const minOrder = min_order_value !== undefined
      ? Number(min_order_value) || 0
      : (min_order_amount !== undefined ? Number(min_order_amount) || 0 : existing[0].min_order_value);

    await pool.query(
      `UPDATE coupons SET 
        code = ?,
        discount_type = COALESCE(?, discount_type),
        discount_value = COALESCE(?, discount_value),
        min_order_value = ?,
        start_date = ?,
        end_date = ?,
        is_active = COALESCE(?, is_active)
      WHERE id = ?`,
      [
        cleanCode,
        discount_type,
        discount_value !== undefined ? Number(discount_value) : existing[0].discount_value,
        minOrder,
        startVal,
        endVal,
        is_active !== undefined ? (is_active ? 1 : 0) : existing[0].is_active,
        couponId
      ]
    );

    return res.json({
      success: true,
      message: 'Cập nhật mã giảm giá thành công!'
    });
  } catch (error) {
    console.error('Lỗi updateCoupon:', error);
    return res.status(500).json({
      success: false,
      message: 'Lỗi server khi cập nhật mã giảm giá.',
      error: error.message
    });
  }
};

// [DELETE] /api/coupons/:id - Xóa mã giảm giá (Admin)
exports.deleteCoupon = async (req, res) => {
  try {
    const couponId = req.params.id;
    const [existing] = await pool.query('SELECT id FROM coupons WHERE id = ?', [couponId]);
    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy mã giảm giá.'
      });
    }

    await pool.query('DELETE FROM coupons WHERE id = ?', [couponId]);

    return res.json({
      success: true,
      message: 'Đã xóa mã giảm giá thành công!'
    });
  } catch (error) {
    console.error('Lỗi deleteCoupon:', error);
    return res.status(500).json({
      success: false,
      message: 'Lỗi server khi xóa mã giảm giá.',
      error: error.message
    });
  }
};

