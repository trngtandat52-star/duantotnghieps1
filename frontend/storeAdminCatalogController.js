const pool = require('../config/storeDb');

const DEFAULT_IMAGE = 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=900&q=80';
const DEFAULT_SIZES = ['Tiêu chuẩn'];
const DEFAULT_COLORS = ['Trắng'];

function slugify(value) {
  return String(value || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

function parseList(value, fallback = []) {
  if (Array.isArray(value)) return value.map(String).map(item => item.trim()).filter(Boolean);
  if (typeof value !== 'string' || !value.trim()) return fallback;
  try {
    const parsed = JSON.parse(value);
    if (Array.isArray(parsed)) return parsed.map(String).map(item => item.trim()).filter(Boolean);
  } catch {
    return value.split(',').map(item => item.trim()).filter(Boolean);
  }
  return fallback;
}

function uniqueList(values, fallback) {
  const result = [...new Set(parseList(values, fallback))];
  return result.length ? result : fallback;
}

function distributeStock(total, count) {
  const quantity = Math.max(0, Math.floor(Number(total) || 0));
  const base = Math.floor(quantity / count);
  const remainder = quantity % count;
  return Array.from({ length: count }, (_, index) => base + (index < remainder ? 1 : 0));
}

function productSelect() {
  return `
    SELECT p.id, p.ten_san_pham AS name, p.slug,
           p.mo_ta_ngan AS short_description,
           p.mo_ta_chi_tiet AS description,
           p.danh_muc_id AS category_id, p.thuong_hieu_id AS brand_id,
           p.noi_bat AS is_featured, p.trang_thai AS store_status,
           p.created_at, p.so_luot_xem AS views,
           c.ten_danh_muc AS category_name, c.slug AS category_slug,
           b.ten_thuong_hieu AS brand_name, b.slug AS brand_slug,
           COALESCE((SELECT MIN(v.gia) FROM bien_the_san_pham v
                     WHERE v.san_pham_id = p.id AND v.trang_thai = 'hien'), 0) AS price,
           COALESCE((SELECT MAX(COALESCE(v.gia_goc, v.gia)) FROM bien_the_san_pham v
                     WHERE v.san_pham_id = p.id AND v.trang_thai = 'hien'), 0) AS original_price,
           COALESCE((SELECT SUM(v.so_luong_ton) FROM bien_the_san_pham v
                     WHERE v.san_pham_id = p.id AND v.trang_thai = 'hien'), 0) AS stock,
           (SELECT SUBSTRING_INDEX(v.ma_sku, CONCAT('-', p.id, '-'), 1) FROM bien_the_san_pham v
            WHERE v.san_pham_id = p.id AND v.trang_thai = 'hien'
            ORDER BY v.id LIMIT 1) AS sku,
           (SELECT h.duong_dan_hinh FROM hinh_anh_san_pham h
            WHERE h.san_pham_id = p.id
            ORDER BY h.la_hinh_chinh DESC, h.thu_tu, h.id LIMIT 1) AS thumbnail,
           (SELECT AVG(d.so_sao) FROM danh_gia d
            WHERE d.san_pham_id = p.id AND d.trang_thai = 'hien') AS rating,
           (SELECT COUNT(*) FROM danh_gia d
            WHERE d.san_pham_id = p.id AND d.trang_thai = 'hien') AS review_count,
           p.cong_suat, p.loai_nguon_sang, p.mau_anh_sang, p.nhiet_do_mau,
           p.chat_lieu, p.dien_ap, p.kich_thuoc_tong_the, p.kieu_lap_dat,
           p.tuoi_tho, p.khong_gian_su_dung
    FROM san_pham p
    LEFT JOIN danh_muc_san_pham c ON c.id = p.danh_muc_id
    LEFT JOIN thuong_hieu b ON b.id = p.thuong_hieu_id`;
}

async function attachProductDetails(rows) {
  if (!rows.length) return rows;
  const ids = rows.map(row => row.id);
  const placeholders = ids.map(() => '?').join(',');
  const [variants] = await pool.query(
    `SELECT san_pham_id, id, ma_sku, mau_sac, kich_thuoc, gia, gia_goc, so_luong_ton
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
    return {
      ...row,
      is_active: row.store_status === 'hien' ? 1 : 0,
      is_featured: Number(row.is_featured) ? 1 : 0,
      is_hot: Number(row.is_featured) ? 1 : 0,
      price: Number(row.price) || 0,
      original_price: Number(row.original_price) || Number(row.price) || 0,
      stock: Number(row.stock) || 0,
      rating: Number(row.rating) || 5,
      review_count: Number(row.review_count) || 0,
      thumbnail: productImages[0] || row.thumbnail || '',
      images: productImages.length ? productImages : (row.thumbnail ? [row.thumbnail] : []),
      variants_size: [...new Set(productVariants.map(item => item.kich_thuoc).filter(Boolean))],
      variants_color: [...new Set(productVariants.map(item => item.mau_sac).filter(Boolean))],
      variants: productVariants.map(item => ({
        id: item.id,
        sku: item.ma_sku,
        size: item.kich_thuoc,
        color: item.mau_sac,
        price: Number(item.gia),
        original_price: Number(item.gia_goc) || Number(item.gia),
        stock: Number(item.so_luong_ton)
      })),
      specifications: {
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
      }
    };
  });
}

function buildProductFilters(query) {
  let where = ' WHERE 1=1';
  const params = [];
  const showAll = query.include_hidden === 'true' || query.status === 'all';
  if (query.status === 'hidden' || query.is_active === '0') {
    where += ` AND p.trang_thai = 'an'`;
  } else if (query.status === 'active' || query.is_active === '1') {
    where += ` AND p.trang_thai = 'hien'`;
  } else if (!showAll) {
    where += ` AND p.trang_thai = 'hien'`;
  }
  if (!showAll && query.status !== 'hidden') {
    where += ` AND EXISTS (SELECT 1 FROM bien_the_san_pham av
                           WHERE av.san_pham_id = p.id AND av.trang_thai = 'hien')`;
  }

  const keyword = String(query.search || query.q || '').trim();
  if (keyword) {
    const term = `%${keyword}%`;
    if (String(query.searchByName).toLowerCase() === 'true') {
      where += ' AND p.ten_san_pham LIKE ?';
      params.push(term);
    } else {
      where += ' AND (p.ten_san_pham LIKE ? OR p.mo_ta_ngan LIKE ? OR p.mo_ta_chi_tiet LIKE ?)';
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
  const featured = query.is_featured !== undefined ? query.is_featured : query.is_hot;
  if (featured !== undefined) {
    where += ' AND p.noi_bat = ?';
    params.push(featured === 'true' || featured === '1' ? 1 : 0);
  }
  return { where, params };
}

function getPagination(query) {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const limit = Math.min(500, Math.max(1, Number.parseInt(query.limit, 10) || 12));
  return { page, limit, offset: (page - 1) * limit };
}

async function resolveBrandId(connection, requestedId) {
  if (requestedId) {
    const [rows] = await connection.query(
      'SELECT id FROM thuong_hieu WHERE id = ? AND trang_thai = ? LIMIT 1',
      [requestedId, 'hien']
    );
    if (!rows.length) throw Object.assign(new Error('Thương hiệu không tồn tại hoặc đang ẩn.'), { status: 400 });
    return rows[0].id;
  }
  const [rows] = await connection.query(
    "SELECT id FROM thuong_hieu WHERE trang_thai = 'hien' ORDER BY thu_tu, id LIMIT 1"
  );
  if (!rows.length) throw Object.assign(new Error('Cần tạo ít nhất một thương hiệu trước khi thêm sản phẩm.'), { status: 400 });
  return rows[0].id;
}

async function saveVariants(connection, productId, data, existingVariants = []) {
  const sizes = uniqueList(data.variants_size, DEFAULT_SIZES);
  const colors = uniqueList(data.variants_color, DEFAULT_COLORS);
  const combinations = sizes.flatMap(size => colors.map(color => ({ size, color })));
  const stockValues = distributeStock(data.stock, combinations.length);
  const price = Math.max(0, Number(data.price) || 0);
  const originalPrice = Math.max(price, Number(data.original_price) || price);
  const skuBase = String(data.sku || `LH-${productId}`).trim().slice(0, 70);

  await connection.query(
    "UPDATE bien_the_san_pham SET trang_thai = 'an' WHERE san_pham_id = ? AND trang_thai = 'hien'",
    [productId]
  );
  for (let index = 0; index < combinations.length; index += 1) {
    const combination = combinations[index];
    const current = existingVariants.find(item =>
      item.kich_thuoc === combination.size && item.mau_sac === combination.color
    );
    const sku = `${skuBase}-${productId}-${index + 1}`.slice(0, 100);
    if (current) {
      await connection.query(
        `UPDATE bien_the_san_pham
         SET ma_sku = ?, gia = ?, gia_goc = ?, so_luong_ton = ?, trang_thai = 'hien'
         WHERE id = ?`,
        [sku, price, originalPrice, stockValues[index], current.id]
      );
    } else {
      await connection.query(
        `INSERT INTO bien_the_san_pham
         (san_pham_id, ma_sku, mau_sac, kich_thuoc, gia, gia_goc, so_luong_ton, trang_thai)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'hien')`,
        [productId, sku, combination.color, combination.size, price, originalPrice, stockValues[index]]
      );
    }
  }
}

async function saveImages(connection, productId, values, thumbnail, productName) {
  const images = uniqueList(values, []);
  const finalImages = thumbnail
    ? [thumbnail, ...images.filter(image => image !== thumbnail)]
    : images;
  await connection.query('DELETE FROM hinh_anh_san_pham WHERE san_pham_id = ?', [productId]);
  for (let index = 0; index < finalImages.length; index += 1) {
    await connection.query(
      `INSERT INTO hinh_anh_san_pham
       (san_pham_id, duong_dan_hinh, alt_hinh, la_hinh_chinh, thu_tu)
       VALUES (?, ?, ?, ?, ?)`,
      [productId, finalImages[index], productName, index === 0 ? 1 : 0, index + 1]
    );
  }
}

exports.getProducts = async (req, res) => {
  try {
    const { page, limit, offset } = getPagination(req.query);
    const { where, params } = buildProductFilters(req.query);
    const joins = ` FROM san_pham p
      LEFT JOIN danh_muc_san_pham c ON c.id = p.danh_muc_id
      LEFT JOIN thuong_hieu b ON b.id = p.thuong_hieu_id`;
    const [countRows] = await pool.query(
      `SELECT COUNT(DISTINCT p.id) AS total${joins}${where}`,
      params
    );
    const sort = {
      price_asc: 'price ASC',
      price_desc: 'price DESC',
      rating: 'rating DESC, review_count DESC',
      popular: 'views DESC'
    }[req.query.sort] || 'p.created_at DESC, p.id DESC';
    const [rows] = await pool.query(
      `${productSelect()}${where} ORDER BY ${sort} LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );
    const data = await attachProductDetails(rows);
    const total = Number(countRows[0].total) || 0;
    return res.json({ success: true, count: data.length, total, page, totalPages: Math.ceil(total / limit) || 1, data });
  } catch (error) {
    console.error('Lỗi lấy sản phẩm quản trị từ database cửa hàng:', error);
    return res.status(500).json({ success: false, message: 'Không thể tải danh sách sản phẩm.' });
  }
};

exports.getProductDetail = async (req, res) => {
  try {
    const isId = /^\d+$/.test(req.params.slug);
    const [rows] = await pool.query(
      `${productSelect()} WHERE ${isId ? 'p.id = ?' : 'p.slug = ?'} LIMIT 1`,
      [isId ? Number(req.params.slug) : req.params.slug]
    );
    if (!rows.length) return res.status(404).json({ success: false, message: 'Không tìm thấy sản phẩm.' });
    const [product] = await attachProductDetails(rows);
    return res.json({ success: true, data: product });
  } catch (error) {
    console.error('Lỗi lấy chi tiết sản phẩm quản trị:', error);
    return res.status(500).json({ success: false, message: 'Không thể tải chi tiết sản phẩm.' });
  }
};

exports.createProduct = async (req, res) => {
  let connection;
  let transactionStarted = false;
  try {
    connection = await pool.getConnection();
    const data = req.body;
    const name = String(data.name || '').trim();
    const price = Number(data.price);
    const categoryId = Number(data.category_id);
    if (!name || !Number.isFinite(price) || price <= 0 || !Number.isInteger(categoryId) || categoryId <= 0) {
      return res.status(400).json({ success: false, message: 'Vui lòng cung cấp tên, danh mục và giá bán hợp lệ.' });
    }
    const slug = data.slug ? slugify(data.slug) : `${slugify(name)}-${Date.now()}`;
    const thumbnail = String(data.thumbnail || DEFAULT_IMAGE).trim();
    if (data.stock === undefined) data.stock = 10;
    const [categories] = await connection.query(
      "SELECT id FROM danh_muc_san_pham WHERE id = ? AND trang_thai = 'hien' LIMIT 1",
      [categoryId]
    );
    if (!categories.length) return res.status(400).json({ success: false, message: 'Danh mục không tồn tại hoặc đang ẩn.' });

    await connection.beginTransaction();
    transactionStarted = true;
    const brandId = await resolveBrandId(connection, data.brand_id);
    const specifications = data.specifications && typeof data.specifications === 'object' ? data.specifications : {};
    const [result] = await connection.query(
      `INSERT INTO san_pham
       (danh_muc_id, thuong_hieu_id, ten_san_pham, slug, mo_ta_ngan, mo_ta_chi_tiet,
        cong_suat, loai_nguon_sang, mau_anh_sang, nhiet_do_mau, chat_lieu, dien_ap,
        kich_thuoc_tong_the, kieu_lap_dat, tuoi_tho, khong_gian_su_dung, noi_bat, trang_thai)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        categoryId, brandId, name, slug, data.short_description || null, data.description || null,
        specifications.power || null, specifications.lightSource || null,
        specifications.lightColor || null, specifications.colorTemperature || null,
        specifications.material || null, specifications.voltage || null,
        specifications.dimensions || null, specifications.installation || null,
        specifications.lifespan || null, specifications.usage || null,
        data.is_featured || data.is_hot ? 1 : 0, data.is_active !== undefined && !Boolean(Number(data.is_active)) ? 'an' : 'hien'
      ]
    );
    const productId = result.insertId;
    await saveVariants(connection, productId, data);
    await saveImages(connection, productId, data.images, thumbnail, name);
    await connection.commit();
    transactionStarted = false;
    return res.status(201).json({ success: true, message: 'Thêm sản phẩm mới thành công!', productId });
  } catch (error) {
    if (transactionStarted) await connection.rollback();
    console.error('Lỗi tạo sản phẩm quản trị:', error);
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ success: false, message: 'Slug hoặc mã SKU sản phẩm đã tồn tại.' });
    }
    return res.status(error.status || 500).json({ success: false, message: error.message || 'Lỗi server khi thêm sản phẩm.' });
  } finally {
    if (connection) connection.release();
  }
};

exports.updateProduct = async (req, res) => {
  let connection;
  let transactionStarted = false;
  try {
    connection = await pool.getConnection();
    const productId = Number(req.params.id);
    const [rows] = await connection.query('SELECT * FROM san_pham WHERE id = ? LIMIT 1', [productId]);
    if (!rows.length) return res.status(404).json({ success: false, message: 'Không tìm thấy sản phẩm.' });
    const current = rows[0];
    const [existingVariants] = await connection.query(
      'SELECT id, ma_sku, mau_sac, kich_thuoc, gia, gia_goc, so_luong_ton, trang_thai FROM bien_the_san_pham WHERE san_pham_id = ? ORDER BY id',
      [productId]
    );
    const data = req.body;
    const name = data.name === undefined ? current.ten_san_pham : String(data.name).trim();
    const slug = data.slug ? slugify(data.slug) : (data.name ? slugify(data.name) : current.slug);
    const categoryId = data.category_id === undefined ? current.danh_muc_id : Number(data.category_id);
    const brandId = data.brand_id === undefined ? current.thuong_hieu_id : Number(data.brand_id);
    const [categories] = await connection.query(
      'SELECT id FROM danh_muc_san_pham WHERE id = ? LIMIT 1',
      [categoryId]
    );
    if (!categories.length) return res.status(400).json({ success: false, message: 'Danh mục không tồn tại.' });
    const [brands] = await connection.query('SELECT id FROM thuong_hieu WHERE id = ? LIMIT 1', [brandId]);
    if (!brands.length) return res.status(400).json({ success: false, message: 'Thương hiệu không tồn tại.' });

    await connection.beginTransaction();
    transactionStarted = true;
    const specifications = data.specifications && typeof data.specifications === 'object' ? data.specifications : {};
    await connection.query(
      `UPDATE san_pham SET
       danh_muc_id = ?, thuong_hieu_id = ?, ten_san_pham = ?, slug = ?,
       mo_ta_ngan = ?, mo_ta_chi_tiet = ?, noi_bat = ?, trang_thai = ?,
       cong_suat = COALESCE(?, cong_suat), loai_nguon_sang = COALESCE(?, loai_nguon_sang),
       mau_anh_sang = COALESCE(?, mau_anh_sang), nhiet_do_mau = COALESCE(?, nhiet_do_mau),
       chat_lieu = COALESCE(?, chat_lieu), dien_ap = COALESCE(?, dien_ap),
       kich_thuoc_tong_the = COALESCE(?, kich_thuoc_tong_the),
       kieu_lap_dat = COALESCE(?, kieu_lap_dat), tuoi_tho = COALESCE(?, tuoi_tho),
       khong_gian_su_dung = COALESCE(?, khong_gian_su_dung)
       WHERE id = ?`,
      [
        categoryId, brandId, name, slug,
        data.short_description === undefined ? current.mo_ta_ngan : data.short_description,
        data.description === undefined ? current.mo_ta_chi_tiet : data.description,
        data.is_featured !== undefined || data.is_hot !== undefined
          ? (data.is_featured || data.is_hot ? 1 : 0)
          : current.noi_bat,
        data.is_active === undefined ? current.trang_thai : (Boolean(Number(data.is_active)) ? 'hien' : 'an'),
        specifications.power || null, specifications.lightSource || null,
        specifications.lightColor || null, specifications.colorTemperature || null,
        specifications.material || null, specifications.voltage || null,
        specifications.dimensions || null, specifications.installation || null,
        specifications.lifespan || null, specifications.usage || null,
        productId
      ]
    );

    const variantDataChanged = ['variants_size', 'variants_color', 'price', 'original_price', 'stock', 'sku']
      .some(key => data[key] !== undefined);
    if (variantDataChanged) {
      if (data.variants_size === undefined) {
        data.variants_size = [...new Set(existingVariants.filter(item => item.trang_thai === 'hien').map(item => item.kich_thuoc).filter(Boolean))];
      }
      if (data.variants_color === undefined) {
        data.variants_color = [...new Set(existingVariants.filter(item => item.trang_thai === 'hien').map(item => item.mau_sac).filter(Boolean))];
      }
      const activeVariants = existingVariants.filter(item => item.trang_thai === 'hien');
      if (data.price === undefined) {
        data.price = activeVariants.length ? Math.min(...activeVariants.map(item => Number(item.gia) || 0)) : 0;
      }
      if (data.stock === undefined) {
        data.stock = activeVariants.reduce((sum, item) => sum + Number(item.so_luong_ton || 0), 0);
      }
      if (data.sku === undefined) data.sku = activeVariants[0]?.ma_sku;
      if (data.original_price === undefined) {
        data.original_price = activeVariants.length
          ? Math.max(...activeVariants.map(item => Number(item.gia_goc) || Number(item.gia) || 0))
          : data.price;
      }
      await saveVariants(connection, productId, data, existingVariants);
    }
    if (data.images !== undefined || data.thumbnail !== undefined) {
      const [currentImages] = await connection.query(
        `SELECT duong_dan_hinh FROM hinh_anh_san_pham
         WHERE san_pham_id = ? ORDER BY la_hinh_chinh DESC, thu_tu, id`,
        [productId]
      );
      const imageValues = data.images !== undefined
        ? data.images
        : data.thumbnail
          ? [data.thumbnail, ...currentImages.map(image => image.duong_dan_hinh).filter(image => image !== data.thumbnail)]
          : currentImages.map(image => image.duong_dan_hinh);
      const thumbnail = data.thumbnail
        || (data.images !== undefined ? parseList(data.images, [])[0] : null)
        || currentImages[0]?.duong_dan_hinh
        || DEFAULT_IMAGE;
      await saveImages(connection, productId, imageValues, thumbnail, name);
    }
    await connection.commit();
    transactionStarted = false;
    return res.json({ success: true, message: 'Cập nhật sản phẩm thành công!' });
  } catch (error) {
    if (transactionStarted) await connection.rollback();
    console.error('Lỗi cập nhật sản phẩm quản trị:', error);
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ success: false, message: 'Slug hoặc mã SKU sản phẩm đã tồn tại.' });
    }
    return res.status(error.status || 500).json({ success: false, message: error.message || 'Lỗi server khi cập nhật sản phẩm.' });
  } finally {
    if (connection) connection.release();
  }
};

exports.deleteProduct = async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT id FROM san_pham WHERE id = ? LIMIT 1', [req.params.id]);
    if (!rows.length) return res.status(404).json({ success: false, message: 'Không tìm thấy sản phẩm.' });
    await pool.query("UPDATE san_pham SET trang_thai = 'an' WHERE id = ?", [req.params.id]);
    return res.json({ success: true, message: 'Sản phẩm đã được ẩn khỏi cửa hàng.', is_active: 0 });
  } catch (error) {
    console.error('Lỗi ẩn sản phẩm:', error);
    return res.status(500).json({ success: false, message: 'Không thể ẩn sản phẩm.' });
  }
};

exports.toggleVisibility = async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT id, ten_san_pham, trang_thai FROM san_pham WHERE id = ? LIMIT 1', [req.params.id]);
    if (!rows.length) return res.status(404).json({ success: false, message: 'Không tìm thấy sản phẩm.' });
    const active = req.body && req.body.is_active !== undefined
      ? Boolean(Number(req.body.is_active))
      : rows[0].trang_thai !== 'hien';
    await pool.query('UPDATE san_pham SET trang_thai = ? WHERE id = ?', [active ? 'hien' : 'an', req.params.id]);
    return res.json({
      success: true,
      message: active ? `Đã mở hiển thị sản phẩm "${rows[0].ten_san_pham}".` : `Đã ẩn sản phẩm "${rows[0].ten_san_pham}".`,
      is_active: active ? 1 : 0
    });
  } catch (error) {
    console.error('Lỗi thay đổi trạng thái sản phẩm:', error);
    return res.status(500).json({ success: false, message: 'Không thể đổi trạng thái sản phẩm.' });
  }
};

async function resolvePostCategory(connection, value) {
  const name = String(value || 'Mẹo bài trí').trim();
  const slug = slugify(name) || `danh-muc-${Date.now()}`;
  const [rows] = await connection.query(
    'SELECT id FROM danh_muc_bai_viet WHERE slug = ? OR ten_danh_muc = ? LIMIT 1',
    [slug, name]
  );
  if (rows.length) return rows[0].id;
  const [result] = await connection.query(
    "INSERT INTO danh_muc_bai_viet (ten_danh_muc, slug, trang_thai) VALUES (?, ?, 'hien')",
    [name, slug || `bai-viet-${Date.now()}`]
  );
  return result.insertId;
}

const postSelect = `
  SELECT p.id, p.tieu_de AS title, p.slug, p.hinh_anh AS thumbnail,
         p.mo_ta_ngan AS excerpt, p.noi_dung AS content, p.tac_gia AS author,
         p.so_luot_xem AS views, p.created_at,
         p.trang_thai AS store_status,
         (p.trang_thai = 'da_dang') AS is_published,
         c.ten_danh_muc AS category
  FROM bai_viet p
  LEFT JOIN danh_muc_bai_viet c ON c.id = p.danh_muc_bai_viet_id`;

exports.getPosts = async (req, res) => {
  try {
    const { page, limit, offset } = getPagination(req.query);
    const search = String(req.query.search || req.query.q || '').trim();
    const params = [];
    let where = '';
    if (search) {
      where = " WHERE p.trang_thai <> 'an' AND (p.tieu_de LIKE ? OR p.mo_ta_ngan LIKE ? OR p.noi_dung LIKE ?)";
      const term = `%${search}%`;
      params.push(term, term, term);
    } else {
      where = " WHERE p.trang_thai <> 'an'";
    }
    const [countRows] = await pool.query(
      `SELECT COUNT(*) AS total FROM bai_viet p${where}`,
      params
    );
    const [rows] = await pool.query(
      `${postSelect}${where} ORDER BY COALESCE(p.thoi_diem_dang, p.created_at) DESC, p.id DESC LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );
    const total = Number(countRows[0].total) || 0;
    return res.json({ success: true, count: rows.length, total, page, totalPages: Math.ceil(total / limit) || 1, data: rows });
  } catch (error) {
    console.error('Lỗi lấy bài viết quản trị:', error);
    return res.status(500).json({ success: false, message: 'Không thể tải danh sách bài viết.' });
  }
};

exports.getPostDetail = async (req, res) => {
  try {
    const isId = /^\d+$/.test(req.params.slug);
    const [rows] = await pool.query(
      `${postSelect} WHERE ${isId ? 'p.id = ?' : 'p.slug = ?'} LIMIT 1`,
      [isId ? Number(req.params.slug) : req.params.slug]
    );
    if (!rows.length) return res.status(404).json({ success: false, message: 'Không tìm thấy bài viết.' });
    await pool.query('UPDATE bai_viet SET so_luot_xem = so_luot_xem + 1 WHERE id = ?', [rows[0].id]);
    return res.json({ success: true, data: rows[0] });
  } catch (error) {
    console.error('Lỗi lấy chi tiết bài viết quản trị:', error);
    return res.status(500).json({ success: false, message: 'Không thể tải chi tiết bài viết.' });
  }
};

exports.createPost = async (req, res) => {
  let connection;
  let transactionStarted = false;
  try {
    connection = await pool.getConnection();
    const { title, slug, excerpt, content, thumbnail, author, category, is_published } = req.body;
    if (!String(title || '').trim()) {
      return res.status(400).json({ success: false, message: 'Vui lòng cung cấp tiêu đề bài viết.' });
    }
    const finalSlug = slugify(slug || title) || `bai-viet-${Date.now()}`;
    await connection.beginTransaction();
    transactionStarted = true;
    const categoryId = await resolvePostCategory(connection, category);
    const published = is_published === undefined || Boolean(Number(is_published));
    const [result] = await connection.query(
      `INSERT INTO bai_viet
       (danh_muc_bai_viet_id, tieu_de, slug, hinh_anh, mo_ta_ngan, noi_dung, tac_gia, trang_thai, thoi_diem_dang)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        categoryId, String(title).trim(), finalSlug, thumbnail || null, excerpt || null,
        content || null, author || 'Ban biên tập', published ? 'da_dang' : 'ban_nhap',
        published ? new Date() : null
      ]
    );
    await connection.commit();
    transactionStarted = false;
    return res.status(201).json({ success: true, message: 'Tạo bài viết mới thành công!', postId: result.insertId });
  } catch (error) {
    if (transactionStarted) await connection.rollback();
    console.error('Lỗi tạo bài viết quản trị:', error);
    if (error.code === 'ER_DUP_ENTRY') return res.status(409).json({ success: false, message: 'Slug bài viết đã tồn tại.' });
    return res.status(500).json({ success: false, message: 'Không thể tạo bài viết.' });
  } finally {
    if (connection) connection.release();
  }
};

exports.updatePost = async (req, res) => {
  let connection;
  let transactionStarted = false;
  try {
    connection = await pool.getConnection();
    const postId = Number(req.params.id);
    const [rows] = await connection.query('SELECT * FROM bai_viet WHERE id = ? LIMIT 1', [postId]);
    if (!rows.length) return res.status(404).json({ success: false, message: 'Không tìm thấy bài viết.' });
    const current = rows[0];
    const data = req.body;
    const title = data.title === undefined ? current.tieu_de : String(data.title).trim();
    const slug = data.slug ? slugify(data.slug) : (data.title ? slugify(data.title) : current.slug);
    const published = data.is_published === undefined
      ? current.trang_thai === 'da_dang'
      : Boolean(Number(data.is_published));

    await connection.beginTransaction();
    transactionStarted = true;
    const categoryId = data.category === undefined
      ? current.danh_muc_bai_viet_id
      : await resolvePostCategory(connection, data.category);
    await connection.query(
      `UPDATE bai_viet SET
       danh_muc_bai_viet_id = ?, tieu_de = ?, slug = ?,
       hinh_anh = ?, mo_ta_ngan = ?, noi_dung = ?, tac_gia = ?,
       trang_thai = ?, thoi_diem_dang = ?
       WHERE id = ?`,
      [
        categoryId, title, slug,
        data.thumbnail === undefined ? current.hinh_anh : data.thumbnail || null,
        data.excerpt === undefined ? current.mo_ta_ngan : data.excerpt || null,
        data.content === undefined ? current.noi_dung : data.content || null,
        data.author === undefined ? current.tac_gia : data.author || 'Ban biên tập',
        published ? 'da_dang' : 'ban_nhap',
        published ? (current.thoi_diem_dang || new Date()) : null,
        postId
      ]
    );
    await connection.commit();
    transactionStarted = false;
    return res.json({ success: true, message: 'Cập nhật bài viết thành công!' });
  } catch (error) {
    if (transactionStarted) await connection.rollback();
    console.error('Lỗi cập nhật bài viết quản trị:', error);
    if (error.code === 'ER_DUP_ENTRY') return res.status(409).json({ success: false, message: 'Slug bài viết đã tồn tại.' });
    return res.status(500).json({ success: false, message: 'Không thể cập nhật bài viết.' });
  } finally {
    if (connection) connection.release();
  }
};

exports.deletePost = async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT id FROM bai_viet WHERE id = ? LIMIT 1', [req.params.id]);
    if (!rows.length) return res.status(404).json({ success: false, message: 'Không tìm thấy bài viết.' });
    await pool.query("UPDATE bai_viet SET trang_thai = 'an' WHERE id = ?", [req.params.id]);
    return res.json({ success: true, message: 'Đã ẩn bài viết khỏi cửa hàng.' });
  } catch (error) {
    console.error('Lỗi ẩn bài viết:', error);
    return res.status(500).json({ success: false, message: 'Không thể ẩn bài viết.' });
  }
};

exports._test = { distributeStock, parseList, slugify };
