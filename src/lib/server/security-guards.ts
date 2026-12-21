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
 * Returns an unpredictable runtime-only secret for non-production local development.
 * In production, session signing refuses ephemeral fallbacks and fails fast.
 */
export function getRuntimeFallbackSecret(kind: 'session' | 'invite'): string {
  if (kind === 'session' && process.env.NODE_ENV === 'production') {
    throw new Error(
      'Ephemeral session secrets are disallowed in production. Set PORTAL_SESSION_SECRET (>= 32 bytes).'
    );
  }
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

const LOOPBACK_HOSTS = new Set(['localhost', 'localhost:3000', '127.0.0.1', '127.0.0.1:3000']);
const AI_STUDIO_PREVIEW_HOST_RE = /^ais-(?:dev|pre)-[a-z0-9-]+\.[a-z0-9-]+\.run\.app$/i;

function getConfiguredAppHost(): string | null {
  const raw = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (!raw) return null;
  try {
    return new URL(raw).host.toLowerCase();
  } catch {
    return null;
  }
}

/**
 * Validates that state-changing requests originate from the same host (CSRF protection
 * for cookie-authenticated endpoints), including reverse-proxied preview environments.
 */
export function verifySameOrigin(request: Request): boolean {
  const originHeader = request.headers.get('origin');
  const refererHeader = request.headers.get('referer');
  const rawSource = originHeader || refererHeader;
  if (!rawSource) {
    return false;
  }

  let urlHost = '';
  try {
    urlHost = new URL(request.url).host.toLowerCase();
  } catch {
    urlHost = '';
  }

  const expectedHost = (
    request.headers.get('x-forwarded-host') ||
    request.headers.get('host') ||
    urlHost
  )
    .split(',')[0]
    ?.trim()
    .toLowerCase();

  if (!expectedHost) return false;

  try {
    const parsedOrigin = new URL(rawSource);
    const sourceHost = parsedOrigin.host.toLowerCase();
    if (sourceHost === expectedHost) {
      return true;
    }

    // If both Origin and Referer are present, require them to agree on host
    if (originHeader && refererHeader) {
      const refHost = new URL(refererHeader).host.toLowerCase();
      if (refHost !== sourceHost) {
        return false;
      }
    }

    // When reverse-proxied to loopback dev server, allow configured app host, AI Studio preview hosts,
    // or browser-enforced same-origin Fetch Metadata behind local proxies.
    if (LOOPBACK_HOSTS.has(expectedHost)) {
      const configuredHost = getConfiguredAppHost();
      if (configuredHost && sourceHost === configuredHost) {
        return true;
      }
      if (AI_STUDIO_PREVIEW_HOST_RE.test(parsedOrigin.hostname)) {
        return true;
      }
      const secFetchSite = request.headers.get('sec-fetch-site')?.trim().toLowerCase();
      if (secFetchSite === 'same-origin') {
        return true;
      }
    }

    return false;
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
