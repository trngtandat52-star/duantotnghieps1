const pool = require('../config/db');

let addressTableReadyPromise = null;

async function ensureAddressTable() {
  if (!addressTableReadyPromise) {
    addressTableReadyPromise = pool.query(`
      CREATE TABLE IF NOT EXISTS user_addresses (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        recipient_name VARCHAR(150) NOT NULL,
        phone VARCHAR(30) NOT NULL,
        address_line VARCHAR(500) NOT NULL,
        label VARCHAR(50) NOT NULL DEFAULT 'Nhà riêng',
        is_default TINYINT(1) NOT NULL DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        KEY idx_user_addresses_user_id (user_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `).catch((err) => {
      addressTableReadyPromise = null;
      throw err;
    });
  }
  return addressTableReadyPromise;
}

async function syncUserDefaultAddress(userId) {
  try {
    const [rows] = await pool.query(
      'SELECT address_line, phone FROM user_addresses WHERE user_id = ? ORDER BY is_default DESC, id DESC LIMIT 1',
      [userId]
    );
    if (rows.length > 0) {
      await pool.query('UPDATE users SET address = ? WHERE id = ?', [rows[0].address_line, userId]);
    }
  } catch (e) {
    // non-blocking sync
  }
}

// [GET] /api/addresses - Lấy danh sách địa chỉ giao hàng của người dùng hiện tại
exports.getMyAddresses = async (req, res) => {
  try {
    await ensureAddressTable();
    const userId = req.user.id;

    let [rows] = await pool.query(
      'SELECT * FROM user_addresses WHERE user_id = ? ORDER BY is_default DESC, id DESC',
      [userId]
    );

    // Tự động khởi tạo địa chỉ mặc định từ hồ sơ user nếu chưa có địa chỉ nào
    if (rows.length === 0) {
      const [users] = await pool.query(
        'SELECT name, phone, address FROM users WHERE id = ? LIMIT 1',
        [userId]
      );
      const u = users[0];
      if (u && u.address && String(u.address).trim()) {
        await pool.query(
          `INSERT INTO user_addresses (user_id, recipient_name, phone, address_line, label, is_default)
           VALUES (?, ?, ?, ?, 'Nhà riêng', 1)`,
          [userId, (u.name || 'Khách hàng').trim(), (u.phone || '').trim(), String(u.address).trim()]
        );
        const [seeded] = await pool.query(
          'SELECT * FROM user_addresses WHERE user_id = ? ORDER BY is_default DESC, id DESC',
          [userId]
        );
        rows = seeded;
      }
    }

    res.set('Cache-Control', 'no-store');
    return res.json({
      success: true,
      count: rows.length,
      data: rows
    });
  } catch (error) {
    console.error('Lỗi getMyAddresses:', error);
    return res.status(500).json({
      success: false,
      message: 'Lỗi server khi lấy sổ địa chỉ.',
      error: error.message
    });
  }
};

// [POST] /api/addresses - Thêm địa chỉ giao hàng mới
exports.createAddress = async (req, res) => {
  try {
    await ensureAddressTable();
    const userId = req.user.id;
    const { recipient_name, phone, address_line, label, is_default } = req.body;

    const cleanName = String(recipient_name || '').trim();
    const cleanPhone = String(phone || '').trim();
    const cleanAddress = String(address_line || '').trim();
    const cleanLabel = String(label || 'Nhà riêng').trim().slice(0, 50) || 'Nhà riêng';

    if (!cleanName || !cleanPhone || !cleanAddress) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng nhập đầy đủ họ tên, số điện thoại và địa chỉ giao hàng.'
      });
    }

    const [existing] = await pool.query(
      'SELECT COUNT(*) AS total FROM user_addresses WHERE user_id = ?',
      [userId]
    );
    const shouldBeDefault = Boolean(is_default) || Number(existing[0]?.total || 0) === 0;

    if (shouldBeDefault) {
      await pool.query('UPDATE user_addresses SET is_default = 0 WHERE user_id = ?', [userId]);
    }

    const [result] = await pool.query(
      `INSERT INTO user_addresses (user_id, recipient_name, phone, address_line, label, is_default)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [userId, cleanName, cleanPhone, cleanAddress, cleanLabel, shouldBeDefault ? 1 : 0]
    );

    if (shouldBeDefault) {
      await syncUserDefaultAddress(userId);
    }

    const [created] = await pool.query('SELECT * FROM user_addresses WHERE id = ?', [result.insertId]);

    return res.status(201).json({
      success: true,
      message: 'Đã thêm địa chỉ giao hàng mới!',
      data: created[0]
    });
  } catch (error) {
    console.error('Lỗi createAddress:', error);
    return res.status(500).json({
      success: false,
      message: 'Lỗi server khi thêm địa chỉ.',
      error: error.message
    });
  }
};

// [PUT] /api/addresses/:id - Cập nhật địa chỉ
exports.updateAddress = async (req, res) => {
  try {
    await ensureAddressTable();
    const userId = req.user.id;
    const addressId = Number(req.params.id);
    const { recipient_name, phone, address_line, label, is_default } = req.body;

    const [existing] = await pool.query(
      'SELECT * FROM user_addresses WHERE id = ? AND user_id = ?',
      [addressId, userId]
    );
    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy địa chỉ.'
      });
    }

    const cur = existing[0];
    const cleanName = recipient_name !== undefined ? String(recipient_name).trim() : cur.recipient_name;
    const cleanPhone = phone !== undefined ? String(phone).trim() : cur.phone;
    const cleanAddress = address_line !== undefined ? String(address_line).trim() : cur.address_line;
    const cleanLabel = label !== undefined ? (String(label).trim().slice(0, 50) || 'Nhà riêng') : cur.label;

    if (!cleanName || !cleanPhone || !cleanAddress) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng nhập đầy đủ họ tên, số điện thoại và địa chỉ.'
      });
    }

    const nextDefault = is_default !== undefined ? (is_default ? 1 : 0) : cur.is_default;
    if (nextDefault === 1) {
      await pool.query('UPDATE user_addresses SET is_default = 0 WHERE user_id = ?', [userId]);
    }

    await pool.query(
      `UPDATE user_addresses
       SET recipient_name = ?, phone = ?, address_line = ?, label = ?, is_default = ?
       WHERE id = ? AND user_id = ?`,
      [cleanName, cleanPhone, cleanAddress, cleanLabel, nextDefault, addressId, userId]
    );

    if (nextDefault === 1) {
      await syncUserDefaultAddress(userId);
    }

    const [updated] = await pool.query('SELECT * FROM user_addresses WHERE id = ?', [addressId]);

    return res.json({
      success: true,
      message: 'Đã cập nhật địa chỉ giao hàng!',
      data: updated[0]
    });
  } catch (error) {
    console.error('Lỗi updateAddress:', error);
    return res.status(500).json({
      success: false,
      message: 'Lỗi server khi cập nhật địa chỉ.',
      error: error.message
    });
  }
};

// [PATCH] /api/addresses/:id/default - Đặt địa chỉ làm mặc định
exports.setDefaultAddress = async (req, res) => {
  try {
    await ensureAddressTable();
    const userId = req.user.id;
    const addressId = Number(req.params.id);

    const [existing] = await pool.query(
      'SELECT id FROM user_addresses WHERE id = ? AND user_id = ?',
      [addressId, userId]
    );
    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy địa chỉ.'
      });
    }

    await pool.query('UPDATE user_addresses SET is_default = 0 WHERE user_id = ?', [userId]);
    await pool.query('UPDATE user_addresses SET is_default = 1 WHERE id = ? AND user_id = ?', [addressId, userId]);
    await syncUserDefaultAddress(userId);

    return res.json({
      success: true,
      message: 'Đã đặt làm địa chỉ mặc định!'
    });
  } catch (error) {
    console.error('Lỗi setDefaultAddress:', error);
    return res.status(500).json({
      success: false,
      message: 'Lỗi server khi đặt địa chỉ mặc định.',
      error: error.message
    });
  }
};

// [DELETE] /api/addresses/:id - Xóa địa chỉ
exports.deleteAddress = async (req, res) => {
  try {
    await ensureAddressTable();
    const userId = req.user.id;
    const addressId = Number(req.params.id);

    const [existing] = await pool.query(
      'SELECT id, is_default FROM user_addresses WHERE id = ? AND user_id = ?',
      [addressId, userId]
    );
    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy địa chỉ.'
      });
    }

    const wasDefault = Number(existing[0].is_default) === 1;
    await pool.query('DELETE FROM user_addresses WHERE id = ? AND user_id = ?', [addressId, userId]);

    if (wasDefault) {
      const [nextRows] = await pool.query(
        'SELECT id FROM user_addresses WHERE user_id = ? ORDER BY id DESC LIMIT 1',
        [userId]
      );
      if (nextRows.length > 0) {
        await pool.query('UPDATE user_addresses SET is_default = 1 WHERE id = ?', [nextRows[0].id]);
        await syncUserDefaultAddress(userId);
      }
    }

    return res.json({
      success: true,
      message: 'Đã xóa địa chỉ giao hàng.'
    });
  } catch (error) {
    console.error('Lỗi deleteAddress:', error);
    return res.status(500).json({
      success: false,
      message: 'Lỗi server khi xóa địa chỉ.',
      error: error.message
    });
  }
};
