import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { CommunityProfile } from '@/types/communio';
import { MASTER_DIRECTORY_PROFILES as FULL_DIRECTORY_PROFILES } from '@/lib/server/master-directory-full';
import { sanitizeProfileForPublic } from '@/lib/profile-privacy';
import type { PortalSession } from '@/lib/server/portal-session';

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

const SUPABASE_FETCH_TIMEOUT_MS = 2_500;
const SUPABASE_CIRCUIT_COOLDOWN_MS = 60_000;
let supabaseUnreachableUntil = 0;

export function isSupabaseCircuitOpen(): boolean {
  return Date.now() < supabaseUnreachableUntil;
}

export function markSupabaseUnreachable(): void {
  supabaseUnreachableUntil = Date.now() + SUPABASE_CIRCUIT_COOLDOWN_MS;
}

function isNetworkFailureMessage(message: unknown): boolean {
  const msg = String(message ?? '').toLowerCase();
  return (
    msg.includes('fetch failed') ||
    msg.includes('timeout') ||
    msg.includes('timed out') ||
    msg.includes('aborted') ||
    msg.includes('econnrefused') ||
    msg.includes('enotfound') ||
    msg.includes('network')
  );
}

export function createFastSupabaseFetch(): typeof fetch {
  return (input, init) => {
    const timeoutSignal = AbortSignal.timeout(SUPABASE_FETCH_TIMEOUT_MS);
    const signal = init?.signal
      ? AbortSignal.any([init.signal, timeoutSignal])
      : timeoutSignal;
    return fetch(input, { ...init, signal });
  };
}

export function getSupabaseAdmin(): SupabaseClient | null {
  if (isSupabaseCircuitOpen()) return null;
  const cfg = getSupabaseConfig();
  if (!cfg) return null;
  return createClient(cfg.url, cfg.serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: createFastSupabaseFetch() },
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
    try {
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
      if (isNetworkFailureMessage(error.message)) {
        markSupabaseUnreachable();
        return { configured: false, backend: null, envelope: null };
      }
      // Zero-SQL automatic fallback: private Supabase Storage JSON object
      const stored = await readFromSupabaseStorage(supabase);
      const bucketReady = stored ? true : await ensureBucket(supabase, STORAGE_BUCKET);
      return {
        configured: bucketReady,
        backend: 'supabase_storage',
        envelope: stored && Object.keys(stored.state).length > 0 ? stored : null,
      };
    } catch (err) {
      if (isNetworkFailureMessage(err instanceof Error ? err.message : err)) {
        markSupabaseUnreachable();
      }
      return { configured: false, backend: null, envelope: null };
    }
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
 * Strips legacy residential addresses and phone numbers unless the user
 * explicitly opted in (RA 10173 Zero-Harvesting Policy).
 */
export function stripUnconsentedLegacyContact(profile: CommunityProfile): CommunityProfile {
  const out: CommunityProfile = { ...profile };
  if (out.userProvidedAddress !== true) {
    delete out.homeAddress;
    delete out.addressConsentTimestamp;
  }
  if (out.userProvidedPhone !== true) {
    delete out.husbandPhone;
    delete out.wifePhone;
    delete out.clergyPhone;
    delete out.survivingSpousePhone;
    delete out.phoneConsentTimestamp;
  }
  return out;
}

/**
 * Returns the complete member directory: cloud profiles layered field-by-field
 * on top of the sanitized server seed (legacy phones & residential addresses
 * are never harvested or re-injected unless explicitly user-submitted).
 */
export function getFullProfiles(state: Record<string, unknown> | null): CommunityProfile[] {
  const sanitizedSeeds = FULL_DIRECTORY_PROFILES.map(stripUnconsentedLegacyContact);
  const seedById = new Map(sanitizedSeeds.map((p) => [p.id, p]));
  const cloud = Array.isArray(state?.communityProfiles)
    ? (state!.communityProfiles as CommunityProfile[])
    : null;
  if (!cloud || cloud.length === 0) return sanitizedSeeds;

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
    // Honor explicit user erasure (when userProvidedPhone/Address is false, never fall back to seed)
    if (p.userProvidedPhone === false) {
      delete out.husbandPhone;
      delete out.wifePhone;
      delete out.clergyPhone;
      delete out.survivingSpousePhone;
      delete out.phoneConsentTimestamp;
    }
    if (p.userProvidedAddress === false) {
      delete out.homeAddress;
      delete out.addressConsentTimestamp;
    }
    return out as unknown as CommunityProfile;
  });

  for (const seed of sanitizedSeeds) {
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

const ZET_ROLES = new Set(['zet_couple', 'zet_priest']);
const PILLAR_ROLES = new Set([
  'pillar_weekend',
  'pillar_teams',
  'pillar_community',
  'pillar_structure',
]);
const WEEKEND_TEAM_ROLES = new Set([
  'weekend_admin',
  'presenting_couple',
  'presenting_priest',
]);

function isZet(role: string): boolean {
  return ZET_ROLES.has(role);
}
function isPillar(role: string): boolean {
  return PILLAR_ROLES.has(role);
}
function isWeekendTeam(role: string): boolean {
  return WEEKEND_TEAM_ROLES.has(role);
}

/**
 * Strips sensitive health/emergency/pastoral fields (and non-consented contact
 * details for non-privileged viewers) from a member profile based on the viewer's role.
 */
function shapeProfileForViewer(
  profile: CommunityProfile,
  session: PortalSession
): CommunityProfile {
  const role = session.role;
  const isOwner = profile.id === session.profileId;
  const canSeeHealthAndPastoral =
    isOwner || isZet(role) || role === 'pillar_weekend' || role === 'pillar_community';
  const canSeePrivateContact =
    isOwner || isZet(role) || isPillar(role) || profile.directoryOptIn !== false;

  const out: CommunityProfile = {
    ...profile,
    claimToken: isZet(role) ? profile.claimToken : undefined,
    claimTokenExpiresAt: isZet(role) ? profile.claimTokenExpiresAt : undefined,
  };

  if (!canSeeHealthAndPastoral) {
    out.dietaryRestrictions = undefined;
    out.medicalMobilityNotes = undefined;
    out.emergencyContactName = undefined;
    out.emergencyContactPhone = undefined;
    out.memorialNotes = undefined;
  }

  if (!canSeePrivateContact) {
    out.husbandPhone = undefined;
    out.wifePhone = undefined;
    out.clergyPhone = undefined;
    out.husbandEmail = undefined;
    out.wifeEmail = undefined;
    out.clergyEmail = undefined;
    out.homeAddress = undefined;
    out.survivingSpousePhone = undefined;
    out.survivingSpouseEmail = undefined;
    out.personalCalendarEmail = undefined;
  }

  return out;
}

export function getFullProfilesForSession(
  state: Record<string, unknown> | null,
  session: PortalSession
): CommunityProfile[] {
  return getFullProfiles(state).map((p) => shapeProfileForViewer(p, session));
}

/**
 * Role-shaped portal state for signed-in members.
 * Password hashes are NEVER sent to any browser, and sensitive financial,
 * candidate health, safeguarding, discernment, and admin slices are filtered
 * strictly on the server according to the verified session role.
 */
export function shapeStateForMember(
  state: Record<string, unknown>,
  session: PortalSession
): Record<string, unknown> {
  const clean = stripSessionKeys(state);
  const role = session.role;
  const emailLower = session.email.toLowerCase();

  // Never send internal server-side verification codes to any client
  delete clean.pendingClaimCodes;

  // 1. Directory profiles shaped by role + RA 10173 consent
  clean.communityProfiles = getFullProfilesForSession(state, session);

  // 2. Accounts: strip password hashes; non-ZET only receives their own account stub
  const accounts = getAccounts(state).map((a) => ({ ...a, password: '' }));
  clean.registeredAccounts = isZet(role)
    ? accounts
    : accounts.filter(
        (a) => a.profileId === session.profileId || a.email.toLowerCase() === emailLower
      );

  // 3. Pending roster claim queue: ZET & Continuity Pillar only
  if (!isZet(role) && role !== 'pillar_community') {
    delete clean.pendingAccountClaims;
  }

  // 4. Diocesan treasury (ledger, reconciliations, budget, checkbook, Talk 12): ZET + Structure Finance only
  const canSeeTreasury =
    isZet(role) || role === 'pillar_structure' || role === 'pillar_structure_finance';
  if (!canSeeTreasury) {
    clean.ledgerEntries = [];
    clean.monthlyReconciliations = [];
    clean.financeAnnualBudget = [];
    clean.financeSpecialFunding = [];
    clean.financeCheckbook = undefined;
    clean.financeTalk12Offerings = [];
    clean.financeComplianceFilings = [];
    clean.financeTransmissionBundle = [];
    clean.ticketCampaigns = [];
    clean.ticketAssignments = [];
  }

  // 5. Weekend financial & admin reports: ZET, Structure Finance, Weekend Admin, Presenting Team
  // One-Way Confidentiality Wall: Pillar 1 (pillar_weekend) feeds reservation/sponsorship counters to Finance,
  // but NEVER sees Finance's Weekend Take figures, Treasury balance, donor names, or audit notes.
  const canSeeWeekendReports =
    isZet(role) ||
    role === 'pillar_structure' ||
    role === 'pillar_structure_finance' ||
    isWeekendTeam(role);
  if (!canSeeWeekendReports) {
    clean.weekendFinancialReports = [];
    if (role !== 'pillar_weekend') {
      clean.weekendAdminReports = [];
    }
  } else if (!canSeeTreasury && Array.isArray(clean.weekendFinancialReports)) {
    // STRICT RA 10173: Never expose Finance receipt / GCash screenshot URLs or Finance audit notes outside Finance & ZET
    clean.weekendFinancialReports = (
      clean.weekendFinancialReports as Array<Record<string, unknown>>
    ).map((r) => ({
      ...r,
      financeAuditNotes: undefined,
      expenseReceipts: undefined,
      checks: Array.isArray(r.checks)
        ? (r.checks as Array<Record<string, unknown>>).map((c) => ({
            ...c,
            attachments: undefined,
          }))
        : r.checks,
      pledges: Array.isArray(r.pledges)
        ? (r.pledges as Array<Record<string, unknown>>).map((p) => ({
            ...p,
            attachments: undefined,
          }))
        : r.pledges,
    }));
  }

  // 5b. Keep the Dream Alive gifts: strict ZET-only anonymous gift & proof isolation
  // One-Way Confidentiality Wall: Pillar 1 never sees donor identities or proof attachments.
  if (Array.isArray(clean.weekendGifts)) {
    clean.weekendGifts = (clean.weekendGifts as Array<Record<string, unknown>>)
      .filter((g) => {
        const isAuthor = g.donorProfileId === session.profileId;
        if (g.isAnonymous === true) return isZet(role) || isAuthor;
        return isZet(role) || canSeeTreasury || isAuthor;
      })
      .map((g) => {
        const isAuthor = g.donorProfileId === session.profileId;
        // Strip proof screenshot from non-Finance roles (and never expose anonymous proofs to Finance)
        if (g.isAnonymous === true && !isZet(role) && !isAuthor) {
          return { ...g, proofAttachment: undefined };
        }
        if (g.isAnonymous !== true && !canSeeTreasury && !isAuthor) {
          return { ...g, proofAttachment: undefined };
        }
        return g;
      });
  }

  // 5c. Pillar 1 -> Finance sanitized reservation/sponsorship handoff counters (zero PII)
  if (!canSeeTreasury && role !== 'pillar_weekend') {
    clean.weekendFeeHandoffSummaries = {};
  }

  // 6. Weekends: mask loveOfferingTotal & virtualPasscode for non-officers
  if (!canSeeWeekendReports && Array.isArray(clean.weekends)) {
    clean.weekends = (clean.weekends as Array<Record<string, unknown>>).map((w) => {
      const copy = { ...w };
      delete copy.loveOfferingTotal;
      delete copy.virtualPasscode;
      return copy;
    });
  }

  // 7. Candidate couples: strip contact, health, dietary & fee fields unless authorized
  const canSeeCandidateSensitive =
    isZet(role) || role === 'pillar_weekend' || isWeekendTeam(role);
  if (!canSeeCandidateSensitive && Array.isArray(clean.candidates)) {
    clean.candidates = (clean.candidates as Array<Record<string, unknown>>).map((c) => ({
      ...c,
      contactNumber: '',
      dietaryRestrictions: '',
      medicalMobilityNotes: '',
      amountPaid: 0,
      sponsorCouple: '',
    }));
  }

  // 8. Pre-team discernment & formation evaluations
  const canSeePreTeamDiscernment =
    isZet(role) || role === 'pillar_teams' || role === 'pillar_weekend' || isWeekendTeam(role);
  if (!canSeePreTeamDiscernment) {
    clean.weekendPreTeamDiscernments = [];
  }
  if (!isZet(role) && role !== 'pillar_teams' && Array.isArray(clean.presentingTeamsManifest)) {
    clean.presentingTeamsManifest = (
      clean.presentingTeamsManifest as Array<Record<string, unknown>>
    ).map((m) => ({ ...m, discernmentNotes: '' }));
  }
  if (
    !isZet(role) &&
    role !== 'pillar_teams' &&
    role !== 'weekend_admin' &&
    Array.isArray(clean.rookieWeekendRecords)
  ) {
    clean.rookieWeekendRecords = (
      clean.rookieWeekendRecords as Array<Record<string, unknown>>
    ).map((r) => ({ ...r, evaluatorFeedback: '', zetNote: '' }));
  }

  // 9. Safeguarding & Pastoral Care alerts
  if (!isZet(role) && role !== 'pillar_structure') {
    clean.safeguardingIncidents = [];
    clean.safeguardingAudits = [];
  }
  if (!isZet(role) && role !== 'pillar_community') {
    clean.pastoralCareAlerts = [];
  }

  // 10. Audit logs: ZET & Pillar Coordinators only
  if (!isZet(role) && !isPillar(role)) {
    clean.auditLogs = [];
  }

  // 11. Governance queues & invitations
  if (!isZet(role) && !isPillar(role)) {
    if (Array.isArray(clean.boardAccountClaims)) {
      clean.boardAccountClaims = (
        clean.boardAccountClaims as Array<Record<string, unknown>>
      ).filter((c) => String(c.email ?? '').toLowerCase() === emailLower);
    }
    if (Array.isArray(clean.pillarSubmissions)) {
      clean.pillarSubmissions = (
        clean.pillarSubmissions as Array<Record<string, unknown>>
      ).filter(
        (s) =>
          String(s.requesterEmail ?? '').toLowerCase() === emailLower ||
          s.targetProfileId === session.profileId
      );
    }
  }

  if (!isZet(role) && role !== 'pillar_structure') {
    if (Array.isArray(clean.boardInvitations)) {
      clean.boardInvitations = (
        clean.boardInvitations as Array<Record<string, unknown>>
      )
        .filter(
          (inv) =>
            inv.profileId === session.profileId ||
            String(inv.coupleEmail ?? '').toLowerCase() === emailLower
        )
        .map((inv) => ({ ...inv, invitationToken: undefined }));
    }
    if (Array.isArray(clean.pillarInvitations)) {
      clean.pillarInvitations = (
        clean.pillarInvitations as Array<Record<string, unknown>>
      )
        .filter(
          (inv) =>
            String(inv.email ?? '').toLowerCase() === emailLower ||
            String(inv.secondaryEmail ?? '').toLowerCase() === emailLower
        )
        .map((inv) => ({ ...inv, token: undefined }));
    }
  }

  if (!isZet(role) && role !== 'pillar_weekend' && Array.isArray(clean.candidateReferrals)) {
    clean.candidateReferrals = (
      clean.candidateReferrals as Array<Record<string, unknown>>
    ).filter(
      (r) =>
        r.referredByProfileId === session.profileId ||
        String(r.referredByEmail ?? '').toLowerCase() === emailLower
    );
  }

  return clean;
}

/** Minimal public state for visitors who are not signed in (names only, for Sign In / claim). */
export function shapeStateForPublic(state: Record<string, unknown> | null): Record<string, unknown> {
  const rawWeekends = Array.isArray(state?.weekends)
    ? (state.weekends as Array<Record<string, unknown>>)
    : [];
  const publicWeekends = rawWeekends
    .filter((w) => w && typeof w.id === 'string' && w.status !== 'completed')
    .map((w) => ({
      id: w.id,
      batchNumber: typeof w.batchNumber === 'number' ? w.batchNumber : 0,
      title: typeof w.title === 'string' ? w.title : undefined,
      theme: typeof w.theme === 'string' ? w.theme : '',
      venueName: typeof w.venueName === 'string' ? w.venueName : '',
      venueAddress: typeof w.venueAddress === 'string' ? w.venueAddress : undefined,
      venueMapsUrl: typeof w.venueMapsUrl === 'string' ? w.venueMapsUrl : undefined,
      startDate: typeof w.startDate === 'string' ? w.startDate : '',
      endDate: typeof w.endDate === 'string' ? w.endDate : '',
      mode: typeof w.mode === 'string' ? w.mode : undefined,
      format: typeof w.format === 'string' ? w.format : undefined,
      status: typeof w.status === 'string' ? w.status : 'planning',
    }));

  // SEC-3 / R.A. 10173: Never expose member names, profiles, or account IDs before sign-in.
  return {
    communityProfiles: [],
    registeredAccounts: [],
    ...(publicWeekends.length > 0 ? { weekends: publicWeekends } : {}),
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

function appendUniqueById<T extends { id?: string }>(
  existing: T[],
  incoming: T[],
  filter?: (item: T) => boolean
): T[] {
  const seen = new Set(existing.map((x) => x.id).filter(Boolean));
  const additions = incoming.filter(
    (x) => x && typeof x.id === 'string' && !seen.has(x.id) && (!filter || filter(x))
  );
  return additions.length > 0 ? [...additions, ...existing] : existing;
}

// Fields a regular member is NEVER permitted to self-modify on their own profile
const PRIVILEGED_PROFILE_FIELDS = new Set<keyof CommunityProfile>([
  'approvalStatus',
  'activeBoardRole',
  'boardAssignedAt',
  'memberStatus',
  'isClaimed',
  'claimedByUserId',
  'claimedAt',
  'claimToken',
  'claimTokenExpiresAt',
  'batchNumber',
  'weekendDate',
  'originalWeekendVenue',
  'deeperWeekendDate',
  'deeperWeekendBatchLabel',
  'deeperVenue',
  'deeperPresentingCouple',
  'deeperPresentingPriest',
  'preTeamStatus',
  'createdByRole',
]);

function applySafeSelfProfileUpdate(
  existing: CommunityProfile,
  incoming: CommunityProfile
): CommunityProfile {
  const next: Record<string, unknown> = { ...existing };
  for (const [k, v] of Object.entries(incoming)) {
    if (PRIVILEGED_PROFILE_FIELDS.has(k as keyof CommunityProfile)) continue;
    if (v !== undefined) {
      next[k] = v;
    }
  }
  return next as unknown as CommunityProfile;
}

const COMMUNITY_PARTICIPATION_KEYS = [
  'sundayCommunityRsvps',
  'eventRsvps',
  'potluckItems',
  'prayerVigilSlots',
  'milestonePalancaNotes',
  'presenterAvailabilities',
  'candidatePrayerMatches',
  'eventPhotos',
  'portalNotifications',
] as const;

const PILLAR_ALLOWED_KEYS: Record<string, string[]> = {
  pillar_weekend: [
    'weekends',
    'deletedWeekendIds',
    'weekendTeams',
    'weekendRosters',
    'candidates',
    'scheduleItems',
    'liturgyChecklist',
    'salubongTasks',
    'sundayPrograms',
    'preWeekendTasks',
    'palancaManifests',
    'prayerCouplePairings',
    'candidateReferrals',
    'weekendStagingCockpits',
    'weekendPreTeamDiscernments',
    'weekendAdminReports',
    'weekendFeeHandoffSummaries',
    'messengerTemplates',
    'communityEvents',
    'eventRoleAssignments',
    'boardMeetings',
    'actionItems',
    'pillarSubmissions',
  ],
  pillar_teams: [
    'weekendTeams',
    'weekendRosters',
    'formationPipeline',
    'rookieWeekendRecords',
    'deeperWeekends',
    'deeperWeekendParticipants',
    'presentingTeamsManifest',
    'teamWorkshoppingLogs',
    'weekendStagingCockpits',
    'weekendPreTeamDiscernments',
    'libraryDocuments',
    'communityEvents',
    'eventRoleAssignments',
    'boardMeetings',
    'actionItems',
    'pillarSubmissions',
  ],
  pillar_community: [
    'loveCircles',
    'encounteredCouples',
    'postWeekendBridging',
    'satelliteUnits',
    'pastoralCareAlerts',
    'communityEvents',
    'eventRoleAssignments',
    'boardMeetings',
    'actionItems',
    'pillarSubmissions',
  ],
  pillar_structure: [
    'ledgerEntries',
    'monthlyReconciliations',
    'ticketCampaigns',
    'ticketAssignments',
    'weekendFinancialReports',
    'financeAnnualBudget',
    'financeSpecialFunding',
    'financeCheckbook',
    'financeTalk12Offerings',
    'financeComplianceFilings',
    'financeTransmissionBundle',
    'boardMeetings',
    'actionItems',
    'safeguardingAudits',
    'safeguardingIncidents',
    'libraryDocuments',
    'ecclesialMandates',
    'communityEvents',
    'eventRoleAssignments',
    'pillarSubmissions',
  ],
  pillar_structure_finance: [
    'ledgerEntries',
    'monthlyReconciliations',
    'ticketCampaigns',
    'ticketAssignments',
    'weekendFinancialReports',
    'financeAnnualBudget',
    'financeSpecialFunding',
    'financeCheckbook',
    'financeTalk12Offerings',
    'financeComplianceFilings',
    'financeTransmissionBundle',
  ],
};

const WEEKEND_TEAM_ALLOWED_KEYS = [
  'weekendStagingCockpits',
  'weekendPreTeamDiscernments',
  'weekendFinancialReports',
  'weekendAdminReports',
  'candidates',
  'scheduleItems',
  'liturgyChecklist',
  'salubongTasks',
  'preWeekendTasks',
  'palancaManifests',
  'prayerCouplePairings',
];

/**
 * Applies a signed-in member's save on top of the authoritative server state
 * while enforcing strict role-based write allowlists.
 * Sensitive slices stripped from a member's read view are ALWAYS preserved
 * from `current` and can never be overwritten or wiped by unauthorized roles.
 */
export function mergeMemberSave(
  current: Record<string, unknown> | null,
  incoming: Record<string, unknown>,
  session: PortalSession
): Record<string, unknown> {
  const cleanIncoming = stripSessionKeys(incoming);
  const base: Record<string, unknown> = { ...(current ?? {}) };
  const currentProfiles = getFullProfiles(current);
  const currentAccounts = getAccounts(current);
  const role = session.role;
  const emailLower = session.email.toLowerCase();

  // Always preserve internal server-side claim verification records
  const serverClaimCodes = current?.pendingClaimCodes;
  const serverPendingClaims = current?.pendingAccountClaims;

  // 1. ZET Couple & ZET Priest: full diocesan write stewardship
  if (isZet(role)) {
    const next: Record<string, unknown> = { ...base, ...cleanIncoming };

    if (Array.isArray(cleanIncoming.communityProfiles)) {
      next.communityProfiles = mergeById(
        currentProfiles,
        cleanIncoming.communityProfiles as CommunityProfile[],
        (p) => p.id,
        (prev, item) => ({ ...prev, ...item })
      );
    } else {
      next.communityProfiles = currentProfiles;
    }

    if (Array.isArray(cleanIncoming.registeredAccounts)) {
      const prevByEmail = new Map(currentAccounts.map((a) => [a.email.toLowerCase(), a]));
      const seen = new Set<string>();
      const merged: AccountRecord[] = [];
      for (const a of cleanIncoming.registeredAccounts as AccountRecord[]) {
        const email = (a.email || '').toLowerCase();
        if (!email || seen.has(email)) continue;
        seen.add(email);
        const prev = prevByEmail.get(email);
        // Preserve existing server password hash; only brand-new accounts bring a hash
        merged.push({ ...a, email, password: prev ? prev.password : a.password });
      }
      for (const prev of currentAccounts) {
        if (!seen.has(prev.email.toLowerCase())) merged.push(prev);
      }
      next.registeredAccounts = merged;
    } else {
      next.registeredAccounts = currentAccounts;
    }

    if (serverClaimCodes !== undefined) next.pendingClaimCodes = serverClaimCodes;
    if (serverPendingClaims !== undefined && cleanIncoming.pendingAccountClaims === undefined) {
      next.pendingAccountClaims = serverPendingClaims;
    }
    return next;
  }

  // 2. Non-ZET roles: start strictly from authoritative `base` and merge only allowed keys
  base.communityProfiles = currentProfiles;
  base.registeredAccounts = currentAccounts;

  // Always allow safe community participation updates
  for (const key of COMMUNITY_PARTICIPATION_KEYS) {
    if (cleanIncoming[key] !== undefined) {
      base[key] = cleanIncoming[key];
    }
  }

  // Pillar Coordinator scoped writes
  if (isPillar(role)) {
    const allowedKeys = PILLAR_ALLOWED_KEYS[role] ?? [];
    for (const key of allowedKeys) {
      if (cleanIncoming[key] !== undefined) {
        base[key] = cleanIncoming[key];
      }
    }

    // Continuity Pillar may update community profiles (except privilege fields) & approve pending registrations
    if (role === 'pillar_community' && Array.isArray(cleanIncoming.communityProfiles)) {
      const incomingById = new Map(
        (cleanIncoming.communityProfiles as CommunityProfile[]).map((p) => [p.id, p])
      );
      base.communityProfiles = currentProfiles.map((prev) => {
        const inc = incomingById.get(prev.id);
        if (!inc) return prev;
        // Preserve activeBoardRole & boardAssignedAt (ZET-only) while allowing Continuity stewardship
        return {
          ...prev,
          ...inc,
          activeBoardRole: prev.activeBoardRole,
          boardAssignedAt: prev.boardAssignedAt,
          claimToken: prev.claimToken,
          claimTokenExpiresAt: prev.claimTokenExpiresAt,
        };
      });
    }
  }

  // Weekend Admin & Presenting Team scoped writes
  if (isWeekendTeam(role)) {
    for (const key of WEEKEND_TEAM_ALLOWED_KEYS) {
      if (cleanIncoming[key] !== undefined) {
        base[key] = cleanIncoming[key];
      }
    }
  }

  // Own profile safe self-service edit (for any non-ZET signed-in member not already handled by pillar_community)
  if (role !== 'pillar_community' && Array.isArray(cleanIncoming.communityProfiles)) {
    const ownIncoming = (cleanIncoming.communityProfiles as CommunityProfile[]).find(
      (p) => p.id === session.profileId
    );
    if (ownIncoming) {
      base.communityProfiles = currentProfiles.map((prev) =>
        prev.id === session.profileId ? applySafeSelfProfileUpdate(prev, ownIncoming) : prev
      );
    }
  }

  // Regular members / team: allow appending their own referrals, pillar proposals, and board claims
  if (!isPillar(role)) {
    if (Array.isArray(cleanIncoming.candidateReferrals)) {
      const prevRefs = Array.isArray(base.candidateReferrals)
        ? (base.candidateReferrals as Array<{ id?: string }>)
        : [];
      base.candidateReferrals = appendUniqueById(
        prevRefs,
        cleanIncoming.candidateReferrals as Array<{ id?: string }>
      );
    }
    if (Array.isArray(cleanIncoming.pillarSubmissions)) {
      const prevSubs = Array.isArray(base.pillarSubmissions)
        ? (base.pillarSubmissions as Array<{ id?: string }>)
        : [];
      base.pillarSubmissions = appendUniqueById(
        prevSubs,
        cleanIncoming.pillarSubmissions as Array<{ id?: string }>
      );
    }
    if (Array.isArray(cleanIncoming.boardAccountClaims)) {
      const prevClaims = Array.isArray(base.boardAccountClaims)
        ? (base.boardAccountClaims as Array<{ id?: string; email?: string }>)
        : [];
      base.boardAccountClaims = appendUniqueById(
        prevClaims,
        cleanIncoming.boardAccountClaims as Array<{ id?: string; email?: string }>,
        (c) => String(c.email ?? '').toLowerCase() === emailLower
      );
    }
  }

  // Allow responding to an existing board invitation addressed to this member
  if (Array.isArray(cleanIncoming.boardInvitations) && Array.isArray(base.boardInvitations)) {
    const incById = new Map(
      (cleanIncoming.boardInvitations as Array<Record<string, unknown>>).map((inv) => [
        String(inv.id ?? ''),
        inv,
      ])
    );
    base.boardInvitations = (base.boardInvitations as Array<Record<string, unknown>>).map((inv) => {
      const isAddressedToMe =
        inv.profileId === session.profileId ||
        String(inv.coupleEmail ?? '').toLowerCase() === emailLower;
      if (!isAddressedToMe) return inv;
      const inc = incById.get(String(inv.id ?? ''));
      if (!inc) return inv;
      const status =
        inc.status === 'accepted' || inc.status === 'declined' ? inc.status : inv.status;
      return {
        ...inv,
        status,
        responseNotes: inc.responseNotes ?? inv.responseNotes,
        respondedAt: inc.respondedAt ?? inv.respondedAt,
      };
    });
  }

  // Allow Love Circle leader couple to update their own Love Circle
  if (
    role !== 'pillar_community' &&
    Array.isArray(cleanIncoming.loveCircles) &&
    Array.isArray(base.loveCircles)
  ) {
    const myProfile = currentProfiles.find((p) => p.id === session.profileId);
    const myName = (myProfile?.displayName ?? '').trim().toLowerCase();
    if (myName) {
      const incCircles = new Map(
        (cleanIncoming.loveCircles as Array<Record<string, unknown>>).map((c) => [
          String(c.id ?? ''),
          c,
        ])
      );
      base.loveCircles = (base.loveCircles as Array<Record<string, unknown>>).map((circle) => {
        const leader = String(circle.leaderCouple ?? '').trim().toLowerCase();
        if (!leader || leader !== myName) return circle;
        const inc = incCircles.get(String(circle.id ?? ''));
        return inc ? { ...circle, ...inc, id: circle.id } : circle;
      });
    }
  }

  if (serverClaimCodes !== undefined) base.pendingClaimCodes = serverClaimCodes;
  if (serverPendingClaims !== undefined) base.pendingAccountClaims = serverPendingClaims;
  return base;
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
