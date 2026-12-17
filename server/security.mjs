// Security, anti-scam, sanitization, rate limiting, and audit logging helpers

const SUSPICIOUS_URL_REGEX = /(https?:\/\/[^\s]+)/gi;
const PHISHING_DOMAINS = [
  'bit.ly',
  'tinyurl.com',
  'rb.gy',
  't.me',
  'wa.me',
  'ngrok',
  'verify-upi',
  'kyc-update',
  'claim-reward',
];
const SCAM_PHRASES = [
  'send advance',
  'pay via this link',
  'share otp',
  'upi pin',
  'booking deposit outside',
  'crypto transfer',
  'urgent money',
  'verify bank',
  'click to claim',
];

/**
 * Basic HTML/control-char sanitizer for user-provided strings (XSS defense-in-depth).
 */
export function sanitizeText(value, maxLen = 1000) {
  if (typeof value !== 'string') return '';
  return value
    .replace(/[<>]/g, '')
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .trim()
    .slice(0, maxLen);
}

/**
 * Inspects message content for suspicious links, off-platform redirects, or payment/OTP scam signals.
 */
export function analyzeMessageSafety(text) {
  const lower = (text || '').toLowerCase();
  const urls = text.match(SUSPICIOUS_URL_REGEX) || [];
  const flags = [];

  for (const url of urls) {
    const uLower = url.toLowerCase();
    if (PHISHING_DOMAINS.some((d) => uLower.includes(d))) {
      flags.push(`Shortened or unverified external link detected (${url})`);
    } else if (!uLower.startsWith('https://')) {
      flags.push(`Unencrypted HTTP link detected (${url})`);
    } else {
      flags.push(`External link shared (${url}) — verify before clicking`);
    }
  }

  for (const phrase of SCAM_PHRASES) {
    if (lower.includes(phrase)) {
      flags.push(`Potential payment/credential scam phrase: "${phrase}"`);
    }
  }

  return {
    flagged: flags.length > 0,
    severity: flags.some((f) => f.includes('scam') || f.includes('Shortened')) ? 'high' : flags.length ? 'medium' : 'none',
    warnings: flags,
  };
}

/**
 * Simple in-memory sliding-window rate limiter per IP + route bucket.
 */
export function createRateLimiter({ windowMs = 60_000, max = 120 } = {}) {
  const hits = new Map();
  return (req, res, next) => {
    const key = `${req.ip || 'local'}:${req.baseUrl || ''}`;
    const now = Date.now();
    const record = hits.get(key) || [];
    const recent = record.filter((t) => now - t < windowMs);
    recent.push(now);
    hits.set(key, recent);

    res.setHeader('X-RateLimit-Limit', String(max));
    res.setHeader('X-RateLimit-Remaining', String(Math.max(0, max - recent.length)));

    if (recent.length > max) {
      return res.status(429).json({
        error: 'Rate limit exceeded. Please slow down to protect community safety.',
      });
    }
    next();
  };
}

/**
 * Records an immutable-style security/admin audit log entry.
 */
export function recordAudit(store, { actorId, action, targetType, targetId, details, risk = 'low' }) {
  const entry = {
    id: `aud_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString(),
    actorId,
    action,
    targetType,
    targetId,
    details: sanitizeText(details, 300),
    risk,
  };
  store.auditLogs.unshift(entry);
  if (store.auditLogs.length > 200) {
    store.auditLogs.length = 200;
  }
  return entry;
}

/**
 * Applies field-level privacy filtering for profile reads (Public vs Connections vs Private).
 */
export function applyProfilePrivacy(profile, viewerId, isConnected) {
  if (!profile) return null;
  if (profile.id === viewerId) return profile;

  const privacy = profile.privacy || {};
  const canSee = (field) => {
    const level = privacy[field] || 'public';
    if (level === 'public') return true;
    if (level === 'connections') return Boolean(isConnected);
    return false;
  };

  return {
    ...profile,
    mobile: canSee('mobile') ? profile.mobile : 'Hidden (privacy protected)',
    email: canSee('email') ? profile.email : 'Hidden (privacy protected)',
    neighborhood: canSee('location') ? profile.neighborhood : profile.city,
    budgetRange: canSee('budget') ? profile.budgetRange : 'Shared on match',
    availability: canSee('availability') ? profile.availability : [],
    // Government ID document data is never exposed to other users
    govtIdReference: undefined,
  };
}
