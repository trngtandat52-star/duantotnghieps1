const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const pool = require('../config/storeDb');
const emailService = require('../utils/emailService');

const JWT_SECRET = process.env.JWT_SECRET || 'lunihome_secret_key_graduation_project_2026';
const VERIFICATION_SECRET = process.env.EMAIL_VERIFICATION_SECRET || JWT_SECRET;
const PASSWORD_RESET_SECRET = process.env.PASSWORD_RESET_SECRET || process.env.EMAIL_VERIFICATION_SECRET || process.env.JWT_SECRET;
const CODE_TTL_MINUTES = 15;
const MAX_CODE_ATTEMPTS = 5;
const PASSWORD_RESET_TTL_MINUTES = 10;

function hashCode(code) {
  return crypto.createHmac('sha256', VERIFICATION_SECRET).update(code).digest('hex');
}

function hashPasswordResetCode(email, code) {
  return crypto.createHmac('sha256', PASSWORD_RESET_SECRET).update(`${email}:${code}`).digest('hex');
}

function issueToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email, role: 'customer' },
    JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

async function sendVerificationCode(user) {
  const code = String(crypto.randomInt(100000, 1000000));
  await pool.query(
    `UPDATE xac_thuc_email
     SET thoi_diem_su_dung = UTC_TIMESTAMP()
     WHERE nguoi_dung_id = ? AND thoi_diem_su_dung IS NULL`,
    [user.id]
  );
  await pool.query(
    `INSERT INTO xac_thuc_email
       (nguoi_dung_id, ma_token_hash, thoi_diem_het_han, so_lan_nhap_sai)
     VALUES (?, ?, DATE_ADD(UTC_TIMESTAMP(), INTERVAL ? MINUTE), 0)`,
    [user.id, hashCode(code), CODE_TTL_MINUTES]
  );
  await emailService.sendVerificationCode(user.email, code);
}

exports.register = async (req, res) => {
  try {
    const name = String(req.body.name || req.body.fullName || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    const phone = String(req.body.phone || '').trim() || null;
    const address = String(req.body.address || '').trim() || null;

    if (!name || !email || !password) {
      return res.status(400).json({ success: false, message: 'Vui lòng nhập họ tên, email và mật khẩu.' });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ success: false, message: 'Vui lòng nhập email hợp lệ.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ success: false, message: 'Mật khẩu phải có ít nhất 6 ký tự.' });
    }
    if (!emailService.isConfigured()) {
      return res.status(503).json({
        success: false,
        message: 'Backend cửa hàng chưa cấu hình Resend hoặc SMTP.'
      });
    }
    if (!PASSWORD_RESET_SECRET) {
      return res.status(503).json({
        success: false,
        message: 'Hệ thống chưa cấu hình bảo mật đặt lại mật khẩu.'
      });
    }

    const [existing] = await pool.query(
      'SELECT id, email, trang_thai FROM nguoi_dung WHERE email = ?',
      [email]
    );
    if (existing.length) {
      if (existing[0].trang_thai !== 'hoat_dong') {
        try {
          await sendVerificationCode(existing[0]);
        } catch (error) {
          console.error('Lỗi gửi mã kích hoạt tài khoản Lunihome:', error);
          return res.status(502).json({
            success: false,
            message: 'Tài khoản đang chờ kích hoạt nhưng chưa gửi được email. Hãy kiểm tra cấu hình Resend rồi gửi lại mã.'
          });
        }
        return res.json({
          success: true,
          message: 'Tài khoản đang chờ kích hoạt. Mã xác thực mới đã được gửi.'
        });
      }
      return res.status(409).json({
        success: false,
        message: 'Email này đã được đăng ký. Vui lòng đăng nhập.'
      });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const [result] = await pool.query(
      `INSERT INTO nguoi_dung
         (email, ho_ten, mat_khau, so_dien_thoai, dia_chi, trang_thai)
       VALUES (?, ?, ?, ?, ?, 'chua_kich_hoat')`,
      [email, name, passwordHash, phone, address]
    );

    try {
      await sendVerificationCode({ id: result.insertId, email });
    } catch (error) {
      console.error('Lỗi gửi mã kích hoạt tài khoản Lunihome:', error);
      return res.status(502).json({
        success: false,
        message: 'Tài khoản đã tạo nhưng email chưa gửi được. Hãy kiểm tra cấu hình Resend rồi gửi lại mã.'
      });
    }

    return res.status(201).json({
      success: true,
      message: 'Đăng ký thành công. Hãy nhập mã gửi đến email để kích hoạt.'
    });
  } catch (error) {
    console.error('Lỗi đăng ký cửa hàng:', error);
    return res.status(500).json({ success: false, message: 'Không thể đăng ký tài khoản lúc này.' });
  }
};

exports.verifyEmail = async (req, res) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const code = String(req.body.code || '').trim();
    const token = String(req.body.token || '').trim();

    if (token) {
      const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
      const [rows] = await pool.query(
        `SELECT v.id, v.nguoi_dung_id
         FROM xac_thuc_email v
         JOIN nguoi_dung u ON u.id = v.nguoi_dung_id
         WHERE v.ma_token_hash = ? AND v.thoi_diem_het_han > UTC_TIMESTAMP()
           AND v.thoi_diem_su_dung IS NULL AND u.trang_thai = 'chua_kich_hoat'
         LIMIT 1`,
        [tokenHash]
      );
      if (rows.length) {
        await pool.query(
          `UPDATE xac_thuc_email SET thoi_diem_su_dung = UTC_TIMESTAMP() WHERE id = ?`,
          [rows[0].id]
        );
        await pool.query(
          `UPDATE nguoi_dung SET trang_thai = 'hoat_dong', thoi_diem_kich_hoat = UTC_TIMESTAMP()
           WHERE id = ?`,
          [rows[0].nguoi_dung_id]
        );
        return res.json({ success: true, message: 'Email đã được xác thực. Bạn có thể đăng nhập.' });
      }
    } else {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !/^\d{6}$/.test(code)) {
        return res.status(400).json({
          success: false,
          message: 'Vui lòng nhập email và mã xác thực gồm 6 chữ số.'
        });
      }

      const [rows] = await pool.query(
        `SELECT v.id, v.nguoi_dung_id, v.ma_token_hash, v.so_lan_nhap_sai,
                u.trang_thai
         FROM xac_thuc_email v
         JOIN nguoi_dung u ON u.id = v.nguoi_dung_id
         WHERE u.email = ? AND v.thoi_diem_su_dung IS NULL
           AND v.thoi_diem_het_han > UTC_TIMESTAMP()
         ORDER BY v.id DESC LIMIT 1`,
        [email]
      );
      const verification = rows[0];
      if (!verification || verification.trang_thai !== 'chua_kich_hoat') {
        return res.status(400).json({
          success: false,
          message: 'Mã xác thực không hợp lệ hoặc đã hết hạn. Hãy yêu cầu mã mới.'
        });
      }
      if (Number(verification.so_lan_nhap_sai) >= MAX_CODE_ATTEMPTS) {
        return res.status(429).json({ success: false, message: 'Đã vượt số lần thử. Hãy yêu cầu mã mới.' });
      }

      const expected = hashCode(code);
      const actual = String(verification.ma_token_hash);
      const matches = /^[a-f0-9]{64}$/i.test(actual)
        && crypto.timingSafeEqual(Buffer.from(expected, 'hex'), Buffer.from(actual, 'hex'));
      if (!matches) {
        await pool.query(
          'UPDATE xac_thuc_email SET so_lan_nhap_sai = so_lan_nhap_sai + 1 WHERE id = ?',
          [verification.id]
        );
        return res.status(400).json({ success: false, message: 'Mã xác thực không đúng.' });
      }

      await pool.query(
        `UPDATE xac_thuc_email SET thoi_diem_su_dung = UTC_TIMESTAMP() WHERE id = ?`,
        [verification.id]
      );
      await pool.query(
        `UPDATE nguoi_dung SET trang_thai = 'hoat_dong', thoi_diem_kich_hoat = UTC_TIMESTAMP()
         WHERE id = ?`,
        [verification.nguoi_dung_id]
      );
      return res.json({ success: true, message: 'Email đã được xác thực. Bạn có thể đăng nhập.' });
    }

    return res.status(400).json({
      success: false,
      message: 'Liên kết kích hoạt không hợp lệ hoặc đã hết hạn.'
    });
  } catch (error) {
    console.error('Lỗi xác thực email cửa hàng:', error);
    return res.status(500).json({ success: false, message: 'Không thể xác thực email lúc này.' });
  }
};

exports.resendEmailVerification = async (req, res) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    if (!email) return res.status(400).json({ success: false, message: 'Vui lòng nhập email.' });
    if (!emailService.isConfigured()) {
      return res.status(503).json({ success: false, message: 'Backend cửa hàng chưa cấu hình gửi email.' });
    }

    const [rows] = await pool.query(
      `SELECT id, email FROM nguoi_dung
       WHERE email = ? AND trang_thai = 'chua_kich_hoat'`,
      [email]
    );
    if (rows.length) await sendVerificationCode(rows[0]);
    return res.json({
      success: true,
      message: 'Nếu email chưa kích hoạt, mã mới sẽ được gửi đến hộp thư đó.'
    });
  } catch (error) {
    console.error('Lỗi gửi lại mã kích hoạt:', error);
    return res.status(502).json({ success: false, message: 'Không gửi được mã. Vui lòng thử lại.' });
  }
};

exports.login = async (req, res) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Vui lòng nhập email và mật khẩu.' });
    }

    const [rows] = await pool.query(
      `SELECT id, email, ho_ten AS name, mat_khau AS password,
              so_dien_thoai AS phone, dia_chi AS address, trang_thai
       FROM nguoi_dung WHERE email = ?`,
      [email]
    );
    const user = rows[0];
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ success: false, message: 'Email hoặc mật khẩu không chính xác.' });
    }
    if (user.trang_thai !== 'hoat_dong') {
      return res.status(403).json({
        success: false,
        message: 'Vui lòng xác thực email trước khi đăng nhập.'
      });
    }

    await pool.query('UPDATE nguoi_dung SET lan_dang_nhap_cuoi = UTC_TIMESTAMP() WHERE id = ?', [user.id]);
    delete user.password;
    delete user.trang_thai;
    return res.json({
      success: true,
      message: 'Đăng nhập thành công.',
      token: issueToken(user),
      user: { ...user, role: 'customer' }
    });
  } catch (error) {
    console.error('Lỗi đăng nhập cửa hàng:', error);
    return res.status(500).json({ success: false, message: 'Không thể đăng nhập lúc này.' });
  }
};

exports.getMe = (req, res) => res.json({ success: true, user: req.user });

exports.updateProfile = async (req, res) => {
  try {
    const name = String(req.body.name || '').trim();
    if (!name) return res.status(400).json({ success: false, message: 'Vui lòng nhập họ tên.' });
    const phone = String(req.body.phone || '').trim() || null;
    const address = String(req.body.address || '').trim() || null;
    await pool.query(
      'UPDATE nguoi_dung SET ho_ten = ?, so_dien_thoai = ?, dia_chi = ? WHERE id = ?',
      [name, phone, address, req.user.id]
    );
    return res.json({
      success: true,
      message: 'Cập nhật thông tin thành công.',
      user: { ...req.user, name, phone, address }
    });
  } catch (error) {
    console.error('Lỗi cập nhật thông tin cửa hàng:', error);
    return res.status(500).json({ success: false, message: 'Không thể cập nhật thông tin.' });
  }
};

exports.changePassword = async (req, res) => {
  try {
    const currentPassword = String(req.body.currentPassword || '');
    const newPassword = String(req.body.newPassword || '');
    if (!currentPassword || newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Nhập mật khẩu hiện tại và mật khẩu mới tối thiểu 6 ký tự.'
      });
    }
    const [rows] = await pool.query('SELECT mat_khau FROM nguoi_dung WHERE id = ?', [req.user.id]);
    if (!rows.length || !(await bcrypt.compare(currentPassword, rows[0].mat_khau))) {
      return res.status(400).json({ success: false, message: 'Mật khẩu hiện tại không đúng.' });
    }
    const hash = await bcrypt.hash(newPassword, 10);
    await pool.query('UPDATE nguoi_dung SET mat_khau = ? WHERE id = ?', [hash, req.user.id]);
    return res.json({ success: true, message: 'Đổi mật khẩu thành công.' });
  } catch (error) {
    console.error('Lỗi đổi mật khẩu cửa hàng:', error);
    return res.status(500).json({ success: false, message: 'Không thể đổi mật khẩu lúc này.' });
  }
};

exports.forgotPassword = async (req, res) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ success: false, message: 'Vui lòng nhập email hợp lệ.' });
    }
    if (!emailService.isConfigured()) {
      return res.status(503).json({
        success: false,
        message: 'Backend cửa hàng chưa cấu hình Resend hoặc SMTP.'
      });
    }

    const [rows] = await pool.query(
      `SELECT id, email FROM nguoi_dung
       WHERE email = ? AND trang_thai = 'hoat_dong'`,
      [email]
    );
    if (!rows.length) {
      return res.json({
        success: true,
        message: 'Nếu email thuộc tài khoản đang hoạt động, mã xác nhận sẽ được gửi.'
      });
    }

    const [recentRequests] = await pool.query(
      `SELECT email FROM password_reset_codes
       WHERE email = ? AND created_at > DATE_SUB(UTC_TIMESTAMP(), INTERVAL 1 MINUTE)`,
      [email]
    );
    if (recentRequests.length) {
      return res.json({
        success: true,
        message: 'Nếu email thuộc tài khoản đang hoạt động, mã xác nhận sẽ được gửi.'
      });
    }

    const code = String(crypto.randomInt(100000, 1000000));
    const codeHash = hashPasswordResetCode(email, code);
    await pool.query(
      `INSERT INTO password_reset_codes (email, code_hash, expires_at, attempts, created_at)
       VALUES (?, ?, DATE_ADD(UTC_TIMESTAMP(), INTERVAL ? MINUTE), 0, UTC_TIMESTAMP())
       ON DUPLICATE KEY UPDATE
         code_hash = VALUES(code_hash),
         expires_at = VALUES(expires_at),
         attempts = 0,
         created_at = UTC_TIMESTAMP()`,
      [email, codeHash, PASSWORD_RESET_TTL_MINUTES]
    );
    try {
      await emailService.sendPasswordResetCode(email, code);
    } catch (error) {
      try {
        await pool.query(
          'DELETE FROM password_reset_codes WHERE email = ? AND code_hash = ?',
          [email, codeHash]
        );
      } catch (deleteError) {
        console.error('Không thể hủy mã đặt lại sau lỗi gửi email:', deleteError);
      }
      throw error;
    }

    return res.json({
      success: true,
      message: 'Nếu email thuộc tài khoản đang hoạt động, mã xác nhận sẽ được gửi.'
    });
  } catch (error) {
    console.error('Lỗi đặt lại mật khẩu cửa hàng:', error);
    return res.status(502).json({ success: false, message: 'Không thể gửi mã đặt lại mật khẩu.' });
  }
};

exports.resetPassword = async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const code = String(req.body.code || '').trim();
  const newPassword = String(req.body.newPassword || '');
  const invalidCodeMessage = 'Mã xác nhận không hợp lệ hoặc đã hết hạn.';

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ success: false, message: 'Vui lòng nhập email hợp lệ.' });
  }
  if (!/^\d{6}$/.test(code)) {
    return res.status(400).json({ success: false, message: invalidCodeMessage });
  }
  if (!PASSWORD_RESET_SECRET) {
    return res.status(503).json({
      success: false,
      message: 'Hệ thống chưa cấu hình bảo mật đặt lại mật khẩu.'
    });
  }
  if (newPassword.length < 6) {
    return res.status(400).json({ success: false, message: 'Mật khẩu mới phải có ít nhất 6 ký tự.' });
  }

  let connection;
  try {
    connection = await pool.getConnection();
    await connection.beginTransaction();
    const [codes] = await connection.query(
      `SELECT code_hash, attempts, (expires_at > UTC_TIMESTAMP()) AS is_valid
       FROM password_reset_codes WHERE email = ? FOR UPDATE`,
      [email]
    );
    if (!codes.length) {
      await connection.rollback();
      return res.status(400).json({ success: false, message: invalidCodeMessage });
    }

    const reset = codes[0];
    if (!Number(reset.is_valid)) {
      await connection.query('DELETE FROM password_reset_codes WHERE email = ?', [email]);
      await connection.commit();
      return res.status(400).json({ success: false, message: invalidCodeMessage });
    }
    if (Number(reset.attempts) >= MAX_CODE_ATTEMPTS) {
      await connection.commit();
      return res.status(429).json({
        success: false,
        message: 'Bạn đã nhập sai quá số lần cho phép. Vui lòng yêu cầu mã mới.'
      });
    }

    const expectedHash = Buffer.from(reset.code_hash, 'hex');
    const submittedHash = Buffer.from(hashPasswordResetCode(email, code), 'hex');
    if (expectedHash.length !== submittedHash.length || !crypto.timingSafeEqual(expectedHash, submittedHash)) {
      const attempts = Number(reset.attempts) + 1;
      await connection.query(
        'UPDATE password_reset_codes SET attempts = ? WHERE email = ?',
        [attempts, email]
      );
      await connection.commit();
      return res.status(attempts >= MAX_CODE_ATTEMPTS ? 429 : 400).json({
        success: false,
        message: attempts >= MAX_CODE_ATTEMPTS
          ? 'Bạn đã nhập sai quá số lần cho phép. Vui lòng yêu cầu mã mới.'
          : invalidCodeMessage
      });
    }

    const [users] = await connection.query(
      `SELECT id FROM nguoi_dung
       WHERE email = ? AND trang_thai = 'hoat_dong' FOR UPDATE`,
      [email]
    );
    if (!users.length) {
      await connection.query('DELETE FROM password_reset_codes WHERE email = ?', [email]);
      await connection.commit();
      return res.status(400).json({ success: false, message: invalidCodeMessage });
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);
    await connection.query('UPDATE nguoi_dung SET mat_khau = ? WHERE id = ?', [
      passwordHash,
      users[0].id
    ]);
    await connection.query('DELETE FROM password_reset_codes WHERE email = ?', [email]);
    await connection.commit();
    return res.json({ success: true, message: 'Đặt lại mật khẩu thành công. Bạn có thể đăng nhập.' });
  } catch (error) {
    if (connection) {
      try {
        await connection.rollback();
      } catch (rollbackError) {
        console.error('Lỗi hoàn tác giao dịch đặt lại mật khẩu cửa hàng:', rollbackError);
      }
    }
    console.error('Lỗi đặt lại mật khẩu cửa hàng:', error);
    return res.status(500).json({
      success: false,
      message: 'Không thể đặt lại mật khẩu lúc này. Vui lòng thử lại sau.'
    });
  } finally {
    if (connection) connection.release();
  }
};
