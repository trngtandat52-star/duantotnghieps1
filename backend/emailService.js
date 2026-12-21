const nodemailer = require('nodemailer');
const { Resend } = require('resend');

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

async function sendPasswordResetCode(email, code) {
  const text = `Mã xác nhận đặt lại mật khẩu LuniHome của bạn là ${code}. Mã có hiệu lực trong 10 phút. Nếu bạn không yêu cầu đặt lại mật khẩu, hãy bỏ qua email này.`;
  const html = `
    <div style="font-family:Arial,sans-serif;line-height:1.6;color:#2b251f">
      <h2>Mã đặt lại mật khẩu LuniHome</h2>
      <p>Nhập mã sau để đặt mật khẩu mới:</p>
      <p style="font-size:30px;font-weight:bold;letter-spacing:8px;color:#b78435">${code}</p>
      <p>Mã có hiệu lực trong 10 phút. Không chia sẻ mã này với bất kỳ ai.</p>
    </div>
  `;
  return sendEmail(email, 'Mã đặt lại mật khẩu LuniHome', text, html);
}

module.exports = { isConfigured, sendVerificationCode, sendPasswordResetCode };
