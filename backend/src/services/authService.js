import crypto from 'crypto';
import sendEmail from '../utils/sendEmail.js';

export const OTP_EXPIRY_MS = 5 * 60 * 1000; // 5 minutes
export const RESEND_COOLDOWN_MS = 60 * 1000; // 60 seconds
export const RESET_SESSION_EXPIRY_MS = 10 * 60 * 1000; // 10 minutes
export const MAX_OTP_ATTEMPTS = 5;
export const PASSWORD_RESET_PURPOSE = 'password_reset';

const getPrimaryClientUrl = () => {
  const raw = process.env.CLIENT_URL || 'http://localhost:5173';
  return raw.split(',')[0].trim().replace(/\/+$/, '');
};

const getOtpHmacSecret = () => {
  const secret = process.env.OTP_HASH_SECRET?.trim() || process.env.JWT_SECRET?.trim();
  if (!secret) {
    throw new Error('OTP hashing secret is not configured (set OTP_HASH_SECRET or JWT_SECRET)');
  }
  return secret;
};

export const generateEmailVerificationToken = () => {
  return crypto.randomBytes(32).toString('hex');
};

export const generatePasswordResetOtp = () => {
  const otp = crypto.randomInt(100000, 1000000).toString();
  const now = Date.now();
  return {
    otp,
    otpExpiresAt: new Date(now + OTP_EXPIRY_MS),
    resendAvailableAt: new Date(now + RESEND_COOLDOWN_MS),
    recordExpiresAt: new Date(now + OTP_EXPIRY_MS + RESET_SESSION_EXPIRY_MS + 60 * 60 * 1000),
  };
};

export const hashPasswordResetOtp = (otp, email, purpose = PASSWORD_RESET_PURPOSE) => {
  const normalizedEmail = String(email || '').trim().toLowerCase();
  const payload = `${purpose}:${normalizedEmail}:${String(otp)}`;
  return crypto.createHmac('sha256', getOtpHmacSecret()).update(payload).digest('hex');
};

export const verifyPasswordResetOtpHash = (otp, email, expectedHash, purpose = PASSWORD_RESET_PURPOSE) => {
  if (!expectedHash || typeof otp !== 'string') return false;
  const candidateHash = hashPasswordResetOtp(otp, email, purpose);
  const candidateBuf = Buffer.from(candidateHash, 'hex');
  const expectedBuf = Buffer.from(String(expectedHash), 'hex');
  if (candidateBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(candidateBuf, expectedBuf);
};

export const generateResetSessionToken = () => {
  const resetToken = crypto.randomBytes(32).toString('hex');
  const resetTokenExpiresAt = new Date(Date.now() + RESET_SESSION_EXPIRY_MS);
  return { resetToken, resetTokenExpiresAt };
};

export const hashResetSessionToken = (resetToken) => {
  return crypto.createHmac('sha256', getOtpHmacSecret()).update(`reset_session:${String(resetToken)}`).digest('hex');
};

export const buildPasswordResetOtpEmail = (otp) => {
  const safeDigits = String(otp).replace(/\D/g, '').slice(0, 6);
  const text = [
    'CodeMandli — Password Reset Verification',
    '',
    'We received a request to reset your CodeMandli account password.',
    `Your 6-digit verification code (OTP) is: ${safeDigits}`,
    '',
    'This code expires in 5 minutes and can only be used once.',
    'Never share this code with anyone. CodeMandli staff will never ask for your OTP.',
    '',
    'If you did not request a password reset, you can safely ignore this email. Your password will remain unchanged.',
  ].join('\n');

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>CodeMandli Password Reset OTP</title>
</head>
<body style="margin:0;padding:0;background-color:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Inter,Arial,sans-serif;color:#0f172a;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#f8fafc;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:520px;background-color:#ffffff;border:1px solid #e2e8f0;border-radius:16px;overflow:hidden;box-shadow:0 4px 16px rgba(15,23,42,0.06);">
          <tr>
            <td style="background:linear-gradient(135deg,#4f46e5 0%,#4338ca 100%);padding:28px 32px;text-align:center;">
              <div style="display:inline-block;padding:8px 14px;border-radius:10px;background-color:rgba(255,255,255,0.16);color:#ffffff;font-size:18px;font-weight:700;letter-spacing:-0.02em;">
                &lt;/&gt; CodeMandli
              </div>
              <p style="margin:10px 0 0;color:#e0e7ff;font-size:13px;">Developer Collaboration Platform</p>
            </td>
          </tr>
          <tr>
            <td style="padding:32px 32px 24px;">
              <h1 style="margin:0 0 12px;font-size:22px;font-weight:700;color:#0f172a;letter-spacing:-0.01em;">
                Password Reset Verification
              </h1>
              <p style="margin:0 0 24px;font-size:15px;line-height:1.6;color:#475569;">
                Use the one-time verification code below to reset the password for your CodeMandli account.
              </p>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 24px;">
                <tr>
                  <td align="center" style="background-color:#eef2ff;border:1px solid #c7d2fe;border-radius:12px;padding:22px 16px;">
                    <div style="font-size:11px;font-weight:600;text-transform:uppercase;letter-spacing:0.1em;color:#4338ca;margin-bottom:8px;">
                      Verification Code
                    </div>
                    <div style="font-family:'JetBrains Mono',Consolas,Monaco,'Courier New',monospace;font-size:34px;font-weight:700;letter-spacing:8px;color:#1e1b4b;line-height:1.2;">
                      ${safeDigits}
                    </div>
                    <div style="margin-top:10px;font-size:13px;color:#4f46e5;font-weight:500;">
                      Expires in 5 minutes
                    </div>
                  </td>
                </tr>
              </table>
              <div style="background-color:#fffbeb;border:1px solid #fde68a;border-radius:10px;padding:14px 16px;margin-bottom:20px;">
                <p style="margin:0;font-size:13px;line-height:1.5;color:#92400e;">
                  <strong>Security Notice:</strong> Never share this code with anyone. This code is single-use and will automatically expire after 5 minutes.
                </p>
              </div>
              <p style="margin:0;font-size:14px;line-height:1.6;color:#64748b;">
                If you did not request a password reset, please ignore this email. No changes have been made to your account.
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding:18px 32px 24px;border-top:1px solid #f1f5f9;text-align:center;">
              <p style="margin:0;font-size:12px;color:#94a3b8;">
                This is an automated security email from CodeMandli. Please do not reply.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  return { text, html };
};

export const sendVerificationEmail = async (user, verificationToken) => {
  const verificationUrl = `${getPrimaryClientUrl()}/verify-email/${verificationToken}`;

  const message = `
    <h1>Email Verification</h1>
    <p>Please verify your email by clicking the link below:</p>
    <a href="${verificationUrl}">Verify Email</a>
    <p>This link will expire in 24 hours.</p>
  `;

  await sendEmail({
    email: user.email,
    subject: 'CodeMandli - Email Verification',
    message: 'Please verify your email',
    html: message,
  });
};

export const sendPasswordResetOtpEmail = async (user, otp) => {
  const { text, html } = buildPasswordResetOtpEmail(otp);

  await sendEmail({
    email: user.email,
    subject: 'CodeMandli - Password Reset Verification Code',
    message: text,
    html,
  });
};
