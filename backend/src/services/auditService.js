import AuditLog from '../models/auditLog.model.js';

const FORBIDDEN_KEYS = new Set([
  'password',
  'token',
  'jwt',
  'secret',
  'apikey',
  'api_key',
  'accesstoken',
  'refreshtoken',
  'resetpasswordtoken',
  'emailverificationtoken',
  'otphash',
]);

const sanitizeAuditMetadata = (value, depth = 0) => {
  if (depth > 3 || value === null || value === undefined) return value;
  if (Array.isArray(value)) {
    return value.slice(0, 20).map((item) => sanitizeAuditMetadata(item, depth + 1));
  }
  if (typeof value === 'object') {
    const clean = {};
    for (const [k, v] of Object.entries(value)) {
      if (FORBIDDEN_KEYS.has(k.toLowerCase())) continue;
      clean[k] = sanitizeAuditMetadata(v, depth + 1);
    }
    return clean;
  }
  if (typeof value === 'string') return value.slice(0, 300);
  return value;
};

export const recordAdminAudit = async ({
  adminId,
  action,
  targetType,
  targetId = null,
  summary,
  metadata = {},
  req = null,
}) => {
  try {
    if (!adminId || !action || !targetType || !summary) return null;
    const rawIp = req?.ip || req?.headers?.['x-forwarded-for'] || '';
    const ipAddress = String(rawIp).split(',')[0].trim().slice(0, 64);

    return await AuditLog.create({
      admin: adminId,
      action,
      targetType,
      targetId: targetId || null,
      summary: String(summary).slice(0, 300),
      metadata: sanitizeAuditMetadata(metadata),
      ipAddress,
    });
  } catch (err) {
    if (process.env.NODE_ENV !== 'test') {
      console.warn('Audit log write skipped:', err.message);
    }
    return null;
  }
};
