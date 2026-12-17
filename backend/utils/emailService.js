let nodemailer = null;
try {
  nodemailer = require('nodemailer');
} catch (err) {
  console.warn('nodemailer chưa được cài đặt:', err.message);
}

let Resend = null;
try {
  ({ Resend } = require('resend'));
} catch (err) {
  console.warn('resend chưa được cài đặt:', err.message);
}

let transporter;

function isResendConfigured() {
  return Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
}

function isSmtpConfigured() {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
}

function isConfigured() {
  return isResendConfigured() || isSmtpConfigured();
}

function getTransporter() {
  if (!isSmtpConfigured()) {
    throw new Error('SMTP chưa được cấu hình.');
  }

  if (!transporter) {
    const port = Number(process.env.SMTP_PORT) || 465;
    const secure = process.env.SMTP_SECURE
      ? process.env.SMTP_SECURE.toLowerCase() === 'true'
      : port === 465;

    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
      }
    });
  }

  return transporter;
}

async function sendEmail(email, subject, text, html) {
  if (isResendConfigured()) {
    const resend = new Resend(process.env.RESEND_API_KEY);
    const { error } = await resend.emails.send({
      from: process.env.EMAIL_FROM,
      to: email,
      subject,
      text,
      html
    });

    if (error) {
      throw new Error(`Resend không gửi được email xác thực: ${error.message}`);
    }

    return;
  }

  await getTransporter().sendMail({
    from: process.env.SMTP_FROM || process.env.SMTP_USER,
    to: email,
    subject,
    text,
    html
  });
}

async function sendVerificationCode(email, code) {
  const text = `Mã xác thực email tài khoản LuniHome của bạn là ${code}. Mã có hiệu lực trong 15 phút. Nếu bạn không đăng ký tài khoản, hãy bỏ qua email này.`;
  const html = `
    <div style="font-family:Arial,sans-serif;line-height:1.6;color:#2b251f">
      <h2>Mã xác thực email LuniHome</h2>
      <p>Nhập mã sau trên trang xác thực để hoàn tất đăng ký:</p>
      <p style="font-size:30px;font-weight:bold;letter-spacing:8px;color:#b78435">${code}</p>
      <p>Mã có hiệu lực trong 15 phút. Nếu bạn không đăng ký tài khoản, hãy bỏ qua email này.</p>
    </div>
  `;
  return sendEmail(email, 'Mã xác thực tài khoản LuniHome', text, html);
}

async function sendTemporaryPassword(email, password) {
  const text = `Mật khẩu tạm thời cho tài khoản LuniHome của bạn là ${password}. Hãy đăng nhập và đổi mật khẩu ngay sau đó. Nếu bạn không yêu cầu đặt lại mật khẩu, hãy liên hệ bộ phận hỗ trợ.`;
  const html = `
    <div style="font-family:Arial,sans-serif;line-height:1.6;color:#2b251f">
      <h2>Đặt lại mật khẩu LuniHome</h2>
      <p>Mật khẩu tạm thời của bạn:</p>
      <p style="font-size:20px;font-weight:bold;color:#b78435">${password}</p>
      <p>Hãy đăng nhập và đổi mật khẩu ngay sau đó.</p>
    </div>
  `;
  return sendEmail(email, 'Mật khẩu tạm thời LuniHome', text, html);
}

module.exports = { isConfigured, sendVerificationCode, sendTemporaryPassword };
