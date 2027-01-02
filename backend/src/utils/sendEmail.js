const BREVO_API_URL = 'https://api.brevo.com/v3/smtp/email';
const EMAIL_TIMEOUT_MS = 10000;

export const isEmailConfigured = () => {
  const key = process.env.BREVO_API_KEY?.trim() || '';
  const from = process.env.EMAIL_FROM?.trim() || '';
  if (!key || !from) return false;
  if (/^your_|placeholder|example/i.test(key)) return false;
  return true;
};

const sendEmail = async (options) => {
  const apiKey = process.env.BREVO_API_KEY?.trim();
  const senderEmail = process.env.EMAIL_FROM?.trim();
  const senderName = process.env.EMAIL_FROM_NAME?.trim() || 'CodeMandli';

  if (!apiKey || !senderEmail) {
    throw new Error('Email service is not configured (missing BREVO_API_KEY or EMAIL_FROM)');
  }

  if (!options?.email || !options?.subject) {
    throw new Error('Email recipient and subject are required');
  }

  const payload = {
    sender: {
      name: senderName,
      email: senderEmail,
    },
    to: [{ email: options.email }],
    subject: options.subject,
    ...(options.html ? { htmlContent: options.html } : {}),
    ...(options.message ? { textContent: options.message } : {}),
  };

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), EMAIL_TIMEOUT_MS);

  try {
    const response = await fetch(BREVO_API_URL, {
      method: 'POST',
      headers: {
        accept: 'application/json',
        'content-type': 'application/json',
        'api-key': apiKey,
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    if (!response.ok) {
      let providerMessage = `Brevo API request failed with status ${response.status}`;
      try {
        const errorBody = await response.json();
        if (errorBody?.code) {
          providerMessage = `Brevo API error (${response.status}: ${errorBody.code})`;
        }
      } catch {
        // Ignore JSON parse errors; do not expose raw response body
      }
      const error = new Error(providerMessage);
      error.statusCode = 502;
      throw error;
    }

    const data = await response.json().catch(() => ({}));
    return { messageId: data?.messageId || null };
  } catch (error) {
    if (error.name === 'AbortError') {
      const timeoutError = new Error('Brevo API request timed out');
      timeoutError.statusCode = 504;
      throw timeoutError;
    }
    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
};

export default sendEmail;
