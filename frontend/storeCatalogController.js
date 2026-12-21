const pool = require('../config/storeDb');

function getPagination(query) {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, Number.parseInt(query.limit, 10) || 12));
  return { page, limit, offset: (page - 1) * limit };
}

function productSelect() {
  return `
    SELECT p.id,
           p.ten_san_pham AS name,
           p.slug,
           p.mo_ta_ngan AS short_description,
           p.mo_ta_chi_tiet AS description,
           p.cong_suat,
           p.loai_nguon_sang,
           p.mau_anh_sang,
           p.nhiet_do_mau,
           p.chat_lieu,
           p.dien_ap,
           p.kich_thuoc_tong_the,
           p.kieu_lap_dat,
           p.tuoi_tho,
           p.khong_gian_su_dung,
           p.noi_bat AS is_featured,
           p.trang_thai AS status,
           p.danh_muc_id AS category_id,
           p.thuong_hieu_id AS brand_id,
           p.created_at,
           p.so_luot_xem AS views,
           c.ten_danh_muc AS category_name,
           c.slug AS category_slug,
           b.ten_thuong_hieu AS brand_name,
           b.slug AS brand_slug,
           COALESCE((SELECT MIN(v.gia) FROM bien_the_san_pham v
                     WHERE v.san_pham_id = p.id AND v.trang_thai = 'hien'), 0) AS price,
           COALESCE((SELECT MAX(COALESCE(v.gia_goc, v.gia)) FROM bien_the_san_pham v
                     WHERE v.san_pham_id = p.id AND v.trang_thai = 'hien'), 0) AS original_price,
           COALESCE((SELECT SUM(v.so_luong_ton) FROM bien_the_san_pham v
                     WHERE v.san_pham_id = p.id AND v.trang_thai = 'hien'), 0) AS stock,
           (SELECT h.duong_dan_hinh FROM hinh_anh_san_pham h
            WHERE h.san_pham_id = p.id
            ORDER BY h.la_hinh_chinh DESC, h.thu_tu, h.id LIMIT 1) AS thumbnail,
           COALESCE((SELECT AVG(d.so_sao) FROM danh_gia d
                     WHERE d.san_pham_id = p.id AND d.trang_thai = 'hien'), 5) AS rating,
           (SELECT COUNT(*) FROM danh_gia d
            WHERE d.san_pham_id = p.id AND d.trang_thai = 'hien') AS review_count
    FROM san_pham p
    LEFT JOIN danh_muc_san_pham c ON c.id = p.danh_muc_id
    LEFT JOIN thuong_hieu b ON b.id = p.thuong_hieu_id`;
}

async function attachProductDetails(rows) {
  if (!rows.length) return rows;
  const ids = rows.map(row => row.id);
  const placeholders = ids.map(() => '?').join(',');
  const [variants] = await pool.query(
    `SELECT san_pham_id, id, mau_sac, kich_thuoc, gia, so_luong_ton
     FROM bien_the_san_pham
     WHERE trang_thai = 'hien' AND san_pham_id IN (${placeholders})
     ORDER BY id`,
    ids
  );
  const [images] = await pool.query(
    `SELECT san_pham_id, duong_dan_hinh, la_hinh_chinh, thu_tu
     FROM hinh_anh_san_pham
     WHERE san_pham_id IN (${placeholders})
     ORDER BY la_hinh_chinh DESC, thu_tu, id`,
    ids
  );
  const variantsByProduct = new Map();
  const imagesByProduct = new Map();

  for (const variant of variants) {
    const list = variantsByProduct.get(variant.san_pham_id) || [];
    list.push(variant);
    variantsByProduct.set(variant.san_pham_id, list);
  }
  for (const image of images) {
    const list = imagesByProduct.get(image.san_pham_id) || [];
    list.push(image.duong_dan_hinh);
    imagesByProduct.set(image.san_pham_id, list);
  }

  return rows.map(row => {
    const productVariants = variantsByProduct.get(row.id) || [];
    const productImages = imagesByProduct.get(row.id) || [];
    const specifications = {
      power: row.cong_suat || null,
      lightSource: row.loai_nguon_sang || null,
      lightColor: row.mau_anh_sang || null,
      colorTemperature: row.nhiet_do_mau || null,
      material: row.chat_lieu || null,
      voltage: row.dien_ap || null,
      dimensions: row.kich_thuoc_tong_the || null,
      installation: row.kieu_lap_dat || null,
      lifespan: row.tuoi_tho || null,
      usage: row.khong_gian_su_dung || null
    };

    return {
      ...row,
      is_active: row.status === 'hien' ? 1 : 0,
      is_hot: Number(row.is_featured) ? 1 : 0,
      rating: Number(row.rating) || 5,
      review_count: Number(row.review_count) || 0,
      stock: Number(row.stock) || 0,
      price: Number(row.price) || 0,
      original_price: Number(row.original_price) || Number(row.price) || 0,
      thumbnail: productImages[0] || row.thumbnail || '',
      images: productImages.length ? productImages : (row.thumbnail ? [row.thumbnail] : []),
      variants_size: [...new Set(productVariants.map(variant => variant.kich_thuoc).filter(Boolean))],
      variants_color: [...new Set(productVariants.map(variant => variant.mau_sac).filter(Boolean))],
      variants: productVariants.map(variant => ({
        id: variant.id,
        size: variant.kich_thuoc,
        color: variant.mau_sac,
        price: Number(variant.gia),
        stock: Number(variant.so_luong_ton)
      })),
      specifications
    };
  });
}

function buildProductFilters(query) {
  let where = ` WHERE p.trang_thai = 'hien'
                  AND EXISTS (SELECT 1 FROM bien_the_san_pham av
                              WHERE av.san_pham_id = p.id AND av.trang_thai = 'hien')`;
  const params = [];
  const keyword = String(query.search || query.q || '').trim();
  if (keyword) {
    const term = `%${keyword}%`;
    if (String(query.searchByName).toLowerCase() === 'true') {
      where += ' AND p.ten_san_pham LIKE ?';
      params.push(term);
    } else {
      where += ` AND (p.ten_san_pham LIKE ? OR p.mo_ta_ngan LIKE ? OR p.mo_ta_chi_tiet LIKE ?)`;
      params.push(term, term, term);
    }
  }

  if (query.category) {
    if (/^\d+$/.test(String(query.category))) {
      where += ' AND p.danh_muc_id = ?';
      params.push(Number(query.category));
    } else {
      where += ' AND (c.slug = ? OR c.ten_danh_muc LIKE ?)';
      params.push(String(query.category), `%${query.category}%`);
    }
  }
  if (query.brand) {
    if (/^\d+$/.test(String(query.brand))) {
      where += ' AND p.thuong_hieu_id = ?';
      params.push(Number(query.brand));
    } else {
      where += ' AND (b.slug = ? OR b.ten_thuong_hieu LIKE ?)';
      params.push(String(query.brand), `%${query.brand}%`);
    }
  }
  if (query.minPrice) {
    where += ` AND EXISTS (SELECT 1 FROM bien_the_san_pham pv
                           WHERE pv.san_pham_id = p.id AND pv.trang_thai = 'hien' AND pv.gia >= ?)`;
    params.push(Number(query.minPrice));
  }
  if (query.maxPrice) {
    where += ` AND EXISTS (SELECT 1 FROM bien_the_san_pham pv
                           WHERE pv.san_pham_id = p.id AND pv.trang_thai = 'hien' AND pv.gia <= ?)`;
    params.push(Number(query.maxPrice));
  }
  if (query.priceRange) {
    const range = String(query.priceRange).toLowerCase();
    if (range === 'under500') where += ' AND (SELECT MIN(v.gia) FROM bien_the_san_pham v WHERE v.san_pham_id=p.id AND v.trang_thai=\'hien\') < 500000';
    else if (range === '500to1000') where += ' AND (SELECT MIN(v.gia) FROM bien_the_san_pham v WHERE v.san_pham_id=p.id AND v.trang_thai=\'hien\') BETWEEN 500000 AND 1000000';
    else if (range === '1000to2000') where += ' AND (SELECT MIN(v.gia) FROM bien_the_san_pham v WHERE v.san_pham_id=p.id AND v.trang_thai=\'hien\') BETWEEN 1000000 AND 2000000';
    else if (range === 'above2000') where += ' AND (SELECT MIN(v.gia) FROM bien_the_san_pham v WHERE v.san_pham_id=p.id AND v.trang_thai=\'hien\') > 2000000';
  }
  if (query.is_featured !== undefined) {
    where += ' AND p.noi_bat = ?';
    params.push(query.is_featured === 'true' || query.is_featured === '1' ? 1 : 0);
  }

  return { where, params };
}

exports.getProducts = async (req, res) => {
  try {
    const { page, limit, offset } = getPagination(req.query);
    const { where, params } = buildProductFilters(req.query);
    const from = ` FROM san_pham p
      LEFT JOIN danh_muc_san_pham c ON c.id = p.danh_muc_id
      LEFT JOIN thuong_hieu b ON b.id = p.thuong_hieu_id`;
    const [countRows] = await pool.query(
      `SELECT COUNT(DISTINCT p.id) AS total${from}${where}`,
      params
    );

    const sort = {
      price_asc: 'price ASC',
      price_desc: 'price DESC',
      rating: 'rating DESC, review_count DESC',
      popular: 'views DESC',
      newest: 'p.created_at DESC, p.id DESC'
    }[req.query.sort] || 'p.created_at DESC, p.id DESC';
    const [rows] = await pool.query(
      `${productSelect()}${where} ORDER BY ${sort} LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );
    const products = await attachProductDetails(rows);
    const total = Number(countRows[0].total) || 0;
    return res.json({
      success: true,
      count: products.length,
      total,
      page,
      totalPages: Math.ceil(total / limit) || 1,
      data: products
    });
  } catch (error) {
    console.error('Lỗi lấy catalog từ database Lunihome:', error);
    return res.status(500).json({
      success: false,
      message: 'Không thể tải danh sách sản phẩm.'
    });
  }
};

exports.getProductDetail = async (req, res) => {
  try {
    const { slug } = req.params;
    const productId = /^\d+$/.test(slug) ? Number(slug) : null;
    const [rows] = await pool.query(
      `${productSelect()}
       WHERE p.trang_thai = 'hien' AND ${productId ? '(p.id = ? OR p.slug = ?)' : 'p.slug = ?'}
       LIMIT 1`,
      productId ? [productId, slug] : [slug]
    );
    if (!rows.length) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy sản phẩm.' });
    }

    const base = rows[0];
    await pool.query('UPDATE san_pham SET so_luot_xem = so_luot_xem + 1 WHERE id = ?', [base.id]);
    const [reviewRows] = await pool.query(
      `SELECT d.id, u.ho_ten AS user_name, d.so_sao AS rating,
              d.noi_dung AS comment, d.created_at
       FROM danh_gia d
       JOIN nguoi_dung u ON u.id = d.nguoi_dung_id
       WHERE d.san_pham_id = ? AND d.trang_thai = 'hien'
       ORDER BY d.created_at DESC`,
      [base.id]
    );
    const [relatedRows] = await pool.query(
      `${productSelect()}
       WHERE p.danh_muc_id = ? AND p.id <> ? AND p.trang_thai = 'hien'
       ORDER BY p.noi_bat DESC, p.id DESC LIMIT 4`,
      [base.category_id, base.id]
    );
    const [product, ...related] = await Promise.all([
      attachProductDetails([base]),
      attachProductDetails(relatedRows)
    ]);

    return res.json({
      success: true,
      data: product[0],
      reviews: reviewRows,
      related: related.flat()
    });
  } catch (error) {
    console.error('Lỗi lấy chi tiết sản phẩm Lunihome:', error);
    return res.status(500).json({ success: false, message: 'Không thể tải chi tiết sản phẩm.' });
  }
};

exports.addReview = async (req, res) => {
  try {
    const rating = Number(req.body.rating);
    const comment = String(req.body.comment || '').trim();
    if (!Number.isInteger(rating) || rating < 1 || rating > 5 || !comment) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng nhập nội dung và số sao từ 1 đến 5.'
      });
    }

    const [details] = await pool.query(
      `SELECT od.id AS order_detail_id, o.id AS order_id
       FROM chi_tiet_don_hang od
       JOIN don_hang o ON o.id = od.don_hang_id
       WHERE od.san_pham_id = ? AND o.nguoi_dung_id = ?
         AND o.trang_thai = 'da_giao'
         AND NOT EXISTS (
           SELECT 1 FROM danh_gia d
           WHERE d.nguoi_dung_id = o.nguoi_dung_id
             AND d.chi_tiet_don_hang_id = od.id
         )
       LIMIT 1`,
      [req.params.id, req.user.id]
    );
    if (!details.length) {
      return res.status(403).json({
        success: false,
        message: 'Chỉ khách đã nhận hàng mới có thể đánh giá sản phẩm này.'
      });
    }

    await pool.query(
      `INSERT INTO danh_gia
       (nguoi_dung_id, san_pham_id, don_hang_id, chi_tiet_don_hang_id, so_sao, noi_dung)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [req.user.id, req.params.id, details[0].order_id, details[0].order_detail_id, rating, comment]
    );
    return res.status(201).json({
      success: true,
      message: 'Cảm ơn bạn đã gửi đánh giá sản phẩm.'
    });
  } catch (error) {
    console.error('Lỗi lưu đánh giá sản phẩm:', error);
    return res.status(500).json({ success: false, message: 'Không thể lưu đánh giá.' });
  }
};

exports.getCategories = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT c.id, c.ten_danh_muc AS name, c.slug, c.mo_ta AS description,
              c.hinh_anh AS image, c.danh_muc_cha_id AS parent_id,
              c.thu_tu AS sort_order,
              (SELECT COUNT(*) FROM san_pham p
               WHERE p.danh_muc_id = c.id AND p.trang_thai = 'hien') AS product_count
       FROM danh_muc_san_pham c
       WHERE c.trang_thai = 'hien'
       ORDER BY c.thu_tu, c.id`
    );
    return res.json({ success: true, count: rows.length, data: rows });
  } catch (error) {
    console.error('Lỗi lấy danh mục Lunihome:', error);
    return res.status(500).json({ success: false, message: 'Không thể tải danh mục.' });
  }
};

exports.getCategory = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT c.id, c.ten_danh_muc AS name, c.slug, c.mo_ta AS description,
              c.hinh_anh AS image,
              (SELECT COUNT(*) FROM san_pham p
               WHERE p.danh_muc_id = c.id AND p.trang_thai = 'hien') AS product_count
       FROM danh_muc_san_pham c
       WHERE c.slug = ? AND c.trang_thai = 'hien'`,
      [req.params.slug]
    );
    if (!rows.length) return res.status(404).json({ success: false, message: 'Không tìm thấy danh mục.' });
    return res.json({ success: true, data: rows[0] });
  } catch (error) {
    console.error('Lỗi lấy chi tiết danh mục:', error);
    return res.status(500).json({ success: false, message: 'Không thể tải danh mục.' });
  }
};

exports.getBrands = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT id, ten_thuong_hieu AS name, slug, hinh_anh AS logo,
              mo_ta AS description
       FROM thuong_hieu WHERE trang_thai = 'hien' ORDER BY thu_tu, id`
    );
    return res.json({ success: true, count: rows.length, data: rows });
  } catch (error) {
    console.error('Lỗi lấy thương hiệu:', error);
    return res.status(500).json({ success: false, message: 'Không thể tải thương hiệu.' });
  }
};

exports.getBanners = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT id, ten_banner AS title, hinh_anh AS image,
              lien_ket AS link, thu_tu AS sort_order
       FROM banner WHERE trang_thai = 'hien' ORDER BY thu_tu, id`
    );
    return res.json({ success: true, count: rows.length, data: rows });
  } catch (error) {
    console.error('Lỗi lấy banner:', error);
    return res.status(500).json({ success: false, message: 'Không thể tải banner.' });
  }
};

exports.getStores = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT id, ten_cua_hang AS name, dia_chi AS address,
              so_dien_thoai AS phone, email, gio_mo_cua AS opening_hours,
              toa_do_vi_do AS latitude, toa_do_kinh_do AS longitude,
              lien_ket_ban_do AS map_link
       FROM cua_hang WHERE trang_thai = 'hien' ORDER BY thu_tu, id`
    );
    return res.json({ success: true, count: rows.length, data: rows });
  } catch (error) {
    console.error('Lỗi lấy cửa hàng:', error);
    return res.status(500).json({ success: false, message: 'Không thể tải danh sách cửa hàng.' });
  }
};

exports.getPosts = async (req, res) => {
  try {
    const { page, limit, offset } = getPagination(req.query);
    const params = [];
    let where = ` WHERE p.trang_thai = 'da_dang'
                    AND (p.thoi_diem_dang IS NULL OR p.thoi_diem_dang <= CURRENT_TIMESTAMP)`;
    const search = String(req.query.search || req.query.q || '').trim();
    if (search) {
      const term = `%${search}%`;
      where += ' AND (p.tieu_de LIKE ? OR p.mo_ta_ngan LIKE ? OR p.noi_dung LIKE ?)';
      params.push(term, term, term);
    }
    const [countRows] = await pool.query(
      `SELECT COUNT(*) AS total FROM bai_viet p${where}`,
      params
    );
    const [rows] = await pool.query(
      `SELECT p.id, p.tieu_de AS title, p.slug, p.hinh_anh AS thumbnail,
              p.mo_ta_ngan AS excerpt, p.noi_dung AS content,
              p.so_luot_xem AS views, p.created_at,
              c.ten_danh_muc AS category
       FROM bai_viet p
       LEFT JOIN danh_muc_bai_viet c ON c.id = p.danh_muc_bai_viet_id
       ${where}
       ORDER BY COALESCE(p.thoi_diem_dang, p.created_at) DESC, p.id DESC
       LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );
    const total = Number(countRows[0].total) || 0;
    return res.json({ success: true, count: rows.length, total, page, totalPages: Math.ceil(total / limit) || 1, data: rows });
  } catch (error) {
    console.error('Lỗi lấy bài viết:', error);
    return res.status(500).json({ success: false, message: 'Không thể tải bài viết.' });
  }
};

exports.getPost = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT p.id, p.tieu_de AS title, p.slug, p.hinh_anh AS thumbnail,
              p.mo_ta_ngan AS excerpt, p.noi_dung AS content,
              p.so_luot_xem AS views, p.created_at,
              c.ten_danh_muc AS category
       FROM bai_viet p
       LEFT JOIN danh_muc_bai_viet c ON c.id = p.danh_muc_bai_viet_id
       WHERE p.slug = ? AND p.trang_thai = 'da_dang'
         AND (p.thoi_diem_dang IS NULL OR p.thoi_diem_dang <= CURRENT_TIMESTAMP)
       LIMIT 1`,
      [req.params.slug]
    );
    if (!rows.length) return res.status(404).json({ success: false, message: 'Không tìm thấy bài viết.' });
    await pool.query('UPDATE bai_viet SET so_luot_xem = so_luot_xem + 1 WHERE id = ?', [rows[0].id]);
    const [related] = await pool.query(
      `SELECT id, tieu_de AS title, slug, mo_ta_ngan AS excerpt
       FROM bai_viet
       WHERE id <> ? AND trang_thai = 'da_dang'
         AND (thoi_diem_dang IS NULL OR thoi_diem_dang <= CURRENT_TIMESTAMP)
       ORDER BY COALESCE(thoi_diem_dang, created_at) DESC, id DESC
       LIMIT 3`,
      [rows[0].id]
    );
    return res.json({ success: true, data: rows[0], related });
  } catch (error) {
    console.error('Lỗi lấy chi tiết bài viết:', error);
    return res.status(500).json({ success: false, message: 'Không thể tải bài viết.' });
  }
};
