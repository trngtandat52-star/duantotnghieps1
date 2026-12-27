const pool = require('../config/db');

let brandColumnsReadyPromise = null;
async function ensureBrandColumns() {
  if (!brandColumnsReadyPromise) {
    brandColumnsReadyPromise = (async () => {
      const checks = [
        { col: 'logo', ddl: 'ALTER TABLE brands ADD COLUMN logo VARCHAR(500) DEFAULT NULL' },
        { col: 'description', ddl: 'ALTER TABLE brands ADD COLUMN description TEXT DEFAULT NULL' },
        { col: 'status', ddl: "ALTER TABLE brands ADD COLUMN status VARCHAR(20) NOT NULL DEFAULT 'hien'" }
      ];
      for (const item of checks) {
        const [cols] = await pool.query(`SHOW COLUMNS FROM brands LIKE ?`, [item.col]);
        if (!cols || cols.length === 0) {
          await pool.query(item.ddl);
        }
      }
    })().catch((err) => {
      brandColumnsReadyPromise = null;
      throw err;
    });
  }
  return brandColumnsReadyPromise;
}

function slugify(text) {
  if (!text) return '';
  return text
    .toString()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

// [GET] /api/brands - Lấy tất cả thương hiệu kèm số lượng sản phẩm
exports.getAllBrands = async (req, res) => {
  try {
    await ensureBrandColumns();
    const query = `
      SELECT b.*, COUNT(p.id) as product_count
      FROM brands b
      LEFT JOIN products p ON b.id = p.brand_id
      GROUP BY b.id
      ORDER BY b.name ASC
    `;
    const [rows] = await pool.query(query);

    res.set('Cache-Control', 'no-store');
    return res.json({
      success: true,
      count: rows.length,
      data: rows
    });
  } catch (error) {
    console.error('Lỗi getAllBrands:', error);
    return res.status(500).json({
      success: false,
      message: 'Lỗi server khi lấy thương hiệu.',
      error: error.message
    });
  }
};

// [POST] /api/brands - Thêm thương hiệu mới (Admin)
exports.createBrand = async (req, res) => {
  try {
    await ensureBrandColumns();
    const { name, slug, logo, description, status } = req.body;
    if (!name || !String(name).trim()) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng nhập tên thương hiệu.'
      });
    }

    const cleanName = String(name).trim();
    const finalSlug = (slug && String(slug).trim()) ? slugify(slug) : slugify(cleanName);
    const finalStatus = status === 'an' ? 'an' : 'hien';

    const [dup] = await pool.query('SELECT id FROM brands WHERE slug = ? OR name = ?', [finalSlug, cleanName]);
    if (dup.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Tên hoặc slug thương hiệu này đã tồn tại.'
      });
    }

    const [result] = await pool.query(
      'INSERT INTO brands (name, slug, logo, description, status) VALUES (?, ?, ?, ?, ?)',
      [cleanName, finalSlug, logo ? String(logo).trim() : null, description ? String(description).trim() : null, finalStatus]
    );

    return res.status(201).json({
      success: true,
      message: 'Thêm thương hiệu thành công!',
      brandId: result.insertId
    });
  } catch (error) {
    console.error('Lỗi createBrand:', error);
    return res.status(500).json({
      success: false,
      message: 'Lỗi server khi thêm thương hiệu.',
      error: error.message
    });
  }
};

// [PUT] /api/brands/:id - Cập nhật thương hiệu (Admin)
exports.updateBrand = async (req, res) => {
  try {
    await ensureBrandColumns();
    const brandId = req.params.id;
    const { name, slug, logo, description, status } = req.body;

    const [existing] = await pool.query('SELECT * FROM brands WHERE id = ?', [brandId]);
    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy thương hiệu.'
      });
    }

    const cur = existing[0];
    const finalName = name !== undefined && String(name).trim() ? String(name).trim() : cur.name;
    const finalSlug = slug !== undefined && String(slug).trim() ? slugify(slug) : (name ? slugify(finalName) : cur.slug);
    const finalLogo = logo !== undefined ? (logo ? String(logo).trim() : null) : cur.logo;
    const finalDescription = description !== undefined ? (description ? String(description).trim() : null) : cur.description;
    const finalStatus = status !== undefined ? (status === 'an' ? 'an' : 'hien') : (cur.status || 'hien');

    await pool.query(
      'UPDATE brands SET name = ?, slug = ?, logo = ?, description = ?, status = ? WHERE id = ?',
      [finalName, finalSlug, finalLogo, finalDescription, finalStatus, brandId]
    );

    return res.json({
      success: true,
      message: 'Cập nhật thương hiệu thành công!'
    });
  } catch (error) {
    console.error('Lỗi updateBrand:', error);
    return res.status(500).json({
      success: false,
      message: 'Lỗi server khi cập nhật thương hiệu.',
      error: error.message
    });
  }
};

// [DELETE] /api/brands/:id - Xóa thương hiệu (Admin)
exports.deleteBrand = async (req, res) => {
  try {
    const brandId = req.params.id;
    const [existing] = await pool.query('SELECT id, name FROM brands WHERE id = ?', [brandId]);
    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy thương hiệu.'
      });
    }

    // Gỡ liên kết brand_id khỏi sản phẩm trước khi xóa để tránh lỗi khóa ngoại
    await pool.query('UPDATE products SET brand_id = NULL WHERE brand_id = ?', [brandId]);
    await pool.query('DELETE FROM brands WHERE id = ?', [brandId]);

    return res.json({
      success: true,
      message: `Đã xóa thương hiệu "${existing[0].name}" thành công.`
    });
  } catch (error) {
    console.error('Lỗi deleteBrand:', error);
    return res.status(500).json({
      success: false,
      message: 'Lỗi server khi xóa thương hiệu.',
      error: error.message
    });
  }
};
