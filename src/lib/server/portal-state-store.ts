import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { CommunityProfile } from '@/types/communio';
import { MASTER_DIRECTORY_PROFILES as FULL_DIRECTORY_PROFILES } from '@/lib/server/master-directory-full';
import { sanitizeProfileForPublic } from '@/lib/profile-privacy';

/**
 * Server-only access to the shared portal state (Supabase Postgres table,
 * private Supabase Storage JSON fallback, or Upstash Redis fallback).
 */

const ROW_ID = 'wwme-dop-live';
const STORAGE_BUCKET = 'wwme-dop-portal-live';
const STORAGE_OBJECT = 'portal-state.json';

// Never persist per-browser session fields into shared multi-user cloud state
export const SESSION_ONLY_KEYS = new Set([
  'isAuthenticated',
  'authEmail',
  'activeRole',
  'authenticatedRole',
  'claimedProfileId',
  'isProfileCompleted',
  'assignedWeekendIdForTeam',
  'activeDialect',
]);

export interface StoredStateEnvelope {
  state: Record<string, unknown>;
  version: number;
  updatedAt: string;
  updatedBy: string;
}

export type PortalBackend = 'supabase_postgres' | 'supabase_storage' | 'upstash_redis';

export interface ReadResult {
  configured: boolean;
  backend: PortalBackend | null;
  envelope: StoredStateEnvelope | null;
}

type AccountRecord = { email: string; password: string; profileId: string; role: string };

function getSupabaseConfig() {
  const url = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL)?.trim();
  const serviceKey = (
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY
  )?.trim();
  if (!url || !serviceKey) return null;
  return { url, serviceKey };
}

export function getSupabaseAdmin(): SupabaseClient | null {
  const cfg = getSupabaseConfig();
  if (!cfg) return null;
  return createClient(cfg.url, cfg.serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function getRedisConfig() {
  const url = (process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL)?.trim();
  const token = (
    process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN
  )?.trim();
  if (!url || !token) return null;
  return { url: url.replace(/\/+$/, ''), token };
}

export function stripSessionKeys(raw: Record<string, unknown>): Record<string, unknown> {
  const clean: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(raw)) {
    if (SESSION_ONLY_KEYS.has(k)) continue;
    if (typeof v === 'function') continue;
    clean[k] = v;
  }
  return clean;
}

export async function ensureBucket(
  supabase: SupabaseClient,
  bucket: string
): Promise<boolean> {
  const { error } = await supabase.storage.getBucket(bucket);
  if (!error) return true;
  const { error: createErr } = await supabase.storage.createBucket(bucket, { public: false });
  if (!createErr) return true;
  // Bucket may already exist if two requests raced
  const { error: retryErr } = await supabase.storage.getBucket(bucket);
  return !retryErr;
}

function parseEnvelope(raw: unknown): StoredStateEnvelope | null {
  const parsed = raw as Partial<StoredStateEnvelope> | null;
  if (!parsed || typeof parsed.state !== 'object' || !parsed.state) return null;
  return {
    state: parsed.state as Record<string, unknown>,
    version: Number(parsed.version ?? 1),
    updatedAt: String(parsed.updatedAt ?? new Date().toISOString()),
    updatedBy: String(parsed.updatedBy ?? 'portal_user'),
  };
}

async function readFromSupabaseStorage(
  supabase: SupabaseClient
): Promise<StoredStateEnvelope | null> {
  if (!(await ensureBucket(supabase, STORAGE_BUCKET))) return null;
  const { data, error } = await supabase.storage.from(STORAGE_BUCKET).download(STORAGE_OBJECT);
  if (error || !data) return null;
  try {
    return parseEnvelope(JSON.parse(await data.text()));
  } catch {
    return null;
  }
}

async function writeToSupabaseStorage(
  supabase: SupabaseClient,
  envelope: StoredStateEnvelope
): Promise<{ ok: boolean; error?: string }> {
  if (!(await ensureBucket(supabase, STORAGE_BUCKET))) {
    return { ok: false, error: 'Unable to initialize Supabase Storage bucket.' };
  }
  const bytes = Buffer.from(JSON.stringify(envelope), 'utf8');
  const { error } = await supabase.storage.from(STORAGE_BUCKET).upload(STORAGE_OBJECT, bytes, {
    contentType: 'application/json',
    upsert: true,
    cacheControl: '0',
  });
  return error ? { ok: false, error: error.message } : { ok: true };
}

async function redisCommand(command: unknown[]): Promise<unknown> {
  const redis = getRedisConfig();
  if (!redis) throw new Error('Redis not configured.');
  const res = await fetch(redis.url, {
    method: 'POST',
    headers: { Authorization: `Bearer ${redis.token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(command),
  });
  if (!res.ok) throw new Error(`Redis error ${res.status}`);
  return ((await res.json()) as { result?: unknown }).result;
}

export function isPortalStorageConfigured(): boolean {
  return Boolean(getSupabaseConfig() || getRedisConfig());
}

export async function readPortalState(): Promise<ReadResult> {
  const supabase = getSupabaseAdmin();
  if (supabase) {
    const { data, error } = await supabase
      .from('portal_shared_state')
      .select('state, version, updated_at, updated_by')
      .eq('id', ROW_ID)
      .maybeSingle();
    if (!error) {
      const stateObj =
        data?.state && typeof data.state === 'object'
          ? (data.state as Record<string, unknown>)
          : {};
      const hasData = Object.keys(stateObj).length > 0 && Number(data?.version ?? 0) > 0;
      return {
        configured: true,
        backend: 'supabase_postgres',
        envelope: hasData
          ? {
              state: stateObj,
              version: Number(data?.version ?? 0),
              updatedAt: String(data?.updated_at ?? ''),
              updatedBy: String(data?.updated_by ?? ''),
            }
          : null,
      };
    }
    // Zero-SQL automatic fallback: private Supabase Storage JSON object
    const stored = await readFromSupabaseStorage(supabase);
    const bucketReady = stored ? true : await ensureBucket(supabase, STORAGE_BUCKET);
    return {
      configured: bucketReady,
      backend: 'supabase_storage',
      envelope: stored && Object.keys(stored.state).length > 0 ? stored : null,
    };
  }

  if (getRedisConfig()) {
    try {
      const result = await redisCommand(['GET', ROW_ID]);
      const env = typeof result === 'string' ? parseEnvelope(JSON.parse(result)) : null;
      return {
        configured: true,
        backend: 'upstash_redis',
        envelope: env && Object.keys(env.state).length > 0 ? env : null,
      };
    } catch {
      return { configured: true, backend: 'upstash_redis', envelope: null };
    }
  }

  return { configured: false, backend: null, envelope: null };
}

export async function writePortalState(
  state: Record<string, unknown>,
  updatedBy: string,
  previousVersion: number
): Promise<{ ok: boolean; version?: number; backend?: PortalBackend; error?: string }> {
  const nowIso = new Date().toISOString();
  const nextVersion = previousVersion + 1;
  const supabase = getSupabaseAdmin();

  if (supabase) {
    const { error: upsertErr } = await supabase.from('portal_shared_state').upsert(
      { id: ROW_ID, state, version: nextVersion, updated_by: updatedBy, updated_at: nowIso },
      { onConflict: 'id' }
    );
    if (!upsertErr) return { ok: true, version: nextVersion, backend: 'supabase_postgres' };

    const writeRes = await writeToSupabaseStorage(supabase, {
      state,
      version: nextVersion,
      updatedAt: nowIso,
      updatedBy,
    });
    return writeRes.ok
      ? { ok: true, version: nextVersion, backend: 'supabase_storage' }
      : { ok: false, error: writeRes.error };
  }

  if (getRedisConfig()) {
    try {
      await redisCommand([
        'SET',
        ROW_ID,
        JSON.stringify({ state, version: nextVersion, updatedAt: nowIso, updatedBy }),
      ]);
      return { ok: true, version: nextVersion, backend: 'upstash_redis' };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : 'Unable to write to Redis.' };
    }
  }

  return { ok: false, error: 'Cloud storage is not configured.' };
}

/* ───────────────────────── Privacy-aware state shaping ───────────────────────── */

/**
 * Returns the complete member directory: cloud profiles layered field-by-field
 * on top of the server-only full seed, so contact details are never lost even
 * if a browser with the public (stripped) copy saved its state.
 */
export function getFullProfiles(state: Record<string, unknown> | null): CommunityProfile[] {
  const seedById = new Map(FULL_DIRECTORY_PROFILES.map((p) => [p.id, p]));
  const cloud = Array.isArray(state?.communityProfiles)
    ? (state!.communityProfiles as CommunityProfile[])
    : null;
  if (!cloud || cloud.length === 0) return FULL_DIRECTORY_PROFILES;

  const deletedIds = new Set(
    Array.isArray(state?.deletedProfileIds)
      ? (state!.deletedProfileIds as string[])
      : []
  );

  const cloudIds = new Set<string>();
  const merged = cloud.map((p) => {
    cloudIds.add(p.id);
    const seed = seedById.get(p.id);
    if (!seed) return p;
    const out: Record<string, unknown> = { ...seed };
    for (const [k, v] of Object.entries(p)) {
      if (v !== undefined && v !== null && v !== '') {
        out[k] = v;
      }
    }
    return out as unknown as CommunityProfile;
  });

  for (const seed of FULL_DIRECTORY_PROFILES) {
    if (!cloudIds.has(seed.id) && !deletedIds.has(seed.id)) {
      merged.push(seed);
    }
  }
  return merged;
}

export function getAccounts(state: Record<string, unknown> | null): AccountRecord[] {
  return Array.isArray(state?.registeredAccounts)
    ? (state!.registeredAccounts as AccountRecord[])
    : [];
}

/** Full state for signed-in members — password hashes are never sent to any browser. */
export function shapeStateForMember(state: Record<string, unknown>): Record<string, unknown> {
  const clean = stripSessionKeys(state);
  clean.communityProfiles = getFullProfiles(state);
  clean.registeredAccounts = getAccounts(state).map((a) => ({ ...a, password: '' }));
  return clean;
}

/** Minimal public state for visitors who are not signed in (names only, for Sign In / claim). */
export function shapeStateForPublic(state: Record<string, unknown> | null): Record<string, unknown> {
  return {
    communityProfiles: getFullProfiles(state).map(sanitizeProfileForPublic),
    registeredAccounts: getAccounts(state).map((a) => ({
      email: '',
      password: '',
      profileId: a.profileId,
      role: 'encountered_member',
    })),
  };
}

function mergeById<T>(
  existing: T[],
  incoming: T[],
  key: (item: T) => string,
  combine: (prev: T, next: T) => T
): T[] {
  const prevById = new Map(existing.map((e) => [key(e), e]));
  return incoming.map((item) => {
    const prev = prevById.get(key(item));
    return prev ? combine(prev, item) : item;
  });
}

/**
 * Applies a signed-in member's save on top of the current cloud state while
 * protecting password hashes and contact details from being wiped.
 */
export function mergeMemberSave(
  current: Record<string, unknown> | null,
  incoming: Record<string, unknown>
): Record<string, unknown> {
  const next = stripSessionKeys(incoming);
  const currentProfiles = getFullProfiles(current);

  if (Array.isArray(next.communityProfiles)) {
    next.communityProfiles = mergeById(
      currentProfiles,
      next.communityProfiles as CommunityProfile[],
      (p) => p.id,
      (prev, item) => ({ ...prev, ...item })
    );
  }

  const currentAccounts = getAccounts(current);
  if (Array.isArray(next.registeredAccounts)) {
    const prevByEmail = new Map(currentAccounts.map((a) => [a.email.toLowerCase(), a]));
    const seen = new Set<string>();
    const merged: AccountRecord[] = [];
    for (const a of next.registeredAccounts as AccountRecord[]) {
      const email = (a.email || '').toLowerCase();
      if (!email || seen.has(email)) continue;
      seen.add(email);
      const prev = prevByEmail.get(email);
      // Keep the server's password hash; only brand-new accounts may bring their own hash
      merged.push({ ...a, email, password: prev ? prev.password : a.password });
    }
    // Never let a browser silently drop an existing account
    for (const prev of currentAccounts) {
      if (!seen.has(prev.email.toLowerCase())) merged.push(prev);
    }
    next.registeredAccounts = merged;
  } else {
    next.registeredAccounts = currentAccounts;
  }
  return next;
}

/**
 * A visitor who is not signed in may only ADD brand-new pending registrations
 * (new profile + its account + notifications). They can never edit or delete
 * existing data, or attach an account to an existing roster profile.
 */
export function mergeVisitorSave(
  current: Record<string, unknown> | null,
  incoming: Record<string, unknown>
): Record<string, unknown> | null {
  const base: Record<string, unknown> = { ...(current ?? {}) };
  let changed = false;

  const currentProfiles = getFullProfiles(current);
  const existingIds = new Set(currentProfiles.map((p) => p.id));
  const newProfiles = (Array.isArray(incoming.communityProfiles)
    ? (incoming.communityProfiles as CommunityProfile[])
    : []
  )
    .filter((p) => p && typeof p.id === 'string' && !existingIds.has(p.id))
    .slice(0, 5)
    .map((p) => ({
      ...p,
      approvalStatus: 'pending_review' as const,
      activeBoardRole: undefined,
      photoPath: undefined,
    }));
  if (newProfiles.length > 0) {
    base.communityProfiles = [...newProfiles, ...currentProfiles];
    changed = true;
  }

  const newIds = new Set(newProfiles.map((p) => p.id));
  const currentAccounts = getAccounts(current);
  const existingEmails = new Set(currentAccounts.map((a) => a.email.toLowerCase()));
  const newAccounts = (Array.isArray(incoming.registeredAccounts)
    ? (incoming.registeredAccounts as AccountRecord[])
    : []
  )
    .filter(
      (a) =>
        a &&
        typeof a.email === 'string' &&
        a.email.includes('@') &&
        !existingEmails.has(a.email.toLowerCase()) &&
        newIds.has(a.profileId) &&
        typeof a.password === 'string' &&
        a.password.startsWith('sha256$')
    )
    .map((a) => ({ ...a, email: a.email.toLowerCase(), role: 'encountered_member' }));
  if (newAccounts.length > 0) {
    base.registeredAccounts = [...currentAccounts, ...newAccounts];
    changed = true;
  }

  if (newProfiles.length > 0) {
    const currentNotifs = Array.isArray(base.portalNotifications)
      ? (base.portalNotifications as Array<{ id: string }>)
      : [];
    const notifIds = new Set(currentNotifs.map((n) => n.id));
    const addedNotifs = (Array.isArray(incoming.portalNotifications)
      ? (incoming.portalNotifications as Array<{ id: string }>)
      : []
    )
      .filter((n) => n && typeof n.id === 'string' && !notifIds.has(n.id))
      .slice(0, 5);
    if (addedNotifs.length > 0) {
      base.portalNotifications = [...addedNotifs, ...currentNotifs].slice(0, 100);
    }
  }

  return changed ? base : null;
}
