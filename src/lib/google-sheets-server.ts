import {
  createHash,
  createHmac,
  createPrivateKey,
  createSign,
  timingSafeEqual,
  type KeyObject,
} from 'node:crypto';
import firebaseConfig from '../../firebase-applet-config.json';
import {
  buildAuditHashPayload,
  canonicalJson,
  type AuditAction,
  type AuditLogEntry,
} from '@/lib/audit-chain';
import { formatCoupleName } from '@/lib/formatters';
import { getSessionFromRequest } from '@/lib/server/portal-session';
import {
  computeParticipantTotal,
  countDiscernedPreTeamCandidates,
  formatModalitySummary,
  type OfficialWeekendAdminReport,
} from '@/lib/weekend-admin-report-schema';

export const DEFAULT_SPREADSHEET_ID = '1tC1xQafdNBzkeD7PRVjUK5OjXYob3QVsbBBuv4rfCM8';
// Portal sign-ups sync into the "Form responses 1" tab of the WWME DOP Master Directory
// (same 22-column Google Forms layout). The old 2026-2028 Responses sheet
// (1s5fwHXHgq70BkTBZxhXl1HvYj-Wfiik6Bot4LRtwZbM) is no longer written to.
export const DEFAULT_FORMS_REGISTRATIONS_SPREADSHEET_ID = DEFAULT_SPREADSHEET_ID;
export const FORMS_REGISTRATIONS_TAB_TITLE = 'Form responses 1';

export const REQUIRED_TABS: Record<string, string[]> = {
  Weekends: [
    'weekend_id',
    'weekend_code',
    'title',
    'format',
    'start_date',
    'end_date',
    'venue_name',
    'venue_address',
    'status',
    'notes',
    'created_at',
    'conducted_mode',
  ],
  Weekend_Rosters: [
    'roster_id',
    'weekend_id',
    'participant_type',
    'participant_id',
    'role',
    'attendance_status',
    'updated_at',
  ],
  Audit_Logs: [
    'sequence_num',
    'tab_name',
    'record_id',
    'parent_record_id',
    'action',
    'changed_by',
    'changed_at',
    'old_data',
    'new_data',
    'prev_hash',
    'record_hash',
  ],
  Couple_Registrations: [
    'registration_id',
    'submitted_at',
    'consent_given',
    'consent_filler_name',
    'discovered_how',
    'weekend_id',
    'weekend_code',
    'conducted_mode',
    'status',
    'wedding_anniversary',
    'city_of_residence',
    'husband_full_name',
    'husband_nickname',
    'husband_religion',
    'husband_birthyear_or_bday',
    'husband_org_affiliation',
    'husband_email',
    'husband_mobile',
    'husband_whatsapp',
    'husband_viber',
    'husband_messenger',
    'wife_full_name',
    'wife_nickname',
    'wife_religion',
    'wife_birthyear_or_bday',
    'wife_org_affiliation',
    'wife_email',
    'wife_mobile',
    'wife_whatsapp',
    'wife_viber',
    'wife_messenger',
    'reservation_fee_note',
  ],
  Clergy_Registrations: [
    'registration_id',
    'submitted_at',
    'consent_given',
    'consent_filler_name',
    'discovered_how',
    'weekend_id',
    'weekend_code',
    'conducted_mode',
    'vocation_status',
    'ordination_or_vows_anniversary',
    'city_of_residence',
    'full_name_with_title',
    'nickname',
    'religion',
    'birthyear_or_bday',
    'congregation_or_org',
    'email',
    'mobile',
    'whatsapp',
    'viber',
    'messenger',
    'reservation_fee_note',
  ],
  Weekend_Venues: [
    'venue_id',
    'venue_name',
    'venue_type',
    'address',
    'city_province',
    'supported_modes',
    'overnight_rooms',
    'notes',
  ],
  Weekend_Admin_Reports: [
    'weekend_id',
    'weekend_schedule',
    'hosting_unit',
    'venue_name',
    'modality',
    'team_priest',
    'setter_3',
    'setter_2',
    'setter_1',
    'start_couples',
    'start_priests',
    'start_religious',
    'start_total',
    'completed_couples',
    'completed_priests',
    'completed_religious',
    'completed_total',
    'discerned_pre_team_count',
    'rookie_reunion_schedule',
    'rookie_reunion_venue',
    'compliance_status',
    'salubong_held',
    'report_status',
    'zet_override_unlock',
    'updated_at',
    'updated_by',
  ],
  PreTeam_Candidates: [
    'candidate_key',
    'weekend_id',
    'weekend_schedule',
    'row_num',
    'couple_names',
    'residence_area',
    'contact_no',
    'email_address',
    'report_status',
    'updated_at',
  ],
};

function base64UrlEncode(input: string | Buffer): string {
  return Buffer.from(input)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

export function nodeSha256Hex(payload: string): string {
  return createHash('sha256').update(payload, 'utf8').digest('hex');
}

function normalizeServiceAccountEmail(raw: string | undefined): string {
  return (raw || '').trim().replace(/^["']|["']$/g, '').trim();
}

function unwrapSurroundingQuotesAndComma(input: string): string {
  let value = input.trim().replace(/,\s*$/, '').trim();
  while (
    value.length >= 2 &&
    ((value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'")))
  ) {
    value = value.slice(1, -1).trim();
  }
  return value.replace(/[\u201C\u201D\u2018\u2019]/g, '').trim();
}

function tryDecodeBase64Text(input: string): string | null {
  const compact = input.replace(/\s+/g, '');
  if (!compact || compact.length < 32 || !/^[A-Za-z0-9+/=_-]+$/.test(compact)) {
    return null;
  }
  try {
    const normalized = compact.replace(/-/g, '+').replace(/_/g, '/');
    const decoded = Buffer.from(normalized, 'base64').toString('utf8').trim();
    if (decoded.includes('BEGIN ') || (decoded.startsWith('{') && decoded.includes('private_key'))) {
      return decoded;
    }
  } catch {
    // not base64 text
  }
  return null;
}

function extractServiceAccountJsonFields(raw: string): {
  privateKey?: string;
  clientEmail?: string;
} {
  const candidate = unwrapSurroundingQuotesAndComma(raw);
  const decoded =
    !candidate.startsWith('{') ? tryDecodeBase64Text(candidate) ?? candidate : candidate;
  if (!decoded.startsWith('{')) return {};

  try {
    const parsed = JSON.parse(decoded) as { private_key?: unknown; client_email?: unknown };
    return {
      privateKey: typeof parsed.private_key === 'string' ? parsed.private_key : undefined,
      clientEmail: typeof parsed.client_email === 'string' ? parsed.client_email : undefined,
    };
  } catch {
    // Handle pasted JSON whose embedded newlines were unescaped
    const pkMatch = decoded.match(/"private_key"\s*:\s*"([\s\S]*?)"/);
    const emailMatch = decoded.match(/"client_email"\s*:\s*"([^"]+)"/);
    return {
      privateKey: pkMatch?.[1],
      clientEmail: emailMatch?.[1],
    };
  }
}

function formatPemFromBody(body: string, label: 'PRIVATE KEY' | 'RSA PRIVATE KEY'): string {
  const lines = body.match(/.{1,64}/g) ?? [];
  return `-----BEGIN ${label}-----\n${lines.join('\n')}\n-----END ${label}-----\n`;
}

function normalizeServiceAccountPrivateKey(raw: string | undefined): string {
  if (!raw) return '';
  let value = unwrapSurroundingQuotesAndComma(raw);

  // Support URL-encoded PEM values (%0A, %2B, %2F, %3D, %20)
  if (/%0A|%2B|%2F|%3D|%20/i.test(value)) {
    try {
      value = decodeURIComponent(value);
    } catch {
      // keep original
    }
  }

  // Support base64-encoded full PEM or base64-encoded service account JSON
  const decodedWrapper = tryDecodeBase64Text(value);
  if (decodedWrapper) {
    value = decodedWrapper;
  }

  // Support pasting the entire Google Service Account JSON file
  const jsonFields = extractServiceAccountJsonFields(value);
  if (jsonFields.privateKey) {
    value = unwrapSurroundingQuotesAndComma(jsonFields.privateKey);
  }

  // Normalize escaped/double-escaped newlines and stray literal \r / \n sequences
  value = value
    .replace(/\\\\r\\\\n/g, '\n')
    .replace(/\\\\n/g, '\n')
    .replace(/\\r\\n/g, '\n')
    .replace(/\\n/g, '\n')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .trim();

  // If the inner PEM itself was base64-encoded after unwrapping JSON/quotes, decode once more
  if (!value.includes('BEGIN ')) {
    const innerDecoded = tryDecodeBase64Text(value);
    if (innerDecoded && innerDecoded.includes('BEGIN ')) {
      value = innerDecoded
        .replace(/\\r\\n/g, '\n')
        .replace(/\\n/g, '\n')
        .replace(/\r\n/g, '\n')
        .trim();
    }
  }

  // Rebuild a clean PEM from whatever base64 body was pasted
  const body = value
    .replace(/-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----/g, '')
    .replace(/-----END [A-Z0-9 ]*PRIVATE KEY-----/g, '')
    .replace(/\\n/g, '')
    .replace(/\s+/g, '')
    .replace(/-/g, '+')
    .replace(/_/g, '/');

  if (body && /^[A-Za-z0-9+/=]+$/.test(body)) {
    const isRsa = /BEGIN RSA PRIVATE KEY/.test(value);
    return formatPemFromBody(body, isRsa ? 'RSA PRIVATE KEY' : 'PRIVATE KEY');
  }
  return value;
}

function parseServiceAccountPrivateKeyObject(
  normalizedPem: string
): { keyObject: KeyObject | null; error?: string } {
  const candidates: Array<() => KeyObject> = [
    () => createPrivateKey(normalizedPem),
  ];

  const body = normalizedPem
    .replace(/-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----/g, '')
    .replace(/-----END [A-Z0-9 ]*PRIVATE KEY-----/g, '')
    .replace(/\s+/g, '');

  if (body && /^[A-Za-z0-9+/=]+$/.test(body)) {
    // Try both PKCS#8 and PKCS#1 PEM labels in case header was missing or mismatched
    candidates.push(
      () => createPrivateKey({ key: formatPemFromBody(body, 'PRIVATE KEY'), format: 'pem', type: 'pkcs8' }),
      () => createPrivateKey({ key: formatPemFromBody(body, 'RSA PRIVATE KEY'), format: 'pem', type: 'pkcs1' })
    );

    const der = Buffer.from(body, 'base64');
    if (der.length > 0) {
      candidates.push(
        () => createPrivateKey({ key: der, format: 'der', type: 'pkcs8' }),
        () => createPrivateKey({ key: der, format: 'der', type: 'pkcs1' })
      );
    }
  }

  let lastMessage = 'Unsupported private key format';
  for (const attempt of candidates) {
    try {
      return { keyObject: attempt() };
    } catch (err) {
      lastMessage = err instanceof Error ? err.message : String(err);
    }
  }

  const shapeHint = body
    ? `base64BodyLen=${body.length}, hasPkcs8Header=${/BEGIN PRIVATE KEY/.test(normalizedPem)}, hasPkcs1Header=${/BEGIN RSA PRIVATE KEY/.test(normalizedPem)}`
    : `rawLen=${normalizedPem.length}`;
  return { keyObject: null, error: `${lastMessage} [${shapeHint}]` };
}

export function getSheetsConfig() {
  const spreadsheetId =
    (process.env.GOOGLE_SHEETS_SPREADSHEET_ID || DEFAULT_SPREADSHEET_ID).trim();
  let serviceEmail = normalizeServiceAccountEmail(process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL);
  const rawPrivateKey =
    process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY ||
    process.env.GOOGLE_PRIVATE_KEY ||
    process.env.GOOGLE_SERVICE_ACCOUNT_JSON ||
    '';
  // If full JSON (raw or base64-encoded) was pasted and email wasn't set separately, extract client_email
  if (!serviceEmail && rawPrivateKey.trim()) {
    const jsonFields = extractServiceAccountJsonFields(rawPrivateKey);
    if (jsonFields.clientEmail) {
      serviceEmail = normalizeServiceAccountEmail(jsonFields.clientEmail);
    }
  }
  const privateKey = normalizeServiceAccountPrivateKey(rawPrivateKey);
  const isConfigured = Boolean(spreadsheetId && serviceEmail && privateKey);
  return { spreadsheetId, serviceEmail, privateKey, isConfigured };
}

async function getGoogleAccessTokenDetailed(): Promise<{
  token: string | null;
  error?: string;
}> {
  const { serviceEmail, privateKey, isConfigured } = getSheetsConfig();
  if (!isConfigured) {
    return {
      token: null,
      error:
        'Server service account is not configured (missing GOOGLE_SERVICE_ACCOUNT_EMAIL or GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY).',
    };
  }

  const now = Math.floor(Date.now() / 1000);
  const header = base64UrlEncode(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claim = base64UrlEncode(
    JSON.stringify({
      iss: serviceEmail,
      scope: 'https://www.googleapis.com/auth/spreadsheets',
      aud: 'https://oauth2.googleapis.com/token',
      exp: now + 3600,
      iat: now,
    })
  );

  const unsigned = `${header}.${claim}`;
  const { keyObject, error: keyParseError } = parseServiceAccountPrivateKeyObject(privateKey);
  if (!keyObject) {
    const msg = keyParseError || 'Invalid PEM format';
    console.warn('[Google Sheets SA] Failed to parse private key:', msg);
    return {
      token: null,
      error: `Service account private key could not be parsed (${msg}). Check that GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY contains the complete Google service account private_key PEM or JSON.`,
    };
  }

  let signature: string;
  try {
    const signer = createSign('RSA-SHA256');
    signer.update(unsigned);
    signer.end();
    signature = base64UrlEncode(signer.sign(keyObject));
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Invalid PEM format';
    console.warn('[Google Sheets SA] Failed to sign JWT with private key:', msg);
    return {
      token: null,
      error: `Service account private key could not sign JWT (${msg}). Check GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY in environment settings.`,
    };
  }

  const assertion = `${unsigned}.${signature}`;

  try {
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
        assertion,
      }),
    });

    if (!tokenRes.ok) {
      let detail = `OAuth token HTTP ${tokenRes.status}`;
      try {
        const errJson = (await tokenRes.json()) as {
          error?: string;
          error_description?: string;
        };
        if (errJson.error || errJson.error_description) {
          detail = `OAuth ${tokenRes.status} (${errJson.error ?? 'error'}): ${errJson.error_description ?? ''}`.trim();
        }
      } catch {
        // ignore
      }
      console.error('[Google Sheets SA] OAuth token exchange failed:', detail);
      return { token: null, error: `Service account auth failed: ${detail}` };
    }

    const json = (await tokenRes.json()) as { access_token?: string };
    if (!json.access_token) {
      return { token: null, error: 'Google OAuth returned no access_token.' };
    }
    return { token: json.access_token };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Network error';
    console.error('[Google Sheets SA] OAuth token fetch threw:', msg);
    return { token: null, error: `Service account token request failed: ${msg}` };
  }
}

async function getGoogleAccessToken(): Promise<string | null> {
  const result = await getGoogleAccessTokenDetailed();
  return result.token;
}

function isLikelyJwtToken(token: string): boolean {
  return /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(token);
}

export function extractBearerToken(request: Request): string | null {
  const authHeader = request.headers.get('authorization') || request.headers.get('Authorization') || '';
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  const token = match?.[1]?.trim();
  if (!token || token.length < 16) return null;
  // Never forward a Firebase ID JWT as a Google Sheets OAuth access token
  if (isLikelyJwtToken(token)) return null;
  return token;
}

const BOOTSTRAPPED_MASTER_ZET_EMAILS = new Set([
  'jonathan.s.catalla@gmail.com',
  'jonathanedenwwmedop@gmail.com',
]);

function isBootstrappedMasterZetEmailServer(email: string | null | undefined): boolean {
  return BOOTSTRAPPED_MASTER_ZET_EMAILS.has((email ?? '').trim().toLowerCase());
}

function getFirestoreServerConfig(): {
  projectId: string;
  databaseId: string;
  apiKey: string;
} {
  const projectId = (
    process.env.FIREBASE_PROJECT_ID ||
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ||
    (firebaseConfig as { projectId?: string }).projectId ||
    ''
  ).trim();
  const databaseId = (
    process.env.FIRESTORE_DATABASE_ID ||
    process.env.NEXT_PUBLIC_FIRESTORE_DATABASE_ID ||
    (firebaseConfig as { firestoreDatabaseId?: string }).firestoreDatabaseId ||
    '(default)'
  ).trim();
  const apiKey = (
    process.env.FIREBASE_API_KEY ||
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY ||
    firebaseConfig.apiKey ||
    ''
  ).trim();
  return { projectId, databaseId, apiKey };
}

export function extractFirebaseIdTokenFromRequest(request: Request): string {
  const explicitToken = request.headers.get('x-firebase-id-token')?.trim();
  if (explicitToken && explicitToken.length >= 20) {
    return explicitToken;
  }
  const authHeader =
    request.headers.get('authorization') || request.headers.get('Authorization') || '';
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  const bearer = match?.[1]?.trim() ?? '';
  if (bearer && bearer.length >= 20 && isLikelyJwtToken(bearer)) {
    return bearer;
  }
  return '';
}

export function hasFirebaseIdTokenInRequest(request: Request): boolean {
  return extractFirebaseIdTokenFromRequest(request).length >= 20;
}

export interface VerifiedFirebaseCaller {
  uid: string;
  email: string;
  role: string | null;
  profileId: string;
}

export interface ResolvedVerifiedCaller {
  uid?: string;
  email: string;
  role: string | null;
  profileId: string;
  source: 'session' | 'firebase';
}

/**
 * Verifies a client-supplied Firebase ID token via Firebase Identity Toolkit REST API
 * AND resolves the caller's authoritative RBAC role from Firestore `/portalUsers/{uid}`
 * (with Master ZET bootstrap fallback only when no `/portalUsers/{uid}` document overrides it).
 * Fails closed (`role: null`) if the caller has no valid active role or if role lookup fails.
 */
export async function verifyFirebaseIdTokenFromRequest(
  request: Request
): Promise<VerifiedFirebaseCaller | null> {
  const idToken = extractFirebaseIdTokenFromRequest(request);
  if (!idToken) return null;
  const { projectId, databaseId, apiKey } = getFirestoreServerConfig();
  if (!apiKey || !projectId) return null;

  let uid = '';
  let emailLower = '';
  try {
    const res = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
        signal: AbortSignal.timeout(5000),
      }
    );
    if (!res.ok) return null;
    const json = (await res.json()) as {
      users?: Array<{ localId?: string; email?: string; emailVerified?: boolean }>;
    };
    const user = json.users?.[0];
    if (!user?.localId || !user.email || user.emailVerified !== true) return null;
    uid = user.localId;
    emailLower = user.email.trim().toLowerCase();
  } catch {
    return null;
  }

  const safeUid = uid.replace(/[^A-Za-z0-9_-]/g, '');
  if (!safeUid) {
    return { uid, email: emailLower, role: null, profileId: '' };
  }

  const isMasterZet = isBootstrappedMasterZetEmailServer(emailLower);
  let role: string | null = null;
  let profileId = '';

  try {
    const docUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
      projectId
    )}/databases/${encodeURIComponent(databaseId)}/documents/portalUsers/${encodeURIComponent(
      safeUid
    )}`;
    const docRes = await fetch(docUrl, {
      method: 'GET',
      headers: { Authorization: `Bearer ${idToken}` },
      signal: AbortSignal.timeout(4000),
    });

    if (docRes.status === 200) {
      const docJson = (await docRes.json()) as {
        fields?: {
          role?: { stringValue?: string };
          status?: { stringValue?: string };
          profileId?: { stringValue?: string };
        };
      };
      const status = docJson.fields?.status?.stringValue?.trim();
      const storedRole = docJson.fields?.role?.stringValue?.trim() ?? '';
      const storedProfileId = docJson.fields?.profileId?.stringValue?.trim() ?? '';

      if (status === 'active' && storedRole) {
        role = isMasterZet && storedRole === 'encountered_member' ? 'zet_couple' : storedRole;
        profileId = storedProfileId || (isMasterZet ? 'cp-master-zet' : '');
      } else {
        // Inactive/suspended account or missing role -> fail closed
        role = null;
      }
    } else if (docRes.status === 404) {
      // No /portalUsers/{uid} doc overrides it: allow bootstrapped Master ZET only; fail closed otherwise
      if (isMasterZet) {
        role = 'zet_couple';
        profileId = 'cp-master-zet';
      } else {
        role = null;
      }
    } else {
      // Role lookup failed (HTTP error) -> fail closed
      role = null;
    }
  } catch {
    // Role lookup failed (timeout / network error) -> fail closed
    role = null;
  }

  return { uid, email: emailLower, role, profileId };
}

/**
 * Unified server-side caller resolver checking the signed HTTP-only portal session cookie
 * first, then falling back to a verified Firebase ID token with server-side `/portalUsers/{uid}` role lookup.
 */
export async function resolveVerifiedCaller(
  request: Request
): Promise<ResolvedVerifiedCaller | null> {
  const session = getSessionFromRequest(request);
  if (session) {
    return {
      email: session.email.trim().toLowerCase(),
      role: session.role?.trim() || null,
      profileId: session.profileId?.trim() || '',
      source: 'session',
    };
  }
  const firebaseCaller = await verifyFirebaseIdTokenFromRequest(request);
  if (!firebaseCaller) return null;
  return {
    uid: firebaseCaller.uid,
    email: firebaseCaller.email,
    role: firebaseCaller.role,
    profileId: firebaseCaller.profileId,
    source: 'firebase',
  };
}

interface FirestoreVerifyTokenCache {
  saToken?: { token: string; expiresAtMs: number };
  zetToken?: { token: string; expiresAtMs: number };
  zetCooldownUntilMs?: number;
}

function getFirestoreVerifyCache(): FirestoreVerifyTokenCache {
  const g = globalThis as unknown as { __wwmeFirestoreVerifyCache?: FirestoreVerifyTokenCache };
  if (!g.__wwmeFirestoreVerifyCache) {
    g.__wwmeFirestoreVerifyCache = {};
  }
  return g.__wwmeFirestoreVerifyCache;
}

async function getFirestoreServiceAccountToken(): Promise<string | null> {
  const cache = getFirestoreVerifyCache();
  if (cache.saToken && cache.saToken.expiresAtMs > Date.now()) {
    return cache.saToken.token;
  }

  let serviceEmail = normalizeServiceAccountEmail(
    process.env.FIREBASE_SERVICE_ACCOUNT_EMAIL || process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL
  );
  const rawPrivateKey =
    process.env.FIREBASE_SERVICE_ACCOUNT_PRIVATE_KEY ||
    process.env.FIREBASE_SERVICE_ACCOUNT_JSON ||
    process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY ||
    process.env.GOOGLE_PRIVATE_KEY ||
    process.env.GOOGLE_SERVICE_ACCOUNT_JSON ||
    '';

  if (!serviceEmail && rawPrivateKey.trim()) {
    const jsonFields = extractServiceAccountJsonFields(rawPrivateKey);
    if (jsonFields.clientEmail) {
      serviceEmail = normalizeServiceAccountEmail(jsonFields.clientEmail);
    }
  }

  const privateKey = normalizeServiceAccountPrivateKey(rawPrivateKey);
  if (!serviceEmail || !privateKey) return null;

  const { keyObject } = parseServiceAccountPrivateKeyObject(privateKey);
  if (!keyObject) return null;

  const now = Math.floor(Date.now() / 1000);
  const header = base64UrlEncode(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claim = base64UrlEncode(
    JSON.stringify({
      iss: serviceEmail,
      scope: 'https://www.googleapis.com/auth/datastore',
      aud: 'https://oauth2.googleapis.com/token',
      exp: now + 3600,
      iat: now,
    })
  );

  try {
    const unsigned = `${header}.${claim}`;
    const signer = createSign('RSA-SHA256');
    signer.update(unsigned);
    signer.end();
    const signature = base64UrlEncode(signer.sign(keyObject));
    const assertion = `${unsigned}.${signature}`;

    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
        assertion,
      }),
      signal: AbortSignal.timeout(5000),
    });
    if (!tokenRes.ok) return null;
    const json = (await tokenRes.json()) as { access_token?: string; expires_in?: number };
    if (!json.access_token) return null;
    const ttlMs = Math.max(60, (json.expires_in ?? 3600) - 300) * 1000;
    cache.saToken = { token: json.access_token, expiresAtMs: Date.now() + ttlMs };
    return json.access_token;
  } catch {
    return null;
  }
}

async function getMasterZetServerIdToken(apiKey: string): Promise<string | null> {
  if (!apiKey) return null;
  const cache = getFirestoreVerifyCache();
  const nowMs = Date.now();
  if (cache.zetToken && cache.zetToken.expiresAtMs > nowMs) {
    return cache.zetToken.token;
  }
  if (cache.zetCooldownUntilMs && cache.zetCooldownUntilMs > nowMs) {
    return null;
  }

  const email = (
    process.env.FIREBASE_SERVER_VERIFY_EMAIL ||
    process.env.MASTER_ZET_EMAIL ||
    'jonathanedenwwmedop@gmail.com'
  )
    .trim()
    .toLowerCase();
  const rawPw = (
    process.env.FIREBASE_SERVER_VERIFY_PASSWORD ||
    process.env.MASTER_ZET_INITIAL_PASSWORD ||
    'eDenlaya1!'
  ).trim();
  const password =
    (rawPw.startsWith('"') && rawPw.endsWith('"')) ||
    (rawPw.startsWith("'") && rawPw.endsWith("'"))
      ? rawPw.slice(1, -1)
      : rawPw;

  if (!email || !password) return null;

  try {
    const res = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${encodeURIComponent(
        apiKey
      )}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, returnSecureToken: true }),
        signal: AbortSignal.timeout(5000),
      }
    );
    if (!res.ok) {
      cache.zetCooldownUntilMs = nowMs + 2 * 60_000;
      return null;
    }
    const json = (await res.json()) as { idToken?: string; expiresIn?: string };
    if (!json.idToken) {
      cache.zetCooldownUntilMs = nowMs + 2 * 60_000;
      return null;
    }
    const expiresSec = Number(json.expiresIn || 3600);
    const ttlMs = Math.max(60, (Number.isFinite(expiresSec) ? expiresSec : 3600) - 300) * 1000;
    cache.zetToken = { token: json.idToken, expiresAtMs: nowMs + ttlMs };
    return json.idToken;
  } catch {
    cache.zetCooldownUntilMs = nowMs + 60_000;
    return null;
  }
}

interface FirestorePublicApplicationDoc {
  createTime?: string;
  fields?: {
    id?: { stringValue?: string };
    husbandName?: { stringValue?: string };
    husbandNickname?: { stringValue?: string };
    wifeName?: { stringValue?: string };
    wifeNickname?: { stringValue?: string };
    email?: { stringValue?: string };
    source?: { stringValue?: string };
    consentGiven?: { booleanValue?: boolean };
    createdAt?: { timestampValue?: string };
  };
}

function normalizeVerifyField(value: unknown, maxLen = 254): string {
  if (typeof value !== 'string') return '';
  return value
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen)
    .toLowerCase();
}

function getRegistrationProofSecret(): string {
  const raw =
    process.env.PORTAL_SESSION_SECRET?.trim() ||
    process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY?.trim() ||
    process.env.GOOGLE_PRIVATE_KEY?.trim() ||
    process.env.APPS_SCRIPT_SECRET?.trim() ||
    process.env.MASTER_ZET_INITIAL_PASSWORD?.trim() ||
    'wwme-dop-local-dev-proof-fallback';
  return createHash('sha256')
    .update(`wwme-dop-registration-proof-v1|${raw}`, 'utf8')
    .digest('hex');
}

export interface RegistrationProofPayload {
  rid: string;
  em: string;
  hn: string;
  hnn: string;
  wn: string;
  wnn: string;
  iat: number;
  exp: number;
}

export function createRegistrationProof(input: {
  registrationId: string;
  email?: string;
  husbandName: string;
  husbandNickname?: string;
  wifeName?: string;
  wifeNickname?: string;
  ttlMs?: number;
}): string {
  const nowMs = Date.now();
  const ttlMs = input.ttlMs ?? 15 * 60_000;
  const payload: RegistrationProofPayload = {
    rid: input.registrationId.trim(),
    em: normalizeVerifyField(input.email ?? '', 254),
    hn: (input.husbandName ?? '').trim().slice(0, 140),
    hnn: (input.husbandNickname ?? '').trim().slice(0, 64),
    wn: (input.wifeName ?? '').trim().slice(0, 140),
    wnn: (input.wifeNickname ?? '').trim().slice(0, 64),
    iat: nowMs,
    exp: nowMs + ttlMs,
  };
  const encoded = base64UrlEncode(JSON.stringify(payload));
  const sig = createHmac('sha256', getRegistrationProofSecret())
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyRegistrationProofToken(token: string): RegistrationProofPayload | null {
  const parts = token.trim().split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;
  const expected = createHmac('sha256', getRegistrationProofSecret())
    .update(encoded)
    .digest('base64url');
  const sigBuf = Buffer.from(sig, 'utf8');
  const expBuf = Buffer.from(expected, 'utf8');
  if (sigBuf.length !== expBuf.length || !timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const json = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as Partial<RegistrationProofPayload>;
    if (
      typeof json.rid !== 'string' ||
      typeof json.hn !== 'string' ||
      typeof json.iat !== 'number' ||
      typeof json.exp !== 'number'
    ) {
      return null;
    }
    return {
      rid: json.rid,
      em: typeof json.em === 'string' ? json.em : '',
      hn: json.hn,
      hnn: typeof json.hnn === 'string' ? json.hnn : '',
      wn: typeof json.wn === 'string' ? json.wn : '',
      wnn: typeof json.wnn === 'string' ? json.wnn : '',
      iat: json.iat,
      exp: json.exp,
    };
  } catch {
    return null;
  }
}

export interface ServerPublicApplicationCreateInput {
  id: string;
  weekendId: string;
  weekendTitle: string;
  applicantType: 'couple' | 'priest' | 'religious';
  husbandName: string;
  husbandNickname?: string;
  wifeName: string;
  wifeNickname?: string;
  anniversaryDate?: string;
  homeParish: string;
  cellphoneNumber: string;
  email: string;
  hasWhatsApp: boolean;
  hasViber: boolean;
  messengerName: string;
  retainPhonePostWeekend: boolean;
  prayerCoupleName?: string;
  dietaryRestrictions?: string;
  medicalMobilityNotes?: string;
  emergencyContactName?: string;
  emergencyContactPhone?: string;
  remarks?: string;
  registeredBy: string;
  submittedByUid?: string;
}

function clampServerStr(value: string | undefined | null, maxLen: number): string {
  return (value ?? '').replace(/[\u0000-\u001F\u007F]/g, ' ').trim().slice(0, maxLen);
}

function sanitizeServerDocId(raw: string | undefined | null, prefix: string): string {
  const cleaned = (raw ?? '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 128);
  return cleaned || `${prefix}_${Date.now()}`;
}

/**
 * Creates `/publicWeekendApplications/{applicationId}` directly in Cloud Firestore via REST
 * `documents:commit` with `currentDocument.exists = false` and server `REQUEST_TIME` timestamps.
 * Works for unauthenticated public `/apply` submissions without requiring cross-project IAM,
 * because `firestore.rules` validates every field and permits public `create`.
 */
export async function createPublicWeekendApplicationViaRest(
  input: ServerPublicApplicationCreateInput
): Promise<
  | { ok: true; registrationId: string; registrationProof: string }
  | { ok: false; httpStatus: number; reasonCode: string; error: string }
> {
  const { projectId, databaseId, apiKey } = getFirestoreServerConfig();
  if (!projectId || !apiKey) {
    return {
      ok: false,
      httpStatus: 500,
      reasonCode: 'firestore_config_missing',
      error: 'Firestore configuration unavailable.',
    };
  }

  const safeAppId = sanitizeServerDocId(input.id, 'apply');
  const safeWeekendId = sanitizeServerDocId(input.weekendId, 'wknd');
  const applicantType =
    input.applicantType === 'priest' || input.applicantType === 'religious'
      ? input.applicantType
      : 'couple';
  const husbandName = clampServerStr(input.husbandName, 140);
  if (!husbandName) {
    return {
      ok: false,
      httpStatus: 400,
      reasonCode: 'missing_primary_name',
      error: 'Primary applicant name is required.',
    };
  }
  const wifeName = applicantType === 'couple' ? clampServerStr(input.wifeName, 140) : '';
  const email = clampServerStr(input.email, 200);
  const husbandNickname = clampServerStr(input.husbandNickname, 64);
  const wifeNickname = applicantType === 'couple' ? clampServerStr(input.wifeNickname, 64) : '';

  const fields: Record<string, { stringValue?: string; booleanValue?: boolean }> = {
    id: { stringValue: safeAppId },
    weekendId: { stringValue: safeWeekendId },
    weekendTitle: {
      stringValue: clampServerStr(input.weekendTitle || 'WWME Marriage Encounter Weekend', 160),
    },
    applicantType: { stringValue: applicantType },
    husbandName: { stringValue: husbandName },
    wifeName: { stringValue: wifeName },
    homeParish: { stringValue: clampServerStr(input.homeParish, 160) },
    cellphoneNumber: { stringValue: clampServerStr(input.cellphoneNumber, 40) },
    email: { stringValue: email },
    hasWhatsApp: { booleanValue: Boolean(input.hasWhatsApp) },
    hasViber: { booleanValue: Boolean(input.hasViber) },
    messengerName: { stringValue: clampServerStr(input.messengerName, 120) },
    retainPhonePostWeekend: { booleanValue: Boolean(input.retainPhonePostWeekend) },
    consentGiven: { booleanValue: true },
    status: { stringValue: 'pending_review' },
    registeredBy: {
      stringValue: clampServerStr(input.registeredBy || husbandName, 140),
    },
    source: { stringValue: 'portal_apply' },
  };

  if (husbandNickname) fields.husbandNickname = { stringValue: husbandNickname };
  if (wifeNickname) fields.wifeNickname = { stringValue: wifeNickname };
  const anniv = clampServerStr(input.anniversaryDate, 40);
  if (anniv) fields.anniversaryDate = { stringValue: anniv };
  const prayerCouple = clampServerStr(input.prayerCoupleName, 140);
  if (prayerCouple) fields.prayerCoupleName = { stringValue: prayerCouple };
  const dietary = clampServerStr(input.dietaryRestrictions, 300);
  if (dietary) fields.dietaryRestrictions = { stringValue: dietary };
  const medical = clampServerStr(input.medicalMobilityNotes, 400);
  if (medical) fields.medicalMobilityNotes = { stringValue: medical };
  const emergName = clampServerStr(input.emergencyContactName, 120);
  if (emergName) fields.emergencyContactName = { stringValue: emergName };
  const emergPhone = clampServerStr(input.emergencyContactPhone, 40);
  if (emergPhone) fields.emergencyContactPhone = { stringValue: emergPhone };
  const remarks = clampServerStr(input.remarks, 600);
  if (remarks) fields.remarks = { stringValue: remarks };
  const submittedByUid = input.submittedByUid
    ? sanitizeServerDocId(input.submittedByUid, 'usr')
    : '';
  if (submittedByUid) fields.submittedByUid = { stringValue: submittedByUid };

  const docName = `projects/${projectId}/databases/${databaseId}/documents/publicWeekendApplications/${safeAppId}`;
  const adminCommitUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    projectId
  )}/databases/${encodeURIComponent(databaseId)}/documents:commit`;
  const commitBody = JSON.stringify({
    writes: [
      {
        update: {
          name: docName,
          fields,
        },
        updateTransforms: [
          { fieldPath: 'createdAt', setToServerValue: 'REQUEST_TIME' },
          { fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' },
        ],
        currentDocument: { exists: false },
      },
    ],
  });

  try {
    // Primary (SEC-2): Privileged Google Service Account OAuth2 datastore token (bypasses `allow create: if false` rules).
    const saToken = await getFirestoreServiceAccountToken();
    let res: Response | null = null;
    if (saToken) {
      res = await fetch(adminCommitUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${saToken}`,
        },
        body: commitBody,
        signal: AbortSignal.timeout(8000),
      });
    }

    // Pre-publish / cross-project fallback: only succeeds if rules have not yet locked `allow create: if false`.
    if ((!res || res.status === 403) && apiKey) {
      const fallbackUrl = `${adminCommitUrl}?key=${encodeURIComponent(apiKey)}`;
      const fallbackRes = await fetch(fallbackUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: commitBody,
        signal: AbortSignal.timeout(8000),
      });
      if (!res || fallbackRes.ok) {
        res = fallbackRes;
      }
    }

    if (!res || !res.ok) {
      const status = res?.status ?? 502;
      const reasonCode =
        status === 409
          ? 'firestore_duplicate_id'
          : status === 403
            ? saToken
              ? 'firestore_service_account_iam_denied'
              : 'firestore_admin_credential_missing'
            : `firestore_commit_http_${status}`;
      console.error(
        `[createPublicWeekendApplicationViaRest] failed status=${status} reason=${reasonCode}`
      );
      return {
        ok: false,
        httpStatus: status === 409 ? 409 : 502,
        reasonCode,
        error: 'Could not save Weekend registration to Cloud Firestore.',
      };
    }

    const registrationProof = createRegistrationProof({
      registrationId: safeAppId,
      email,
      husbandName,
      husbandNickname,
      wifeName,
      wifeNickname,
    });

    return { ok: true, registrationId: safeAppId, registrationProof };
  } catch (err) {
    const reasonCode = err instanceof Error ? err.name : 'firestore_network_error';
    console.error(`[createPublicWeekendApplicationViaRest] exception reason=${reasonCode}`);
    return {
      ok: false,
      httpStatus: 502,
      reasonCode,
      error: 'Could not reach Cloud Firestore to save registration.',
    };
  }
}

export interface PublicApplyWeekendSchedule {
  id: string;
  batchNumber: number;
  title?: string;
  theme: string;
  venueName: string;
  venueAddress?: string;
  venueMapsUrl?: string;
  startDate: string;
  endDate: string;
  mode?: string;
  format?: string;
  status: 'planning' | 'active';
}

/**
 * Reads open (non-completed) Weekend schedules from Cloud Firestore (or Google Sheets `Weekends` tab fallback)
 * returning strictly public schedule/venue metadata (zero PII, zero team phone numbers) for `/apply`.
 */
export async function listOpenPublicWeekendsForApply(): Promise<PublicApplyWeekendSchedule[]> {
  const { projectId, databaseId, apiKey } = getFirestoreServerConfig();
  const byId = new Map<string, PublicApplyWeekendSchedule>();

  if (projectId) {
    const listUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
      projectId
    )}/databases/${encodeURIComponent(databaseId)}/documents/weekends?pageSize=50`;
    const tokens: string[] = [];
    const saToken = await getFirestoreServiceAccountToken();
    if (saToken) tokens.push(saToken);
    const zetToken = await getMasterZetServerIdToken(apiKey);
    if (zetToken) tokens.push(zetToken);

    for (const token of tokens) {
      try {
        const res = await fetch(listUrl, {
          method: 'GET',
          headers: { Authorization: `Bearer ${token}` },
          signal: AbortSignal.timeout(5000),
        });
        if (!res.ok) continue;
        const json = (await res.json()) as {
          documents?: Array<{
            name?: string;
            fields?: Record<
              string,
              { stringValue?: string; integerValue?: string; doubleValue?: number }
            >;
          }>;
        };
        for (const docItem of json.documents ?? []) {
          const f = docItem.fields ?? {};
          const rawId =
            f.id?.stringValue ||
            (docItem.name ? docItem.name.split('/').pop() || '' : '');
          const statusRaw = (f.status?.stringValue || 'planning').toLowerCase();
          const visibilityRaw = (f.visibility?.stringValue || 'community').toLowerCase();
          if (!rawId || statusRaw === 'completed' || visibilityRaw === 'private') continue;
          const startDate = clampServerStr(f.startDate?.stringValue, 32);
          const endDate = clampServerStr(f.endDate?.stringValue || startDate, 32);
          if (!startDate) continue;
          const batchNum = Number(
            f.batchNumber?.integerValue ?? f.batchNumber?.doubleValue ?? 0
          );
          byId.set(rawId, {
            id: rawId,
            batchNumber: Number.isFinite(batchNum) ? batchNum : 0,
            title: f.title?.stringValue ? clampServerStr(f.title.stringValue, 160) : undefined,
            theme: clampServerStr(f.theme?.stringValue, 160),
            venueName: clampServerStr(f.venueName?.stringValue, 160),
            venueAddress: f.venueAddress?.stringValue
              ? clampServerStr(f.venueAddress.stringValue, 220)
              : undefined,
            venueMapsUrl: f.venueMapsUrl?.stringValue
              ? clampServerStr(f.venueMapsUrl.stringValue, 400)
              : undefined,
            startDate,
            endDate,
            mode: f.mode?.stringValue ? clampServerStr(f.mode.stringValue, 40) : undefined,
            format: f.format?.stringValue ? clampServerStr(f.format.stringValue, 60) : undefined,
            status: statusRaw === 'active' ? 'active' : 'planning',
          });
        }
        break;
      } catch {
        // Try next token or fall back to Google Sheets Weekends tab
      }
    }
  }

  if (byId.size === 0) {
    try {
      const sheetData = await sheetsFetch<{ values?: string[][] }>(
        `/${encodeURIComponent(quoteSheetTab('Weekends'))}!A2:M100`
      );
      for (const row of sheetData?.values ?? []) {
        const id = clampServerStr(row[0], 128);
        const title = clampServerStr(row[2], 160);
        const format = clampServerStr(row[3], 60);
        const startDate = clampServerStr(row[4], 32);
        const endDate = clampServerStr(row[5] || startDate, 32);
        const venueName = clampServerStr(row[6], 160);
        const venueAddress = clampServerStr(row[7], 220);
        const statusRaw = clampServerStr(row[8], 32).toLowerCase();
        const mode = clampServerStr(row[11], 40);
        if (!id || !startDate || statusRaw === 'completed') continue;
        byId.set(id, {
          id,
          batchNumber: 0,
          title: title || undefined,
          theme: title || '',
          venueName,
          venueAddress: venueAddress || undefined,
          startDate,
          endDate,
          mode: mode || undefined,
          format: format || undefined,
          status: statusRaw === 'active' ? 'active' : 'planning',
        });
      }
    } catch {
      // Return empty schedule list cleanly when neither Firestore nor Sheets has upcoming batches yet
    }
  }

  return Array.from(byId.values()).sort((a, b) => a.startDate.localeCompare(b.startDate));
}

export interface VerifyPublicApplicationParams {
  registrationId: unknown;
  registrationProof?: unknown;
  email?: unknown;
  husbandName?: unknown;
  coupleName?: unknown;
  requireEmail?: boolean;
  maxAgeMs?: number;
  request?: Request;
}

export interface VerifyPublicApplicationResult {
  ok: boolean;
  httpStatus: 200 | 403 | 404;
  reasonCode?: string;
  error?: string;
}

function validateStoredApplicantFields(params: {
  submittedEmail: string;
  submittedHusband: string;
  submittedCouple: string;
  requireEmail?: boolean;
  storedEmail: string;
  rawStoredH: string;
  rawStoredHN: string;
  rawStoredW: string;
  rawStoredWN: string;
}): VerifyPublicApplicationResult {
  const {
    submittedEmail,
    submittedHusband,
    submittedCouple,
    requireEmail,
    storedEmail,
    rawStoredH,
    rawStoredHN,
    rawStoredW,
    rawStoredWN,
  } = params;

  if (requireEmail && !storedEmail) {
    return {
      ok: false,
      httpStatus: 403,
      reasonCode: 'stored_email_missing',
      error: 'Application has no email on record.',
    };
  }
  if ((storedEmail || submittedEmail) && storedEmail !== submittedEmail) {
    return {
      ok: false,
      httpStatus: 403,
      reasonCode: 'email_mismatch',
      error: 'Submitted email does not match application.',
    };
  }

  const storedHusband = normalizeVerifyField(rawStoredH, 140);
  if (!storedHusband) {
    return {
      ok: false,
      httpStatus: 403,
      reasonCode: 'stored_name_missing',
      error: 'Application has no primary applicant name.',
    };
  }

  if (submittedHusband && submittedHusband !== storedHusband) {
    return {
      ok: false,
      httpStatus: 403,
      reasonCode: 'primary_name_mismatch',
      error: 'Submitted applicant name does not match application.',
    };
  }

  if (submittedCouple) {
    const allowedDisplaySet = new Set<string>(
      [
        rawStoredH,
        rawStoredHN,
        rawStoredW ? formatCoupleName(rawStoredH, rawStoredW) : '',
        rawStoredW
          ? formatCoupleName(rawStoredHN || rawStoredH, rawStoredWN || rawStoredW)
          : '',
        rawStoredW ? formatCoupleName(rawStoredHN || rawStoredH, rawStoredW) : '',
        rawStoredW ? formatCoupleName(rawStoredH, rawStoredWN || rawStoredW) : '',
      ]
        .map((v) => normalizeVerifyField(v, 160))
        .filter(Boolean)
    );
    if (!allowedDisplaySet.has(submittedCouple)) {
      return {
        ok: false,
        httpStatus: 403,
        reasonCode: 'couple_name_mismatch',
        error: 'Submitted couple/applicant display name does not match application.',
      };
    }
  }

  return { ok: true, httpStatus: 200 };
}

/**
 * Verifies on the server that `/publicWeekendApplications/{registrationId}` was created recently
 * (default <= 15 minutes) and matches the submitted `email` and `husbandName` (or primary clergy
 * / formatted couple name).
 *
 * Verification paths (fail-closed):
 * 1. Primary: Verify the server-signed HMAC-SHA256 `registrationProof` minted exclusively by
 *    `POST /api/apply/submit` after Cloud Firestore `documents:commit` (`exists: false`) succeeded.
 * 2. Fallback: Direct Firestore REST `GET /publicWeekendApplications/{registrationId}` when a
 *    privileged Firestore credential is configured.
 */
export async function verifyPublicWeekendApplicationInFirestore(
  params: VerifyPublicApplicationParams
): Promise<VerifyPublicApplicationResult> {
  const regId = typeof params.registrationId === 'string' ? params.registrationId.trim() : '';
  if (!regId || regId.length > 128 || !/^[A-Za-z0-9_-]+$/.test(regId)) {
    return {
      ok: false,
      httpStatus: 403,
      reasonCode: 'invalid_registration_id',
      error: 'Valid registrationId is required.',
    };
  }

  const submittedEmail = normalizeVerifyField(params.email, 254);
  const submittedHusband = normalizeVerifyField(params.husbandName, 140);
  const submittedCouple = normalizeVerifyField(params.coupleName, 160);

  if (params.requireEmail && !submittedEmail) {
    return {
      ok: false,
      httpStatus: 403,
      reasonCode: 'missing_email',
      error: 'Matching applicant email is required.',
    };
  }
  if (!submittedHusband && !submittedCouple) {
    return {
      ok: false,
      httpStatus: 403,
      reasonCode: 'missing_applicant_name',
      error: 'Matching applicant name is required.',
    };
  }

  const maxAgeMs = params.maxAgeMs ?? 15 * 60_000;
  const nowMs = Date.now();

  // Path 1: Verify server-minted HMAC-SHA256 proof from POST /api/apply/submit
  if (typeof params.registrationProof === 'string' && params.registrationProof.trim()) {
    const decoded = verifyRegistrationProofToken(params.registrationProof);
    if (!decoded) {
      return {
        ok: false,
        httpStatus: 403,
        reasonCode: 'invalid_proof_signature',
        error: 'Invalid registration verification proof.',
      };
    }
    if (decoded.rid !== regId) {
      return {
        ok: false,
        httpStatus: 403,
        reasonCode: 'proof_id_mismatch',
        error: 'Registration proof ID mismatch.',
      };
    }
    if (nowMs > decoded.exp || nowMs - decoded.iat > maxAgeMs || decoded.iat - nowMs > 2 * 60_000) {
      return {
        ok: false,
        httpStatus: 403,
        reasonCode: 'proof_expired',
        error: 'Registration verification window has expired.',
      };
    }
    return validateStoredApplicantFields({
      submittedEmail,
      submittedHusband,
      submittedCouple,
      requireEmail: params.requireEmail,
      storedEmail: decoded.em,
      rawStoredH: decoded.hn,
      rawStoredHN: decoded.hnn,
      rawStoredW: decoded.wn,
      rawStoredWN: decoded.wnn,
    });
  }

  // Path 2: Fallback direct Firestore REST GET (when privileged Firestore credentials exist)
  const { projectId, databaseId, apiKey } = getFirestoreServerConfig();
  if (!projectId) {
    return {
      ok: false,
      httpStatus: 403,
      reasonCode: 'firestore_config_missing',
      error: 'Firestore project configuration unavailable.',
    };
  }

  const docUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    projectId
  )}/databases/${encodeURIComponent(
    databaseId
  )}/documents/publicWeekendApplications/${encodeURIComponent(regId)}`;

  const candidateTokens: string[] = [];
  const saToken = await getFirestoreServiceAccountToken();
  if (saToken) candidateTokens.push(saToken);
  if (params.request) {
    const callerIdToken = extractFirebaseIdTokenFromRequest(params.request);
    if (callerIdToken) candidateTokens.push(callerIdToken);
  }
  const zetToken = await getMasterZetServerIdToken(apiKey);
  if (zetToken) candidateTokens.push(zetToken);

  if (candidateTokens.length === 0) {
    console.error(
      '[verifyPublicWeekendApplicationInFirestore] status=403 reason=no_proof_and_no_firestore_cred'
    );
    return {
      ok: false,
      httpStatus: 403,
      reasonCode: 'no_proof_and_no_firestore_cred',
      error: 'Registration verification unavailable.',
    };
  }

  let docJson: FirestorePublicApplicationDoc | null = null;
  let lastHttpStatus = 0;
  for (const token of candidateTokens) {
    try {
      const res = await fetch(docUrl, {
        method: 'GET',
        headers: { Authorization: `Bearer ${token}` },
        signal: AbortSignal.timeout(5000),
      });
      lastHttpStatus = res.status;
      if (res.status === 404) {
        return {
          ok: false,
          httpStatus: 404,
          reasonCode: 'firestore_doc_not_found',
          error: 'Registration record not found.',
        };
      }
      if (res.status === 200) {
        docJson = (await res.json()) as FirestorePublicApplicationDoc;
        break;
      }
    } catch {
      // Try next privileged server credential if available
    }
  }

  if (!docJson?.fields) {
    console.error(
      `[verifyPublicWeekendApplicationInFirestore] status=403 reason=firestore_get_denied lastHttpStatus=${lastHttpStatus}`
    );
    return {
      ok: false,
      httpStatus: 403,
      reasonCode: 'firestore_get_denied',
      error: 'Could not verify registration record.',
    };
  }

  const fields = docJson.fields;
  if (
    fields.source?.stringValue !== 'portal_apply' ||
    fields.consentGiven?.booleanValue !== true
  ) {
    return {
      ok: false,
      httpStatus: 403,
      reasonCode: 'invalid_doc_state',
      error: 'Invalid application record state.',
    };
  }

  const createdRaw = fields.createdAt?.timestampValue || docJson.createTime || '';
  const createdMs = Date.parse(createdRaw);
  if (
    !Number.isFinite(createdMs) ||
    nowMs - createdMs > maxAgeMs ||
    createdMs - nowMs > 2 * 60_000
  ) {
    return {
      ok: false,
      httpStatus: 403,
      reasonCode: 'firestore_doc_expired',
      error: 'Registration verification window has expired.',
    };
  }

  return validateStoredApplicantFields({
    submittedEmail,
    submittedHusband,
    submittedCouple,
    requireEmail: params.requireEmail,
    storedEmail: normalizeVerifyField(fields.email?.stringValue, 254),
    rawStoredH: (fields.husbandName?.stringValue ?? '').trim(),
    rawStoredHN: (fields.husbandNickname?.stringValue ?? '').trim(),
    rawStoredW: (fields.wifeName?.stringValue ?? '').trim(),
    rawStoredWN: (fields.wifeNickname?.stringValue ?? '').trim(),
  });
}

async function resolveEffectiveGoogleTokenDetailed(
  accessToken?: string | null
): Promise<{ token: string | null; usedOverride: boolean; error?: string }> {
  const cleanOverride = accessToken?.trim();
  if (cleanOverride) {
    return { token: cleanOverride, usedOverride: true };
  }
  const sa = await getGoogleAccessTokenDetailed();
  return { token: sa.token, usedOverride: false, error: sa.error };
}

interface SheetsFetchDetailedResult<T> {
  ok: boolean;
  status: number;
  data: T | null;
  errorMessage?: string;
}

function quoteSheetTab(tabTitle: string): string {
  const escaped = tabTitle.replace(/'/g, "''");
  return `'${escaped}'`;
}

async function executeSheetsFetch<T>(
  spreadsheetId: string,
  path: string,
  options: RequestInit,
  token: string
): Promise<SheetsFetchDetailedResult<T>> {
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}${path}`;
  const res = await fetch(url, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      ...(options.headers ?? {}),
    },
  });

  if (!res.ok) {
    let errorMessage = `Google Sheets API HTTP ${res.status}`;
    try {
      const errJson = (await res.json()) as { error?: { message?: string; status?: string } };
      if (errJson?.error?.message) {
        errorMessage = `${res.status} ${errJson.error.status ?? ''}: ${errJson.error.message}`.trim();
      }
    } catch {
      // ignore non-JSON body
    }
    console.warn(`[Google Sheets ${spreadsheetId}] ${options.method ?? 'GET'} ${path} failed: ${errorMessage}`);
    return { ok: false, status: res.status, data: null, errorMessage };
  }

  return { ok: true, status: res.status, data: (await res.json()) as T };
}

async function sheetsFetchForSpreadsheetDetailed<T>(
  spreadsheetId: string,
  path: string,
  options: RequestInit = {},
  accessToken?: string | null
): Promise<SheetsFetchDetailedResult<T>> {
  const resolved = await resolveEffectiveGoogleTokenDetailed(accessToken);
  if (!resolved.token) {
    return {
      ok: false,
      status: 401,
      data: null,
      errorMessage: resolved.error || 'Missing Google access token.',
    };
  }

  const firstAttempt = await executeSheetsFetch<T>(spreadsheetId, path, options, resolved.token);

  // If a browser-supplied Google OAuth token failed with 401/403 (e.g. expired token or
  // non-editor account), automatically fall back to the server Service Account when configured.
  if (
    !firstAttempt.ok &&
    resolved.usedOverride &&
    (firstAttempt.status === 401 || firstAttempt.status === 403) &&
    getSheetsConfig().isConfigured
  ) {
    const sa = await getGoogleAccessTokenDetailed();
    if (sa.token) {
      const fallbackAttempt = await executeSheetsFetch<T>(spreadsheetId, path, options, sa.token);
      if (fallbackAttempt.ok) return fallbackAttempt;
      return fallbackAttempt;
    }
  }

  return firstAttempt;
}

async function sheetsFetchForSpreadsheet<T>(
  spreadsheetId: string,
  path: string,
  options: RequestInit = {},
  accessToken?: string | null
): Promise<T | null> {
  const result = await sheetsFetchForSpreadsheetDetailed<T>(
    spreadsheetId,
    path,
    options,
    accessToken
  );
  return result.ok ? result.data : null;
}

async function sheetsFetch<T>(
  path: string,
  options: RequestInit = {},
  accessToken?: string | null
): Promise<T | null> {
  const { spreadsheetId } = getSheetsConfig();
  return sheetsFetchForSpreadsheet<T>(spreadsheetId, path, options, accessToken);
}

/**
 * Ensures Weekends, Weekend_Rosters, and Audit_Logs tabs exist in the connected Sheet
 * with their exact header rows, leaving existing Couples/Priests tabs untouched.
 */
export async function ensureRequiredSheetTabs(accessToken?: string | null): Promise<{
  synced: boolean;
  createdTabs: string[];
}> {
  const meta = await sheetsFetch<{
    sheets?: Array<{ properties?: { title?: string } }>;
  }>('?fields=sheets.properties.title', {}, accessToken);

  if (!meta) return { synced: false, createdTabs: [] };

  const existingTitles = new Set(
    (meta.sheets ?? []).map((s) => s.properties?.title ?? '').filter(Boolean)
  );
  const missingTabs = Object.keys(REQUIRED_TABS).filter((t) => !existingTitles.has(t));

  if (missingTabs.length > 0) {
    await sheetsFetch(
      ':batchUpdate',
      {
        method: 'POST',
        body: JSON.stringify({
          requests: missingTabs.map((title) => ({
            addSheet: { properties: { title } },
          })),
        }),
      },
      accessToken
    );

    for (const tab of missingTabs) {
      const headers = REQUIRED_TABS[tab];
      await sheetsFetch(
        `/values/${encodeURIComponent(`${tab}!A1`)}?valueInputOption=RAW`,
        {
          method: 'PUT',
          body: JSON.stringify({ values: [headers] }),
        },
        accessToken
      );
    }
  }

  return { synced: true, createdTabs: missingTabs };
}

/**
 * Reads all rows from the append-only Audit_Logs tab in Google Sheets.
 */
export async function readAuditLogsFromSheet(
  accessToken?: string | null
): Promise<AuditLogEntry[] | null> {
  const res = await sheetsFetch<{ values?: string[][] }>(
    `/values/${encodeURIComponent('Audit_Logs!A2:K')}`,
    {},
    accessToken
  );
  if (!res) return null;
  const rows = res.values ?? [];

  return rows
    .filter((r) => r.length >= 11 && r[0])
    .map((r) => {
      let oldData: Record<string, unknown> | null = null;
      let newData: Record<string, unknown> | null = null;
      try {
        oldData = r[7] && r[7] !== 'null' ? (JSON.parse(r[7]) as Record<string, unknown>) : null;
      } catch {
        oldData = null;
      }
      try {
        newData = r[8] && r[8] !== 'null' ? (JSON.parse(r[8]) as Record<string, unknown>) : null;
      } catch {
        newData = null;
      }
      const seq = Number(r[0]);
      return {
        id: `sheet-audit-${seq}`,
        sequence_num: seq,
        tab_name: r[1],
        entity_type: r[1],
        entry_id: r[2],
        parent_record_id: r[3] || null,
        action: (r[4] as AuditAction) || 'UPDATE',
        changed_by: r[5] || 'unknown',
        changed_at: r[6] || '',
        old_data: oldData,
        new_data: newData,
        prev_hash: r[9] || 'GENESIS',
        record_hash: r[10] || '',
      };
    });
}

/**
 * STRICTLY APPEND-ONLY: Appends a hash-chained row to Audit_Logs in Google Sheets.
 * Never edits or deletes any existing Audit_Logs row.
 */
export async function appendAuditLogToSheet(
  params: {
    tab_name: string;
    record_id: string;
    parent_record_id?: string | null;
    action: AuditAction;
    changed_by: string;
    old_data: Record<string, unknown> | null;
    new_data: Record<string, unknown> | null;
    changed_at?: string;
  },
  accessToken?: string | null
): Promise<AuditLogEntry | null> {
  const existingLogs = await readAuditLogsFromSheet(accessToken);
  if (!existingLogs) return null;

  const sorted = [...existingLogs].sort((a, b) => a.sequence_num - b.sequence_num);
  const last = sorted[sorted.length - 1];
  const sequence_num = last ? last.sequence_num + 1 : 1;
  const prev_hash = last ? last.record_hash : 'GENESIS';
  const changed_at = params.changed_at ?? new Date().toISOString();
  const old_data = params.action === 'CREATE' ? null : params.old_data;
  const new_data = params.action === 'DELETE' ? null : params.new_data;

  const record_hash = nodeSha256Hex(
    buildAuditHashPayload({
      sequence_num,
      tab_name: params.tab_name,
      entity_type: params.tab_name,
      entry_id: params.record_id,
      parent_record_id: params.parent_record_id ?? null,
      action: params.action,
      changed_by: params.changed_by,
      changed_at,
      old_data,
      new_data,
      prev_hash,
    })
  );

  const rowValues = [
    String(sequence_num),
    params.tab_name,
    params.record_id,
    params.parent_record_id ?? '',
    params.action,
    params.changed_by,
    changed_at,
    canonicalJson(old_data),
    canonicalJson(new_data),
    prev_hash,
    record_hash,
  ];

  const appended = await sheetsFetch(
    `/values/${encodeURIComponent('Audit_Logs!A:K')}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`,
    {
      method: 'POST',
      body: JSON.stringify({ values: [rowValues] }),
    },
    accessToken
  );

  if (!appended) return null;

  return {
    id: `sheet-audit-${sequence_num}`,
    sequence_num,
    tab_name: params.tab_name,
    entity_type: params.tab_name,
    entry_id: params.record_id,
    parent_record_id: params.parent_record_id ?? null,
    action: params.action,
    changed_by: params.changed_by,
    changed_at,
    old_data,
    new_data,
    prev_hash,
    record_hash,
  };
}

/**
 * Appends a Weekend row to the Weekends tab in Google Sheets.
 */
export async function appendWeekendRowToSheet(
  row: {
    weekend_id: string;
    weekend_code: string;
    title: string;
    format: string;
    start_date: string;
    end_date: string;
    venue_name: string;
    venue_address: string;
    status: string;
    notes: string;
    created_at: string;
    conducted_mode?: string;
  },
  accessToken?: string | null
): Promise<boolean> {
  const res = await sheetsFetch(
    `/values/${encodeURIComponent('Weekends!A:L')}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`,
    {
      method: 'POST',
      body: JSON.stringify({
        values: [
          [
            row.weekend_id,
            row.weekend_code,
            row.title,
            row.format,
            row.start_date,
            row.end_date,
            row.venue_name,
            row.venue_address,
            row.status,
            row.notes,
            row.created_at,
            row.conducted_mode ?? '',
          ],
        ],
      }),
    },
    accessToken
  );
  return Boolean(res);
}

/**
 * Updates the conducted_mode column (Column L) of an existing Weekend row in the Weekends tab.
 */
export async function updateWeekendModeInSheet(
  weekendId: string,
  conductedMode: string,
  accessToken?: string | null
): Promise<boolean> {
  const data = await sheetsFetch<{ values?: string[][] }>(
    `/values/${encodeURIComponent('Weekends!A:A')}`,
    {},
    accessToken
  );
  if (!data?.values) return false;
  const rowIndex = data.values.findIndex((r) => r[0] === weekendId);
  if (rowIndex < 1) return false; // Row 0 is header or not found
  const sheetRowNum = rowIndex + 1;
  const res = await sheetsFetch(
    `/values/${encodeURIComponent(`Weekends!L${sheetRowNum}`)}?valueInputOption=RAW`,
    {
      method: 'PUT',
      body: JSON.stringify({ values: [[conductedMode]] }),
    },
    accessToken
  );
  return Boolean(res);
}

/**
 * Appends a Weekend Roster assignment row to the Weekend_Rosters tab in Google Sheets.
 */
export async function appendWeekendRosterRowToSheet(
  row: {
    roster_id: string;
    weekend_id: string;
    participant_type: string;
    participant_id: string;
    role: string;
    attendance_status: string;
    updated_at: string;
  },
  accessToken?: string | null
): Promise<boolean> {
  const res = await sheetsFetch(
    `/values/${encodeURIComponent('Weekend_Rosters!A:G')}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`,
    {
      method: 'POST',
      body: JSON.stringify({
        values: [
          [
            row.roster_id,
            row.weekend_id,
            row.participant_type,
            row.participant_id,
            row.role,
            row.attendance_status,
            row.updated_at,
          ],
        ],
      }),
    },
    accessToken
  );
  return Boolean(res);
}

/**
 * Appends or updates a consolidated Married Couple Weekend Registration row in Couple_Registrations (A:AF).
 */
export async function appendCoupleRegistrationToSheet(
  rowValues: string[],
  accessToken?: string | null
): Promise<boolean> {
  const recordId = rowValues[0]?.trim();
  if (recordId) {
    const existingRow = await findRowByIdInTab('Couple_Registrations', recordId, accessToken);
    if (existingRow >= 2) {
      const res = await sheetsFetch(
        `/values/${encodeURIComponent(`Couple_Registrations!A${existingRow}:AF${existingRow}`)}?valueInputOption=RAW`,
        {
          method: 'PUT',
          body: JSON.stringify({ values: [rowValues] }),
        },
        accessToken
      );
      return Boolean(res);
    }
  }
  const res = await sheetsFetch(
    `/values/${encodeURIComponent('Couple_Registrations!A:AF')}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`,
    {
      method: 'POST',
      body: JSON.stringify({ values: [rowValues] }),
    },
    accessToken
  );
  return Boolean(res);
}

/**
 * Appends or updates a consolidated Priest/Religious Weekend Registration row in Clergy_Registrations (A:V).
 */
export async function appendClergyRegistrationToSheet(
  rowValues: string[],
  accessToken?: string | null
): Promise<boolean> {
  const recordId = rowValues[0]?.trim();
  if (recordId) {
    const existingRow = await findRowByIdInTab('Clergy_Registrations', recordId, accessToken);
    if (existingRow >= 2) {
      const res = await sheetsFetch(
        `/values/${encodeURIComponent(`Clergy_Registrations!A${existingRow}:V${existingRow}`)}?valueInputOption=RAW`,
        {
          method: 'PUT',
          body: JSON.stringify({ values: [rowValues] }),
        },
        accessToken
      );
      return Boolean(res);
    }
  }
  const res = await sheetsFetch(
    `/values/${encodeURIComponent('Clergy_Registrations!A:V')}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`,
    {
      method: 'POST',
      body: JSON.stringify({ values: [rowValues] }),
    },
    accessToken
  );
  return Boolean(res);
}

/**
 * Finds the 1-based sheet row number for a record ID in column A of a tab.
 * Returns -1 if not found (row 1 is always treated as header).
 */
export async function findRowByIdInTab(
  tabName: string,
  recordId: string,
  accessToken?: string | null
): Promise<number> {
  const data = await sheetsFetch<{ values?: string[][] }>(
    `/values/${encodeURIComponent(`${tabName}!A:A`)}`,
    {},
    accessToken
  );
  if (!data?.values) return -1;
  const idx = data.values.findIndex((r, i) => i > 0 && r[0] === recordId);
  return idx > 0 ? idx + 1 : -1;
}

/**
 * Deletes a row by its column A record ID from the specified tab via batchUpdate deleteDimension.
 */
export async function deleteRowByIdInTab(
  tabName: string,
  recordId: string,
  accessToken?: string | null
): Promise<boolean> {
  const rowNum = await findRowByIdInTab(tabName, recordId, accessToken);
  if (rowNum < 2) return false;

  const meta = await sheetsFetch<{
    sheets?: { properties?: { sheetId?: number; title?: string } }[];
  }>('?fields=sheets.properties(sheetId,title)', {}, accessToken);
  const sheetId = meta?.sheets?.find((s) => s.properties?.title === tabName)?.properties?.sheetId;
  if (sheetId === undefined) return false;

  const res = await sheetsFetch(
    ':batchUpdate',
    {
      method: 'POST',
      body: JSON.stringify({
        requests: [
          {
            deleteDimension: {
              range: {
                sheetId,
                dimension: 'ROWS',
                startIndex: rowNum - 1,
                endIndex: rowNum,
              },
            },
          },
        ],
      }),
    },
    accessToken
  );
  return Boolean(res);
}

/**
 * Upserts a full Weekend row (A:L) in the Weekends tab by weekend_id.
 */
export async function upsertWeekendRowInSheet(
  row: {
    weekend_id: string;
    weekend_code: string;
    title: string;
    format: string;
    start_date: string;
    end_date: string;
    venue_name: string;
    venue_address: string;
    status: string;
    notes: string;
    created_at: string;
    conducted_mode?: string;
  },
  accessToken?: string | null
): Promise<boolean> {
  const values = [
    row.weekend_id,
    row.weekend_code,
    row.title,
    row.format,
    row.start_date,
    row.end_date,
    row.venue_name,
    row.venue_address,
    row.status,
    row.notes,
    row.created_at,
    row.conducted_mode ?? '',
  ];
  const existingRow = await findRowByIdInTab('Weekends', row.weekend_id, accessToken);
  if (existingRow >= 2) {
    const res = await sheetsFetch(
      `/values/${encodeURIComponent(`Weekends!A${existingRow}:L${existingRow}`)}?valueInputOption=RAW`,
      {
        method: 'PUT',
        body: JSON.stringify({ values: [values] }),
      },
      accessToken
    );
    return Boolean(res);
  }
  return appendWeekendRowToSheet(row, accessToken);
}

/**
 * Upserts a Weekend_Rosters row (A:G) by roster_id.
 */
export async function upsertWeekendRosterRowInSheet(
  row: {
    roster_id: string;
    weekend_id: string;
    participant_type: string;
    participant_id: string;
    role: string;
    attendance_status: string;
    updated_at: string;
  },
  accessToken?: string | null
): Promise<boolean> {
  const values = [
    row.roster_id,
    row.weekend_id,
    row.participant_type,
    row.participant_id,
    row.role,
    row.attendance_status,
    row.updated_at,
  ];
  const existingRow = await findRowByIdInTab('Weekend_Rosters', row.roster_id, accessToken);
  if (existingRow >= 2) {
    const res = await sheetsFetch(
      `/values/${encodeURIComponent(`Weekend_Rosters!A${existingRow}:G${existingRow}`)}?valueInputOption=RAW`,
      {
        method: 'PUT',
        body: JSON.stringify({ values: [values] }),
      },
      accessToken
    );
    return Boolean(res);
  }
  return appendWeekendRosterRowToSheet(row, accessToken);
}

/**
 * RA 10173 Export Redaction:
 * Excludes residential addresses and phone numbers from general roster exports by default.
 * Operational Weekend Admin / ZET exports may opt in to export ONLY user-submitted phones
 * (userProvidedPhone === true); unconsented legacy contact data is never exported.
 */
export function redactRosterProfileForExport(
  profile: Record<string, unknown>,
  options?: { includeOptedInPhones?: boolean; includeOptedInAddress?: boolean }
): Record<string, unknown> {
  const out = { ...profile };
  const allowConsentedPhone =
    options?.includeOptedInPhones === true && profile.userProvidedPhone === true;
  const allowConsentedAddress =
    options?.includeOptedInAddress === true && profile.userProvidedAddress === true;

  if (!allowConsentedPhone) {
    delete out.husbandPhone;
    delete out.wifePhone;
    delete out.clergyPhone;
    delete out.survivingSpousePhone;
    delete out.emergencyContactPhone;
  }
  if (!allowConsentedAddress) {
    delete out.homeAddress;
  }
  return out;
}

/**
 * Upserts a CommunityProfile row in either `Couples Directory` (A:AF) or `Priests & Religious` (A:S).
 * By default, homeAddress and phone numbers are omitted under RA 10173 Data Minimization.
 */
export async function upsertCommunityProfileInSheet(
  rawProfile: Record<string, unknown>,
  options?: { includeOptedInPhones?: boolean; includeOptedInAddress?: boolean },
  accessToken?: string | null
): Promise<boolean> {
  const profile = redactRosterProfileForExport(rawProfile, options);
  const id = String(profile.id ?? '');
  if (!id) return false;
  const entityType = String(profile.entityType ?? 'couple');
  const str = (k: string) => (profile[k] !== undefined && profile[k] !== null ? String(profile[k]) : '');

  if (entityType === 'clergy_religious') {
    const tab = 'Priests & Religious';
    const values = [
      id,
      str('displayName'),
      str('religiousVocation') || 'Priest',
      str('religiousOrder') || 'Diocese of Parañaque',
      str('currentAssignment') || str('homeParish'),
      str('ordinationOrProfessionDate'),
      str('clergyPhone'),
      str('clergyEmail'),
      str('batchNumber'),
      str('weekendDate'),
      str('memberStatus') || 'encountered',
      str('medicalMobilityNotes'),
      profile.consentGiven ? 'Consent Recorded (Portal)' : '',
      profile.isClaimed ? 'Claimed' : 'Unclaimed',
      str('clergyNickname'),
      str('clergyLastName'),
      str('clergyBirthDate'),
      str('clergyMessengerName'),
      '',
    ];
    const existingRow = await findRowByIdInTab(tab, id, accessToken);
    if (existingRow >= 2) {
      const res = await sheetsFetch(
        `/values/${encodeURIComponent(`${tab}!A${existingRow}:S${existingRow}`)}?valueInputOption=RAW`,
        { method: 'PUT', body: JSON.stringify({ values: [values] }) },
        accessToken
      );
      return Boolean(res);
    }
    const res = await sheetsFetch(
      `/values/${encodeURIComponent(`${tab}!A:S`)}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`,
      { method: 'POST', body: JSON.stringify({ values: [values] }) },
      accessToken
    );
    return Boolean(res);
  }

  const tab = 'Couples Directory';
  const hLegal = [str('husbandFirstName'), str('husbandLastName')].filter(Boolean).join(' ');
  const wLegal = [str('wifeFirstName'), str('wifeLastName')].filter(Boolean).join(' ');
  const values = [
    id,
    str('displayName'),
    hLegal,
    str('husbandNickname'),
    str('husbandPhone'),
    str('husbandEmail'),
    wLegal,
    str('wifeNickname'),
    str('wifePhone'),
    str('wifeEmail'),
    str('churchWeddingDate'),
    str('civilWeddingDate'),
    str('homeParish') || 'Diocese of Parañaque',
    str('vicariate'),
    str('homeAddress'),
    str('batchNumber'),
    str('weekendDate'),
    str('originalWeekendVenue'),
    str('loveCircleId'),
    str('memberStatus') || 'encountered',
    '',
    str('dietaryRestrictions'),
    str('medicalMobilityNotes'),
    str('emergencyContactName'),
    profile.consentGiven ? 'Consent Recorded (Portal)' : '',
    profile.isClaimed ? 'Claimed' : 'Unclaimed',
    str('husbandLastName'),
    str('wifeLastName'),
    str('husbandBirthDate'),
    str('wifeBirthDate'),
    str('husbandMessengerName'),
    str('wifeMessengerName'),
  ];
  const existingRow = await findRowByIdInTab(tab, id, accessToken);
  if (existingRow >= 2) {
    const res = await sheetsFetch(
      `/values/${encodeURIComponent(`${tab}!A${existingRow}:AF${existingRow}`)}?valueInputOption=RAW`,
      { method: 'PUT', body: JSON.stringify({ values: [values] }) },
      accessToken
    );
    return Boolean(res);
  }
  const res = await sheetsFetch(
    `/values/${encodeURIComponent(`${tab}!A:AF`)}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`,
    { method: 'POST', body: JSON.stringify({ values: [values] }) },
    accessToken
  );
  return Boolean(res);
}

/**
 * Deletes a CommunityProfile row from `Couples Directory` or `Priests & Religious`.
 */
export async function deleteCommunityProfileFromSheet(
  profileId: string,
  entityType: string,
  accessToken?: string | null
): Promise<boolean> {
  const tab = entityType === 'clergy_religious' ? 'Priests & Religious' : 'Couples Directory';
  return deleteRowByIdInTab(tab, profileId, accessToken);
}

function slugifySheetKey(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
}

function normalizeMemberStatusFromSheet(
  raw: string
): 'candidate' | 'encountered' | 'active' | 'presenter' | 'inactive' {
  const lower = raw.trim().toLowerCase();
  if (lower.includes('present') || lower.includes('team')) return 'presenter';
  if (lower.includes('active')) return 'active';
  if (lower.includes('candidate')) return 'candidate';
  if (lower.includes('inactive')) return 'inactive';
  return 'encountered';
}

function normalizeReligiousVocationFromSheet(
  raw: string
): 'diocesan_priest' | 'religious_priest' | 'deacon' | 'religious_brother' | 'religious_sister' {
  const lower = raw.trim().toLowerCase();
  if (lower.includes('sister') || lower.includes('nun')) return 'religious_sister';
  if (lower.includes('brother')) return 'religious_brother';
  if (lower.includes('deacon')) return 'deacon';
  if (lower.includes('religious')) return 'religious_priest';
  return 'diocesan_priest';
}

function parseBatchNumberFromSheet(raw: string): number | undefined {
  const digits = raw.replace(/[^0-9]/g, '');
  if (!digits) return undefined;
  const n = Number.parseInt(digits, 10);
  return Number.isFinite(n) && n > 0 ? n : undefined;
}

export interface SheetPulledProfile {
  id: string;
  entityType: 'couple' | 'clergy_religious';
  displayName: string;
  memberStatus: 'candidate' | 'encountered' | 'active' | 'presenter' | 'inactive';
  homeParish: string;
  vicariate?: string;
  batchNumber?: number;
  weekendDate?: string;
  originalWeekendVenue?: string;
  loveCircleId?: string;
  dietaryRestrictions?: string;
  medicalMobilityNotes?: string;
  emergencyContactName?: string;
  husbandFirstName?: string;
  husbandLastName?: string;
  husbandNickname?: string;
  husbandEmail?: string;
  husbandBirthDate?: string;
  husbandMessengerName?: string;
  wifeFirstName?: string;
  wifeLastName?: string;
  wifeNickname?: string;
  wifeEmail?: string;
  wifeBirthDate?: string;
  wifeMessengerName?: string;
  churchWeddingDate?: string;
  civilWeddingDate?: string;
  religiousVocation?:
    | 'diocesan_priest'
    | 'religious_priest'
    | 'deacon'
    | 'religious_brother'
    | 'religious_sister';
  religiousOrder?: string;
  currentAssignment?: string;
  ordinationOrProfessionDate?: string;
  clergyEmail?: string;
  clergyNickname?: string;
  clergyLastName?: string;
  clergyBirthDate?: string;
  clergyMessengerName?: string;
}

/**
 * Reads all non-empty rows from `Couples Directory` (A2:AF) and `Priests & Religious` (A2:S)
 * in the connected WWME DOP Master Directory Google Sheet.
 *
 * RA 10173 Data Minimization: intentionally omits homeAddress and phone columns when pulling
 * from the Sheet so unconsented legacy contact data is never written into Firestore.
 */
export async function readCommunityProfilesFromSheet(
  accessToken?: string | null
): Promise<{
  configured: boolean;
  accessDenied?: boolean;
  profiles: SheetPulledProfile[];
}> {
  const { isConfigured } = getSheetsConfig();
  if (!isConfigured && !accessToken?.trim()) {
    return { configured: false, profiles: [] };
  }

  const [couplesRes, clergyRes] = await Promise.all([
    sheetsFetch<{ values?: string[][] }>(
      `/values/${encodeURIComponent('Couples Directory!A2:AF')}`,
      {},
      accessToken
    ),
    sheetsFetch<{ values?: string[][] }>(
      `/values/${encodeURIComponent('Priests & Religious!A2:S')}`,
      {},
      accessToken
    ),
  ]);

  if (couplesRes === null && clergyRes === null) {
    return { configured: true, accessDenied: true, profiles: [] };
  }

  const profiles: SheetPulledProfile[] = [];
  const seenIds = new Set<string>();

  const coupleRows = (couplesRes?.values as string[][] | undefined) ?? [];
  for (let i = 0; i < coupleRows.length; i++) {
    const r = coupleRows[i] ?? [];
    const cell = (idx: number) => String(r[idx] ?? '').trim();

    const rawId = cell(0);
    const displayNameCell = cell(1);
    const hLegal = cell(2);
    const hNick = cell(3);
    const hEmail = cell(5);
    const wLegal = cell(6);
    const wNick = cell(7);
    const wEmail = cell(9);

    const hParts = hLegal ? hLegal.split(/\s+/) : [];
    const wParts = wLegal ? wLegal.split(/\s+/) : [];
    const hLastName = cell(26) || (hParts.length > 1 ? hParts[hParts.length - 1] : '');
    const wLastName = cell(27) || (wParts.length > 1 ? wParts[wParts.length - 1] : '');
    const hFirstName = hParts.length > 1 ? hParts.slice(0, -1).join(' ') : hParts[0] || hNick;
    const wFirstName = wParts.length > 1 ? wParts.slice(0, -1).join(' ') : wParts[0] || wNick;

    const displayName =
      displayNameCell ||
      [hNick || hFirstName, wNick || wFirstName].filter(Boolean).join(' & ') +
        (hLastName ? ` ${hLastName}` : '');

    if (!displayName.trim()) continue;

    let id = rawId || `sheet-couple-${slugifySheetKey(displayName) || `row-${i + 2}`}`;
    if (seenIds.has(id)) id = `${id}-${i + 2}`;
    seenIds.add(id);

    profiles.push({
      id,
      entityType: 'couple',
      displayName: displayName.trim(),
      husbandFirstName: hFirstName || undefined,
      husbandLastName: hLastName || undefined,
      husbandNickname: hNick || hFirstName || undefined,
      husbandEmail: hEmail || undefined,
      wifeFirstName: wFirstName || undefined,
      wifeLastName: wLastName || undefined,
      wifeNickname: wNick || wFirstName || undefined,
      wifeEmail: wEmail || undefined,
      churchWeddingDate: cell(10) || undefined,
      civilWeddingDate: cell(11) || undefined,
      homeParish: cell(12) || 'Diocese of Parañaque',
      vicariate: cell(13) || undefined,
      batchNumber: parseBatchNumberFromSheet(cell(15)),
      weekendDate: cell(16) || undefined,
      originalWeekendVenue: cell(17) || undefined,
      loveCircleId: cell(18) || undefined,
      memberStatus: normalizeMemberStatusFromSheet(cell(19)),
      dietaryRestrictions: cell(21) || undefined,
      medicalMobilityNotes: cell(22) || undefined,
      emergencyContactName: cell(23) || undefined,
      husbandBirthDate: cell(28) || undefined,
      wifeBirthDate: cell(29) || undefined,
      husbandMessengerName: cell(30) || undefined,
      wifeMessengerName: cell(31) || undefined,
    });
  }

  const clergyRows = (clergyRes?.values as string[][] | undefined) ?? [];
  for (let i = 0; i < clergyRows.length; i++) {
    const r = clergyRows[i] ?? [];
    const cell = (idx: number) => String(r[idx] ?? '').trim();

    const rawId = cell(0);
    const displayName = cell(1);
    if (!displayName) continue;

    let id = rawId || `sheet-clergy-${slugifySheetKey(displayName) || `row-${i + 2}`}`;
    if (seenIds.has(id)) id = `${id}-${i + 2}`;
    seenIds.add(id);

    profiles.push({
      id,
      entityType: 'clergy_religious',
      displayName,
      religiousVocation: normalizeReligiousVocationFromSheet(cell(2)),
      religiousOrder: cell(3) || 'Diocese of Parañaque',
      currentAssignment: cell(4) || undefined,
      homeParish: cell(4) || 'Diocese of Parañaque',
      ordinationOrProfessionDate: cell(5) || undefined,
      clergyEmail: cell(7) || undefined,
      batchNumber: parseBatchNumberFromSheet(cell(8)),
      weekendDate: cell(9) || undefined,
      memberStatus: normalizeMemberStatusFromSheet(cell(10)),
      medicalMobilityNotes: cell(11) || undefined,
      clergyNickname: cell(14) || undefined,
      clergyLastName: cell(15) || undefined,
      clergyBirthDate: cell(16) || undefined,
      clergyMessengerName: cell(17) || undefined,
    });
  }

  return { configured: true, profiles };
}

export interface GoogleFormsRegistrationRow {
  id: string;
  submittedAt: string;
  consentGiven: boolean;
  registeredBy: string;
  inviterOrSource: string;
  preferredSchedule: string;
  /** Normalized YYYY-MM extracted from preferredSchedule (e.g. "2026-08"), if recognized. */
  scheduleYearMonth: string | null;
  applicantType: 'couple' | 'priest' | 'religious';
  anniversaryYear: string;
  husbandName: string;
  husbandNickname: string;
  wifeName: string;
  wifeNickname: string;
  cellphoneNumber: string;
  messengerName: string;
  city: string;
  affiliation: string;
}

const MONTH_NAME_MAP: Record<string, string> = {
  jan: '01',
  january: '01',
  feb: '02',
  february: '02',
  mar: '03',
  march: '03',
  apr: '04',
  april: '04',
  may: '05',
  jun: '06',
  june: '06',
  jul: '07',
  july: '07',
  aug: '08',
  august: '08',
  sep: '09',
  sept: '09',
  september: '09',
  oct: '10',
  october: '10',
  nov: '11',
  november: '11',
  dec: '12',
  december: '12',
};

function extractScheduleYearMonth(schedule: string): string | null {
  const isoYm = schedule.match(/(?:^|\D)(202\d|203\d)-(0[1-9]|1[0-2])(?=\D|$)/);
  if (isoYm) return `${isoYm[1]}-${isoYm[2]}`;

  const monthMatch = schedule.match(
    /\b(january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sept|sep|oct|nov|dec)\b/i
  );
  if (!monthMatch) return null;
  const mm = MONTH_NAME_MAP[monthMatch[1].toLowerCase()];
  if (!mm) return null;

  const yearMatch = schedule.match(/(?:^|\D)(202\d|203\d)(?=\D|$)/);
  if (yearMatch) return `${yearMatch[1]}-${mm}`;

  const shortYearMatch = schedule.match(/['’](2\d|3\d)\b/);
  if (shortYearMatch) return `20${shortYearMatch[1]}-${mm}`;

  return null;
}

function classifyGoogleFormsApplicantType(
  rawType: string,
  husbandName: string,
  wifeName: string
): 'couple' | 'priest' | 'religious' {
  const lower = `${rawType} ${husbandName}`.toLowerCase();
  if (/\b(priest|fr\.?|rev\.?|msgr\.?|father)\b/i.test(lower)) return 'priest';
  if (/\b(sister|sr\.?|brother|bro\.?|religious|deacon)\b/i.test(lower)) return 'religious';
  if (!wifeName.trim() && lower.includes('clergy')) return 'priest';
  return 'couple';
}

/**
 * Reads all Weekend registration responses from the connected Google Forms Responses Sheet
 * (`2026-2028 WWME DOP Weekend Registration Form (Responses)`).
 */
export async function readGoogleFormsRegistrationsFromSheet(
  accessToken?: string | null
): Promise<{
  configured: boolean;
  accessDenied?: boolean;
  httpStatus?: number;
  errorDetail?: string;
  firstTabTitle?: string;
  spreadsheetId: string;
  rows: GoogleFormsRegistrationRow[];
}> {
  const { isConfigured } = getSheetsConfig();
  const formsSpreadsheetId =
    process.env.GOOGLE_PORTAL_SIGNUPS_SPREADSHEET_ID ||
    DEFAULT_FORMS_REGISTRATIONS_SPREADSHEET_ID;

  if (!isConfigured && !accessToken?.trim()) {
    return { configured: false, spreadsheetId: formsSpreadsheetId, rows: [] };
  }

  // Resolve the "Form responses 1" tab (case-insensitive), falling back to the first tab
  const metaRes = await sheetsFetchForSpreadsheetDetailed<{
    sheets?: Array<{ properties?: { title?: string } }>;
  }>(formsSpreadsheetId, '?fields=sheets.properties.title', {}, accessToken);
  if (!metaRes.ok || !metaRes.data) {
    return {
      configured: true,
      accessDenied: true,
      httpStatus: metaRes.status,
      errorDetail: metaRes.errorMessage,
      spreadsheetId: formsSpreadsheetId,
      rows: [],
    };
  }
  const tabTitles = (metaRes.data.sheets ?? [])
    .map((s) => s.properties?.title || '')
    .filter(Boolean);
  const firstTabTitle =
    tabTitles.find(
      (t) => t.trim().toLowerCase() === FORMS_REGISTRATIONS_TAB_TITLE.toLowerCase()
    ) ||
    tabTitles[0] ||
    FORMS_REGISTRATIONS_TAB_TITLE;

  const res = await sheetsFetchForSpreadsheetDetailed<{ values?: string[][] }>(
    formsSpreadsheetId,
    `/values/${encodeURIComponent(`${quoteSheetTab(firstTabTitle)}!A2:V`)}`,
    {},
    accessToken
  );
  if (!res.ok || !res.data) {
    return {
      configured: true,
      accessDenied: true,
      httpStatus: res.status,
      errorDetail: res.errorMessage,
      firstTabTitle,
      spreadsheetId: formsSpreadsheetId,
      rows: [],
    };
  }

  const rawRows = res.data.values ?? [];
  const rows: GoogleFormsRegistrationRow[] = [];

  for (let i = 0; i < rawRows.length; i++) {
    const r = rawRows[i] ?? [];
    const cell = (idx: number) => String(r[idx] ?? '').trim();

    const submittedAt = cell(0);
    const consentText = cell(1);
    const registeredBy = cell(2);
    const inviterOrSource = cell(3);
    const preferredSchedule = cell(4);
    const applicantTypeRaw = cell(5);
    const anniversaryYear = cell(6);
    const husbandName = cell(7);
    const husbandNickname = cell(8);
    const husbandMobile = cell(11);
    const husbandMessenger = cell(12);
    const city = cell(13);
    const husbandAffiliation = cell(14);
    const wifeName = cell(15);
    const wifeNickname = cell(16);
    const wifeMobile = cell(19);
    const wifeMessenger = cell(20);
    const wifeAffiliation = cell(21);

    if (!husbandName && !wifeName && !registeredBy) continue;

    const applicantType = classifyGoogleFormsApplicantType(
      applicantTypeRaw,
      husbandName,
      wifeName
    );
    const slug = slugifySheetKey(
      `${husbandName || registeredBy}-${wifeName || applicantType}`
    );

    rows.push({
      id: `gforms-${i + 2}-${slug || 'row'}`,
      submittedAt,
      consentGiven: Boolean(consentText),
      registeredBy: registeredBy || husbandName || wifeName || 'Google Forms Applicant',
      inviterOrSource,
      preferredSchedule,
      scheduleYearMonth: extractScheduleYearMonth(preferredSchedule),
      applicantType,
      anniversaryYear,
      husbandName: husbandName || registeredBy,
      husbandNickname: husbandNickname || husbandName.split(/\s+/)[0] || '',
      wifeName: applicantType === 'couple' ? wifeName : '',
      wifeNickname: applicantType === 'couple' ? wifeNickname || wifeName.split(/\s+/)[0] || '' : '',
      cellphoneNumber: husbandMobile || wifeMobile || '',
      messengerName: husbandMessenger || wifeMessenger || '',
      city,
      affiliation: husbandAffiliation || wifeAffiliation || '',
    });
  }

  return { configured: true, firstTabTitle, spreadsheetId: formsSpreadsheetId, rows };
}

export interface FormsRegistrationAppendItem {
  husbandName: string;
  wifeName?: string;
  scheduleYearMonth?: string | null;
  /** Exact 22-column array matching A:V of the Google Forms Responses Sheet */
  formsRowValues: string[];
}

/**
 * Appends Portal sign-ups into `2026-2028 WWME DOP Weekend Registration Form (Responses)`
 * (Master Directory, tab "Form responses 1") in its exact 22-column Google Forms layout.
 * Deduplicates by normalized couple/priest name + scheduleYearMonth so couples registered
 * for an earlier Weekend can still register for a later Weekend without being skipped.
 */
export async function appendPortalRegistrationsToFormsSheet(
  items: FormsRegistrationAppendItem[],
  accessToken?: string | null
): Promise<{
  appendedCount: number;
  skippedDuplicates: number;
  accessDenied: boolean;
  httpStatus?: number;
  errorDetail?: string;
  updatedRange?: string;
  firstTabTitle?: string;
  spreadsheetId: string;
}> {
  const existing = await readGoogleFormsRegistrationsFromSheet(accessToken);
  if (!existing.configured || existing.accessDenied) {
    return {
      appendedCount: 0,
      skippedDuplicates: 0,
      accessDenied: Boolean(existing.accessDenied),
      httpStatus: existing.httpStatus,
      errorDetail: existing.errorDetail,
      firstTabTitle: existing.firstTabTitle,
      spreadsheetId: existing.spreadsheetId,
    };
  }

  const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const seenScopedKeys = new Set<string>();
  const seenUnscopedKeys = new Set<string>();
  const seenAnyNameKeys = new Set<string>();

  for (const row of existing.rows) {
    const nameKey = norm(`${row.husbandName} ${row.wifeName}`);
    if (!nameKey) continue;
    seenAnyNameKeys.add(nameKey);
    if (row.scheduleYearMonth) {
      seenScopedKeys.add(`${row.scheduleYearMonth}::${nameKey}`);
    } else {
      seenUnscopedKeys.add(nameKey);
    }
  }

  const rowsToAppend: string[][] = [];
  let skippedDuplicates = 0;

  for (const item of items) {
    if (!Array.isArray(item.formsRowValues) || item.formsRowValues.length === 0) continue;
    const nameKey = norm(`${item.husbandName} ${item.wifeName ?? ''}`);
    const ym = item.scheduleYearMonth?.trim() || '';
    const isDuplicate = nameKey
      ? ym
        ? seenScopedKeys.has(`${ym}::${nameKey}`) || seenUnscopedKeys.has(nameKey)
        : seenAnyNameKeys.has(nameKey)
      : false;

    if (isDuplicate) {
      skippedDuplicates += 1;
      continue;
    }

    if (nameKey) {
      seenAnyNameKeys.add(nameKey);
      if (ym) {
        seenScopedKeys.add(`${ym}::${nameKey}`);
      } else {
        seenUnscopedKeys.add(nameKey);
      }
    }

    const sanitizeUserEnteredCell = (raw: unknown, colIndex: number): string => {
      const str = String(raw ?? '');
      // Column A (index 0) is the portal-generated timestamp ("M/D/YYYY H:mm:ss") —
      // let Google Sheets parse it into a native Date serial matching native Form rows.
      if (colIndex === 0) return str;
      const trimmed = str.trim();
      if (!trimmed) return str;
      // Prevent formula injection (=, +, -, @) and preserve leading zeros on mobile numbers (09xx...)
      if (/^[=+\-@]/.test(trimmed) || /^0\d{6,}$/.test(trimmed)) {
        return `'${str}`;
      }
      return str;
    };

    const padded = item.formsRowValues
      .slice(0, 22)
      .map((v, idx) => sanitizeUserEnteredCell(v, idx));
    while (padded.length < 22) padded.push('');
    rowsToAppend.push(padded);
  }

  const firstTabTitle = existing.firstTabTitle || FORMS_REGISTRATIONS_TAB_TITLE;

  if (rowsToAppend.length === 0) {
    return {
      appendedCount: 0,
      skippedDuplicates,
      accessDenied: false,
      firstTabTitle,
      spreadsheetId: existing.spreadsheetId,
    };
  }

  const appendRes = await sheetsFetchForSpreadsheetDetailed<{
    updates?: { updatedRange?: string; updatedRows?: number };
  }>(
    existing.spreadsheetId,
    `/values/${encodeURIComponent(`${quoteSheetTab(firstTabTitle)}!A:V`)}:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`,
    {
      method: 'POST',
      body: JSON.stringify({ values: rowsToAppend }),
    },
    accessToken
  );

  if (!appendRes.ok) {
    return {
      appendedCount: 0,
      skippedDuplicates,
      accessDenied: true,
      httpStatus: appendRes.status,
      errorDetail: appendRes.errorMessage,
      firstTabTitle,
      spreadsheetId: existing.spreadsheetId,
    };
  }

  return {
    appendedCount: rowsToAppend.length,
    skippedDuplicates,
    accessDenied: false,
    updatedRange: appendRes.data?.updates?.updatedRange,
    firstTabTitle,
    spreadsheetId: existing.spreadsheetId,
  };
}





/**
 * Non-secret diagnostics for portal sign-up sync (service account → Master Directory
 * "Form responses 1"). Never returns key material.
 */
export async function diagnoseFormsSheetSync(): Promise<Record<string, unknown>> {
  const { serviceEmail, privateKey, isConfigured } = getSheetsConfig();
  const out: Record<string, unknown> = {
    serviceAccountEmail: serviceEmail || null,
    emailEnvSet: Boolean(serviceEmail),
    privateKeyEnvSet: Boolean(privateKey),
    privateKeyLength: privateKey.length,
    privateKeyLooksLikePem:
      privateKey.includes('BEGIN PRIVATE KEY') && privateKey.includes('END PRIVATE KEY'),
    targetSpreadsheetId:
      process.env.GOOGLE_PORTAL_SIGNUPS_SPREADSHEET_ID || DEFAULT_FORMS_REGISTRATIONS_SPREADSHEET_ID,
    targetTab: FORMS_REGISTRATIONS_TAB_TITLE,
    isConfigured,
  };
  if (!isConfigured) {
    out.ok = false;
    out.problem = 'Vercel env vars GOOGLE_SERVICE_ACCOUNT_EMAIL / GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY are missing in this deployment.';
    return out;
  }
  const tok = await getGoogleAccessTokenDetailed();
  out.tokenOk = Boolean(tok.token);
  if (!tok.token) {
    out.ok = false;
    out.problem = tok.error;
    return out;
  }
  const read = await readGoogleFormsRegistrationsFromSheet(null);
  out.sheetReadOk = !read.accessDenied;
  out.resolvedTab = read.firstTabTitle ?? null;
  out.existingRows = read.rows.length;
  out.ok = !read.accessDenied && read.firstTabTitle?.toLowerCase() === FORMS_REGISTRATIONS_TAB_TITLE.toLowerCase();
  if (read.accessDenied) {
    out.problem = `Google rejected sheet access: ${read.errorDetail ?? read.httpStatus}`;
  } else if (!out.ok) {
    out.problem = `Tab "${FORMS_REGISTRATIONS_TAB_TITLE}" not found; using "${read.firstTabTitle}".`;
  }
  return out;
}

/**
 * Pure formatter producing exact row payloads for `Weekend_Admin_Reports` (A:Z)
 * and `PreTeam_Candidates` (A:J) tabs in the WWME DOP Master Directory Google Sheet.
 */
export function buildWeekendAdminReportSheetPayload(report: OfficialWeekendAdminReport): {
  summaryRow: string[];
  preTeamRows: Array<{ candidateKey: string; values: string[] }>;
} {
  const startTotal = computeParticipantTotal(report.participants.start);
  const completedTotal = computeParticipantTotal(report.participants.completed);
  const discernedCount = countDiscernedPreTeamCandidates(report.preTeamCandidates);
  const nowIso = report.updatedAt || new Date().toISOString();

  const summaryRow = [
    report.weekendId,
    report.weekendSchedule || `${report.startDate} – ${report.endDate}`,
    report.hostingUnit || 'Diocese of Parañaque',
    report.venueName || '',
    formatModalitySummary(report.modality),
    report.presentingTeams.teamPriest || '',
    report.presentingTeams.setter3 || '',
    report.presentingTeams.setter2 || '',
    report.presentingTeams.setter1 || '',
    String(report.participants.start.couples ?? 0),
    String(report.participants.start.priests ?? 0),
    String(report.participants.start.religious ?? 0),
    String(startTotal),
    String(report.participants.completed.couples ?? 0),
    String(report.participants.completed.priests ?? 0),
    String(report.participants.completed.religious ?? 0),
    String(completedTotal),
    String(discernedCount),
    report.rookieReunion.schedule || '',
    report.rookieReunion.venue || '',
    report.observations.compliantWithGuidelines || '',
    report.observations.salubongHeld || '',
    report.status === 'submitted'
      ? 'Submitted'
      : report.status === 'archived'
        ? 'Archived'
        : 'Draft',
    report.zetOverrideUnlock ? 'Yes' : 'No',
    nowIso,
    report.updatedBy || '',
  ];

  const preTeamRows: Array<{ candidateKey: string; values: string[] }> = [];
  report.preTeamCandidates.slice(0, 7).forEach((cand, idx) => {
    const cleanCouple = cand.coupleNames.trim();
    if (!cleanCouple) return;
    const candidateKey = `${report.weekendId}::row-${idx + 1}`;
    preTeamRows.push({
      candidateKey,
      values: [
        candidateKey,
        report.weekendId,
        report.weekendSchedule || `${report.startDate} – ${report.endDate}`,
        String(idx + 1),
        formatCoupleName(cleanCouple),
        cand.residenceArea.trim(),
        cand.contactNo.trim(),
        cand.emailAddress.trim(),
        report.status === 'submitted' ? 'Submitted' : 'Draft',
        nowIso,
      ],
    });
  });

  return { summaryRow, preTeamRows };
}

/**
 * Upserts the Weekend Admin Report summary into `Weekend_Admin_Reports`
 * and non-empty Pre-Team Candidates into `PreTeam_Candidates` on the WWME DOP Master Directory.
 */
export async function syncWeekendAdminReportToSheet(
  report: OfficialWeekendAdminReport,
  accessToken?: string | null
): Promise<{ ok: boolean; syncedPreTeamRows: number; reason?: string }> {
  const token = accessToken || (await getGoogleAccessToken());
  if (!token) {
    return { ok: false, syncedPreTeamRows: 0, reason: 'sheets_not_configured' };
  }

  const ensured = await ensureRequiredSheetTabs(token);
  if (!ensured.synced) {
    return { ok: false, syncedPreTeamRows: 0, reason: 'ensure_tabs_failed' };
  }

  const { summaryRow, preTeamRows } = buildWeekendAdminReportSheetPayload(report);

  // 1. Upsert summary row in Weekend_Admin_Reports (A:Z)
  const existingSummaryRow = await findRowByIdInTab(
    'Weekend_Admin_Reports',
    report.weekendId,
    token
  );
  if (existingSummaryRow >= 2) {
    const res = await sheetsFetch(
      `/values/${encodeURIComponent(`Weekend_Admin_Reports!A${existingSummaryRow}:Z${existingSummaryRow}`)}?valueInputOption=USER_ENTERED`,
      {
        method: 'PUT',
        body: JSON.stringify({ values: [summaryRow] }),
      },
      token
    );
    if (!res) return { ok: false, syncedPreTeamRows: 0, reason: 'summary_update_failed' };
  } else {
    const res = await sheetsFetch(
      `/values/${encodeURIComponent('Weekend_Admin_Reports!A:Z')}:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`,
      {
        method: 'POST',
        body: JSON.stringify({ values: [summaryRow] }),
      },
      token
    );
    if (!res) return { ok: false, syncedPreTeamRows: 0, reason: 'summary_append_failed' };
  }

  // 2. Upsert non-empty Pre-Team Candidate rows into PreTeam_Candidates (A:J)
  let syncedPreTeamRows = 0;
  for (const row of preTeamRows) {
    const existingRow = await findRowByIdInTab('PreTeam_Candidates', row.candidateKey, token);
    if (existingRow >= 2) {
      const res = await sheetsFetch(
        `/values/${encodeURIComponent(`PreTeam_Candidates!A${existingRow}:J${existingRow}`)}?valueInputOption=USER_ENTERED`,
        {
          method: 'PUT',
          body: JSON.stringify({ values: [row.values] }),
        },
        token
      );
      if (res) syncedPreTeamRows++;
    } else {
      const res = await sheetsFetch(
        `/values/${encodeURIComponent('PreTeam_Candidates!A:J')}:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`,
        {
          method: 'POST',
          body: JSON.stringify({ values: [row.values] }),
        },
        token
      );
      if (res) syncedPreTeamRows++;
    }
  }

  return { ok: true, syncedPreTeamRows };
}
