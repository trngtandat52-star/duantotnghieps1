const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const pool = require('../config/db');
const emailService = require('../utils/emailService');

const JWT_SECRET = process.env.JWT_SECRET || 'lunihome_secret_key_graduation_project_2026';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';
const EMAIL_VERIFICATION_SECRET = process.env.EMAIL_VERIFICATION_SECRET || JWT_SECRET;
const PASSWORD_RESET_SECRET = process.env.PASSWORD_RESET_SECRET || process.env.EMAIL_VERIFICATION_SECRET || process.env.JWT_SECRET;
const PASSWORD_RESET_TTL_MINUTES = 10;
const MAX_PASSWORD_RESET_ATTEMPTS = 5;

function hashPasswordResetCode(email, code) {
  return crypto.createHmac('sha256', PASSWORD_RESET_SECRET).update(`${email}:${code}`).digest('hex');
}

function createEmailVerificationCode() {
  const code = String(crypto.randomInt(100000, 1000000));
  return {
    code,
    codeHash: crypto.createHmac('sha256', EMAIL_VERIFICATION_SECRET).update(code).digest('hex')
  };
}

async function issueEmailVerification(user) {
  const verification = createEmailVerificationCode();
  await pool.query(
    `UPDATE users
     SET email_verified = 0,
         email_verification_token = ?,
         email_verification_expires_at = DATE_ADD(UTC_TIMESTAMP(), INTERVAL 15 MINUTE),
         email_verification_attempts = 0
     WHERE id = ?`,
    [verification.codeHash, user.id]
  );
  await emailService.sendVerificationCode(user.email, verification.code);
}

// Tạo token JWT
function generateToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );
}

// [POST] /api/auth/register - Đăng ký tài khoản mới
exports.register = async (req, res) => {
  try {
    const name = String(req.body.name || req.body.fullName || req.body.fullname || '').trim();
    const phone = req.body.phone || req.body.phoneNumber || req.body.sdt || null;
    const email = String(req.body.email || '').trim().toLowerCase();
    const { password, address } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng cung cấp đầy đủ họ tên (name hoặc fullName), email và mật khẩu.'
      });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng nhập địa chỉ email hợp lệ.'
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Mật khẩu phải chứa ít nhất 6 ký tự.'
      });
    }

    if (!emailService.isConfigured()) {
      return res.status(503).json({
        success: false,
        message: 'Hệ thống chưa cấu hình gửi email xác thực. Vui lòng liên hệ quản trị viên.'
      });
    }

    // Kiểm tra email đã tồn tại chưa
    const [existing] = await pool.query(
      'SELECT id, name, email, email_verified FROM users WHERE email = ?',
      [email]
    );
    if (existing.length > 0) {
      if (!existing[0].email_verified) {
        try {
          await issueEmailVerification(existing[0]);
          return res.json({
            success: true,
            message: 'Tài khoản đang chờ xác thực. Đã gửi mã mới đến email của bạn.'
          });
        } catch (error) {
          console.error('Lỗi gửi lại email xác thực:', error);
          return res.status(502).json({
            success: false,
            message: 'Không gửi được email xác thực. Vui lòng thử lại sau.'
          });
        }
      }

      return res.status(400).json({
        success: false,
        message: 'Email này đã được đăng ký tài khoản. Vui lòng sử dụng email khác hoặc đăng nhập.'
      });
    }

    // Mã hóa mật khẩu
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Lưu vào database
    const [result] = await pool.query(
      `INSERT INTO users
       (name, email, password, phone, address, role, email_verified)
       VALUES (?, ?, ?, ?, ?, 'customer', 0)`,
      [name, email, hashedPassword, phone || null, address || null]
    );

    const newUser = {
      id: result.insertId,
      name,
      email,
      phone: phone || null,
      address: address || null,
      role: 'customer'
    };

    try {
      await issueEmailVerification(newUser);
    } catch (error) {
      console.error('Lỗi gửi email xác thực:', error);
      return res.status(502).json({
        success: false,
        message: 'Tài khoản đã được tạo nhưng chưa gửi được mã xác thực. Hãy yêu cầu gửi lại mã.'
      });
    }

    return res.status(201).json({
      success: true,
      message: 'Đăng ký thành công. Hãy nhập mã xác thực đã gửi đến email trước khi đăng nhập.'
    });
  } catch (error) {
    console.error('Lỗi register:', error);
    return res.status(500).json({
      success: false,
      message: 'Đã có lỗi xảy ra phía máy chủ.',
      error: error.message
    });
  }
};

exports.verifyEmail = async (req, res) => {
  try {
    const token = String(req.body.token || '').trim();
    if (/^[a-f0-9]{64}$/i.test(token)) {
      const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
      const [result] = await pool.query(
        `UPDATE users
         SET email_verified = 1,
             email_verification_token = NULL,
             email_verification_expires_at = NULL,
             email_verification_attempts = 0
         WHERE email_verification_token = ?
           AND email_verification_expires_at > UTC_TIMESTAMP()
           AND email_verified = 0`,
        [tokenHash]
      );

      if (!result.affectedRows) {
        return res.status(400).json({
          success: false,
          message: 'Liên kết xác thực cũ không hợp lệ hoặc đã hết hạn. Hãy yêu cầu mã mới.'
        });
      }

      return res.json({
        success: true,
        message: 'Email đã được xác thực. Bạn có thể đăng nhập.'
      });
    }

    const email = String(req.body.email || '').trim().toLowerCase();
    const code = String(req.body.code || '').trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !/^\d{6}$/.test(code)) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng nhập email hợp lệ và mã xác thực gồm 6 chữ số.'
      });
    }

    const [users] = await pool.query(
      `SELECT id, email_verification_token, email_verification_attempts,
              email_verified, email_verification_expires_at > UTC_TIMESTAMP() AS code_is_valid
       FROM users
       WHERE email = ?`,
      [email]
    );
    const user = users[0];
    if (
      !user
      || Number(user.email_verified) === 1
      || !user.email_verification_token
      || Number(user.code_is_valid) !== 1
    ) {
      return res.status(400).json({
        success: false,
        message: 'Mã xác thực không hợp lệ hoặc đã hết hạn. Hãy yêu cầu mã mới.'
      });
    }

    const attempts = Number(user.email_verification_attempts || 0);
    if (attempts >= 5) {
      return res.status(429).json({
        success: false,
        message: 'Bạn đã nhập sai quá số lần cho phép. Hãy yêu cầu gửi mã mới.'
      });
    }

    const codeHash = crypto.createHmac('sha256', EMAIL_VERIFICATION_SECRET).update(code).digest('hex');
    const storedHash = String(user.email_verification_token);
    const codeMatches = /^[a-f0-9]{64}$/i.test(storedHash)
      && crypto.timingSafeEqual(Buffer.from(codeHash, 'hex'), Buffer.from(storedHash, 'hex'));

    if (!codeMatches) {
      const [attemptResult] = await pool.query(
        `UPDATE users
         SET email_verification_attempts = email_verification_attempts + 1
         WHERE id = ?
           AND email_verification_token = ?
           AND email_verification_expires_at > UTC_TIMESTAMP()
           AND email_verified = 0
           AND email_verification_attempts < 5`,
        [user.id, storedHash]
      );
      if (!attemptResult.affectedRows) {
        return res.status(429).json({
          success: false,
          message: 'Bạn đã nhập sai quá số lần cho phép. Hãy yêu cầu gửi mã mới.'
        });
      }

      const remainingAttempts = Math.max(0, 4 - attempts);
      return res.status(400).json({
        success: false,
        message: remainingAttempts
          ? `Mã xác thực không đúng. Bạn còn ${remainingAttempts} lần thử.`
          : 'Mã xác thực không đúng. Hãy yêu cầu gửi mã mới.'
      });
    }

    const [result] = await pool.query(
      `UPDATE users
       SET email_verified = 1,
           email_verification_token = NULL,
           email_verification_expires_at = NULL,
           email_verification_attempts = 0
       WHERE id = ?
         AND email_verification_token = ?
         AND email_verification_expires_at > UTC_TIMESTAMP()
         AND email_verified = 0
         AND email_verification_attempts < 5`,
      [user.id, storedHash]
    );

    if (!result.affectedRows) {
      return res.status(400).json({
        success: false,
        message: 'Mã xác thực không hợp lệ hoặc đã hết hạn. Hãy yêu cầu mã mới.'
      });
    }

    return res.json({
      success: true,
      message: 'Email đã được xác thực. Bạn có thể đăng nhập.'
    });
  } catch (error) {
    console.error('Lỗi xác thực email:', error);
    return res.status(500).json({
      success: false,
      message: 'Không thể xác thực email lúc này.'
    });
  }
};

exports.resendEmailVerification = async (req, res) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    if (!email) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng nhập email.'
      });
    }

    if (!emailService.isConfigured()) {
      return res.status(503).json({
        success: false,
        message: 'Hệ thống chưa cấu hình gửi email xác thực. Vui lòng liên hệ quản trị viên.'
      });
    }

    const [rows] = await pool.query(
      'SELECT id, name, email, email_verified FROM users WHERE email = ?',
      [email]
    );
    if (rows.length && !rows[0].email_verified) {
      await issueEmailVerification(rows[0]);
    }

    return res.json({
      success: true,
      message: 'Nếu email thuộc tài khoản chưa xác thực, mã mới sẽ được gửi đến hộp thư đó.'
    });
  } catch (error) {
    console.error('Lỗi gửi lại email xác thực:', error);
    return res.status(502).json({
      success: false,
      message: 'Không gửi được email xác thực. Vui lòng thử lại sau.'
    });
  }
};

// [POST] /api/auth/login - Đăng nhập tài khoản
exports.login = async (req, res) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const { password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng nhập email và mật khẩu.'
      });
    }

    // Tìm người dùng theo email
    const [rows] = await pool.query('SELECT * FROM users WHERE email = ?', [email]);
    if (rows.length === 0) {
      return res.status(401).json({
        success: false,
        message: 'Email hoặc mật khẩu không chính xác.'
      });
    }

    const user = rows[0];

    // Kiểm tra mật khẩu
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Email hoặc mật khẩu không chính xác.'
      });
    }

    if (user.role !== 'admin' && !user.email_verified) {
      return res.status(403).json({
        success: false,
        message: 'Vui lòng xác thực email từ liên kết đã gửi trước khi đăng nhập.'
      });
    }

    const token = generateToken(user);

    // Ẩn mật khẩu khi trả về client
    delete user.password;

    return res.json({
      success: true,
      message: 'Đăng nhập thành công!',
      token,
      user
    });
  } catch (error) {
    console.error('Lỗi login:', error);
    return res.status(500).json({
      success: false,
      message: 'Đã có lỗi xảy ra phía máy chủ.',
      error: error.message
    });
  }
};

// [GET] /api/auth/me - Lấy thông tin tài khoản hiện tại
exports.getMe = async (req, res) => {
  try {
    return res.json({
      success: true,
      user: req.user
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Lỗi server.',
      error: error.message
    });
  }
};

// [PUT] /api/auth/profile - Cập nhật thông tin cá nhân
exports.updateProfile = async (req, res) => {
  try {
    const name = String(req.body.name || '').trim();
    const phone = String(req.body.phone || '').trim();
    const address = String(req.body.address || '').trim();
    const userId = req.user.id;

    if (!name) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng nhập họ tên.'
      });
    }

    await pool.query(
      'UPDATE users SET name = ?, phone = ?, address = ? WHERE id = ?',
      [name, phone, address, userId]
    );

    const [rows] = await pool.query(
      'SELECT id, name, email, phone, address, role FROM users WHERE id = ?',
      [userId]
    );

    return res.json({
      success: true,
      message: 'Cập nhật thông tin thành công!',
      user: rows[0]
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Lỗi server khi cập nhật thông tin.',
      error: error.message
    });
  }
};

// [POST] /api/auth/change-password - Đổi mật khẩu
exports.changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const userId = req.user.id;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng nhập mật khẩu hiện tại và mật khẩu mới.'
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Mật khẩu mới phải có tối thiểu 6 ký tự.'
      });
    }

    const [rows] = await pool.query('SELECT password FROM users WHERE id = ?', [userId]);
    const user = rows[0];

    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      return res.status(400).json({
        success: false,
        message: 'Mật khẩu hiện tại không đúng.'
      });
    }

    const salt = await bcrypt.genSalt(10);
    const hashed = await bcrypt.hash(newPassword, salt);

    await pool.query('UPDATE users SET password = ? WHERE id = ?', [hashed, userId]);

    return res.json({
      success: true,
      message: 'Đổi mật khẩu thành công!'
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Lỗi server khi đổi mật khẩu.',
      error: error.message
    });
  }
};

// [POST] /api/auth/forgot-password - Quên mật khẩu
exports.forgotPassword = async (req, res) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng nhập email hợp lệ.'
      });
    }

    if (!emailService.isConfigured()) {
      return res.status(503).json({
        success: false,
        message: 'Hệ thống chưa cấu hình gửi email. Vui lòng liên hệ quản trị viên.'
      });
    }
    if (!PASSWORD_RESET_SECRET) {
      return res.status(503).json({
        success: false,
        message: 'Hệ thống chưa cấu hình bảo mật đặt lại mật khẩu.'
      });
    }

    const [rows] = await pool.query('SELECT id FROM users WHERE email = ?', [email]);
    if (rows.length === 0) {
      return res.json({
        success: true,
        message: 'Nếu email thuộc tài khoản, mã xác nhận sẽ được gửi.'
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
        message: 'Nếu email thuộc tài khoản, mã xác nhận sẽ được gửi.'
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
        console.error('Không thể hủy mã sau lỗi gửi email:', deleteError);
      }
      throw error;
    }

    return res.json({
      success: true,
      message: 'Nếu email thuộc tài khoản, mã xác nhận sẽ được gửi.'
    });
  } catch (error) {
    console.error('Lỗi gửi email khôi phục mật khẩu:', error);
    return res.status(502).json({
      success: false,
      message: 'Không gửi được email khôi phục mật khẩu. Vui lòng thử lại sau.'
    });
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
    if (Number(reset.attempts) >= MAX_PASSWORD_RESET_ATTEMPTS) {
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
      return res.status(attempts >= MAX_PASSWORD_RESET_ATTEMPTS ? 429 : 400).json({
        success: false,
        message: attempts >= MAX_PASSWORD_RESET_ATTEMPTS
          ? 'Bạn đã nhập sai quá số lần cho phép. Vui lòng yêu cầu mã mới.'
          : invalidCodeMessage
      });
    }

    const [users] = await connection.query('SELECT id FROM users WHERE email = ? FOR UPDATE', [email]);
    if (!users.length) {
      await connection.query('DELETE FROM password_reset_codes WHERE email = ?', [email]);
      await connection.commit();
      return res.status(400).json({ success: false, message: invalidCodeMessage });
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);
    await connection.query('UPDATE users SET password = ? WHERE id = ?', [passwordHash, users[0].id]);
    await connection.query('DELETE FROM password_reset_codes WHERE email = ?', [email]);
    await connection.commit();
    return res.json({ success: true, message: 'Đặt lại mật khẩu thành công. Bạn có thể đăng nhập.' });
  } catch (error) {
    if (connection) {
      try {
        await connection.rollback();
      } catch (rollbackError) {
        console.error('Lỗi hoàn tác giao dịch đặt lại mật khẩu:', rollbackError);
      }
    }
    console.error('Lỗi đặt lại mật khẩu:', error);
    return res.status(500).json({
      success: false,
      message: 'Không thể đặt lại mật khẩu lúc này. Vui lòng thử lại sau.'
    });
  } finally {
    if (connection) connection.release();
  }
};
