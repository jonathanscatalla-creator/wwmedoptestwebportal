import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { verifyAccountPassword } from '@/lib/auth-security';

const SCRYPT_KEYLEN = 64;
const SCRYPT_PARAMS = { N: 16384, r: 8, p: 1 } as const;

type GlobalSecurityCache = typeof globalThis & {
  __wwmeRuntimeSessionSecret?: string;
  __wwmeRuntimeInviteSecret?: string;
  __wwmeRateLimitBuckets?: Map<string, number[]>;
};

function getGlobalCache(): GlobalSecurityCache {
  return globalThis as GlobalSecurityCache;
}

/**
 * Returns an unpredictable runtime-only secret when an environment secret is not set.
 * Never falls back to a hardcoded static string.
 */
export function getRuntimeFallbackSecret(kind: 'session' | 'invite'): string {
  const cache = getGlobalCache();
  if (kind === 'session') {
    if (!cache.__wwmeRuntimeSessionSecret) {
      cache.__wwmeRuntimeSessionSecret = randomBytes(32).toString('hex');
    }
    return cache.__wwmeRuntimeSessionSecret;
  }
  if (!cache.__wwmeRuntimeInviteSecret) {
    cache.__wwmeRuntimeInviteSecret = randomBytes(32).toString('hex');
  }
  return cache.__wwmeRuntimeInviteSecret;
}

/**
 * Hashes a user password with per-user random salt using Node's scrypt.
 * Format: scrypt$<saltHex>$<derivedKeyHex>
 */
export function hashPasswordScrypt(plainPassword: string): string {
  if (plainPassword.startsWith('scrypt$')) {
    return plainPassword;
  }
  const salt = randomBytes(16).toString('hex');
  const derived = scryptSync(plainPassword, salt, SCRYPT_KEYLEN, SCRYPT_PARAMS).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

/**
 * Verifies a password on the server against either a modern `scrypt$` hash
 * or a legacy `sha256$` hash (flagging `needsRehash` for transparent migration).
 */
export function verifyPasswordServer(
  email: string,
  candidatePassword: string,
  storedHash: string
): { valid: boolean; needsRehash: boolean } {
  if (!storedHash || !candidatePassword) {
    return { valid: false, needsRehash: false };
  }

  if (storedHash.startsWith('scrypt$')) {
    const parts = storedHash.split('$');
    if (parts.length !== 3) return { valid: false, needsRehash: false };
    const [, salt, expectedHex] = parts;
    if (!salt || !expectedHex) return { valid: false, needsRehash: false };
    try {
      const actual = scryptSync(candidatePassword, salt, SCRYPT_KEYLEN, SCRYPT_PARAMS);
      const expected = Buffer.from(expectedHex, 'hex');
      if (actual.length !== expected.length) return { valid: false, needsRehash: false };
      return { valid: timingSafeEqual(actual, expected), needsRehash: false };
    } catch {
      return { valid: false, needsRehash: false };
    }
  }

  const legacyOk = verifyAccountPassword(email, candidatePassword, storedHash);
  return { valid: legacyOk, needsRehash: legacyOk };
}

/**
 * Extracts best-effort client IP from reverse-proxy headers for rate limiting.
 */
export function getClientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first;
  }
  return request.headers.get('x-real-ip')?.trim() || 'unknown';
}

/**
 * In-memory sliding-window rate limiter to protect login & claim endpoints from brute-force guesses.
 */
export function checkRateLimit(
  bucket: string,
  key: string,
  maxAttempts: number,
  windowMs: number
): { allowed: boolean; retryAfterSeconds: number } {
  const cache = getGlobalCache();
  if (!cache.__wwmeRateLimitBuckets) {
    cache.__wwmeRateLimitBuckets = new Map<string, number[]>();
  }

  const fullKey = `${bucket}:${key.toLowerCase()}`;
  const now = Date.now();
  const cutoff = now - windowMs;
  const existing = (cache.__wwmeRateLimitBuckets.get(fullKey) ?? []).filter((ts) => ts > cutoff);

  if (existing.length >= maxAttempts) {
    const oldest = existing[0] ?? now;
    const retryAfterSeconds = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
    cache.__wwmeRateLimitBuckets.set(fullKey, existing);
    return { allowed: false, retryAfterSeconds };
  }

  existing.push(now);
  cache.__wwmeRateLimitBuckets.set(fullKey, existing);

  // Periodic cleanup to keep map bounded
  if (cache.__wwmeRateLimitBuckets.size > 2000) {
    for (const [k, list] of cache.__wwmeRateLimitBuckets.entries()) {
      const fresh = list.filter((ts) => ts > cutoff);
      if (fresh.length === 0) cache.__wwmeRateLimitBuckets.delete(k);
      else cache.__wwmeRateLimitBuckets.set(k, fresh);
    }
  }

  return { allowed: true, retryAfterSeconds: 0 };
}

/**
 * Validates that state-changing requests originate from the same host (CSRF protection
 * for cookie-authenticated endpoints).
 */
export function verifySameOrigin(request: Request): boolean {
  const originHeader = request.headers.get('origin');
  const refererHeader = request.headers.get('referer');
  const rawSource = originHeader || refererHeader;
  if (!rawSource) {
    // Allow non-browser / same-origin server calls only if explicit custom header is present
    // or if no cookies are attached.
    return !request.headers.get('cookie') || Boolean(request.headers.get('x-requested-with'));
  }

  const expectedHost = (
    request.headers.get('x-forwarded-host') ||
    request.headers.get('host') ||
    ''
  )
    .split(',')[0]
    ?.trim()
    .toLowerCase();

  if (!expectedHost) return true;

  try {
    const parsed = new URL(rawSource);
    return parsed.host.toLowerCase() === expectedHost;
  } catch {
    return false;
  }
}

/**
 * Escapes HTML special characters before interpolating user strings into outbound emails.
 */
export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
