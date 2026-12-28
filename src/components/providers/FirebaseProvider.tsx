'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  isSignInWithEmailLink,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  sendSignInLinkToEmail,
  signInWithEmailAndPassword,
  signInWithEmailLink,
  signInWithPopup,
  signOut,
  type ActionCodeSettings,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  query,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import {
  OperationType,
  auth,
  createGoogleSheetsProvider,
  db,
  googleProvider,
  handleFirestoreError,
  isBootstrappedMasterZetEmail,
  sanitizeFirestoreId,
  testConnection,
} from '@/lib/firebase';
import {
  ensurePortalUserRecord,
  syncCommunityEventToFirestore,
  syncFinancialReportToFirestore,
  syncLedgerEntryToFirestore,
  syncLoveCircleToFirestore,
  syncPrayerVigilSlotToFirestore,
  syncProfileToFirestore,
  syncWeekendToFirestore,
  updatePortalUserDqPreferences,
  updatePortalUserEntryMode,
  type PortalUserRecord,
} from '@/lib/firebase-sync';
import {
  saveWeekendFeeSummaryToFirestore,
  subscribeDeletedRegistrationTombstones,
  subscribePublicWeekendApplications,
  subscribeWeekendFeeSummary,
  subscribeWeekendRegistrations,
} from '@/lib/weekend-pillar-sync';
import {
  mapPublicApplicationToCandidate,
  mapWeekendRegistrationToCandidate,
  mergeLiveCandidatesIntoStore,
} from '@/lib/weekend-registration-merge';
import { subscribePillar4Collections } from '@/lib/pillar4-structure-firestore';
import {
  clampDqJourneyDay,
  readLocalDqJourneyDay,
  readLocalDqMode,
  readLocalEntryMode,
  writeLocalDqJourneyDay,
  writeLocalDqMode,
  writeLocalEntryMode,
  type DefaultEntryMode,
  type DqMode,
} from '@/lib/entry-mode';
import { useCommunioStore } from '@/store/useCommunioStore';
import type {
  CommunityEvent,
  CommunityProfile,
  LoveCircle,
  PrayerVigilSlot,
  UserRole,
  WeekendBatch,
  WeekendFinancialReport,
  WeekendLedgerEntry,
} from '@/types/communio';

const EMAIL_LINK_STORAGE_KEY = 'wwme_email_link_signin_address';

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`${label} timed out`)), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

type RaceTimeoutResult<T> =
  | { status: 'resolved'; value: T }
  | { status: 'timed_out' }
  | { status: 'rejected'; error: unknown };

function raceWithTimeout<T>(promise: Promise<T>, ms: number): Promise<RaceTimeoutResult<T>> {
  return new Promise<RaceTimeoutResult<T>>((resolve) => {
    let settled = false;
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      resolve({ status: 'timed_out' });
    }, ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        if (settled) return;
        settled = true;
        resolve({ status: 'resolved', value });
      },
      (error) => {
        clearTimeout(timer);
        if (settled) return;
        settled = true;
        resolve({ status: 'rejected', error });
      }
    );
  });
}

function buildFallbackPortalUserRecord(
  user: User,
  emailLower: string,
  storeState: ReturnType<typeof useCommunioStore.getState>
): PortalUserRecord {
  const isSameStoredUser =
    storeState.isAuthenticated &&
    (storeState.authEmail ?? '').trim().toLowerCase() === emailLower;
  const fallbackRole: UserRole = isBootstrappedMasterZetEmail(emailLower)
    ? 'zet_couple'
    : isSameStoredUser && storeState.activeRole
      ? storeState.activeRole
      : 'encountered_member';
  const fallbackProfileId = isBootstrappedMasterZetEmail(emailLower)
    ? 'cp-master-zet'
    : isSameStoredUser && storeState.claimedProfileId
      ? storeState.claimedProfileId
      : '';
  return {
    uid: sanitizeFirestoreId(user.uid, 'usr'),
    email: emailLower,
    displayName: user.displayName || emailLower.split('@')[0] || 'WWME Member',
    profileId: fallbackProfileId,
    role: fallbackRole,
    status: 'active',
  };
}

interface EmailSignInCompleteResult {
  ok: boolean;
  needsEmailConfirmation?: boolean;
  error?: string;
  role?: UserRole;
  defaultEntryMode?: DefaultEntryMode;
}

interface EmailPasswordAuthResult {
  ok: boolean;
  role?: UserRole;
  defaultEntryMode?: DefaultEntryMode;
  needsEmailVerification?: boolean;
  verificationEmailSent?: boolean;
  accountNotFound?: boolean;
  alreadyExists?: boolean;
  error?: string;
}

interface FirebaseAuthContextValue {
  firebaseUser: User | null;
  portalUser: PortalUserRecord | null;
  authReady: boolean;
  defaultEntryMode: DefaultEntryMode;
  updateDefaultEntryMode: (mode: DefaultEntryMode) => Promise<void>;
  dqMode: DqMode;
  dqJourneyDay: number;
  updateDqPreferences: (prefs: { dqMode?: DqMode; dqJourneyDay?: number }) => Promise<void>;
  signInWithGoogle: () => Promise<{
    ok: boolean;
    error?: string;
    errorCode?: string;
    popupIssue?: boolean;
    role?: UserRole;
    defaultEntryMode?: DefaultEntryMode;
  }>;
  resumeExistingSession: () => Promise<{
    ok: boolean;
    error?: string;
    role?: UserRole;
    defaultEntryMode?: DefaultEntryMode;
  }>;
  signInWithEmailPassword: (
    email: string,
    password: string
  ) => Promise<EmailPasswordAuthResult>;
  registerEmailPasswordAccount: (
    email: string,
    password: string,
    onCreated?: (uid: string) => Promise<void>
  ) => Promise<EmailPasswordAuthResult>;
  sendPasswordReset: (email: string) => Promise<{ ok: boolean; error?: string }>;
  sendEmailSignInLink: (
    email: string,
    continueUrl?: string
  ) => Promise<{ ok: boolean; error?: string }>;
  isIncomingEmailSignInLink: (href?: string) => boolean;
  getStoredEmailLinkAddress: () => string;
  completeEmailLinkSignIn: (
    emailOverride?: string,
    href?: string
  ) => Promise<EmailSignInCompleteResult>;
  googleAccessToken: string | null;
  hasGoogleSheetsAccess: boolean;
  connectGoogleSheets: () => Promise<{
    ok: boolean;
    accessToken?: string;
    error?: string;
  }>;
  clearGoogleAccessToken: () => void;
  signOutFirebase: () => Promise<void>;
  refreshPortalUser: () => Promise<PortalUserRecord | null>;
  publicAppsSyncNotice: string | null;
  writeSyncNotice: string | null;
  dismissWriteSyncNotice: () => void;
  hasLiveRegistrationsSync: boolean;
}

const FirebaseAuthContext = createContext<FirebaseAuthContextValue>({
  firebaseUser: null,
  portalUser: null,
  authReady: false,
  defaultEntryMode: 'ask',
  updateDefaultEntryMode: async () => {},
  dqMode: 'feast_365',
  dqJourneyDay: 1,
  updateDqPreferences: async () => {},
  signInWithGoogle: async () => ({ ok: false, error: 'Firebase provider not mounted.' }),
  resumeExistingSession: async () => ({ ok: false, error: 'Firebase provider not mounted.' }),
  signInWithEmailPassword: async () => ({ ok: false, error: 'Firebase provider not mounted.' }),
  registerEmailPasswordAccount: async () => ({
    ok: false,
    error: 'Firebase provider not mounted.',
  }),
  sendPasswordReset: async () => ({ ok: false, error: 'Firebase provider not mounted.' }),
  sendEmailSignInLink: async () => ({ ok: false, error: 'Firebase provider not mounted.' }),
  isIncomingEmailSignInLink: () => false,
  getStoredEmailLinkAddress: () => '',
  completeEmailLinkSignIn: async () => ({ ok: false, error: 'Firebase provider not mounted.' }),
  googleAccessToken: null,
  hasGoogleSheetsAccess: false,
  connectGoogleSheets: async () => ({ ok: false, error: 'Firebase provider not mounted.' }),
  clearGoogleAccessToken: () => {},
  signOutFirebase: async () => {},
  refreshPortalUser: async () => null,
  publicAppsSyncNotice: null,
  writeSyncNotice: null,
  dismissWriteSyncNotice: () => {},
  hasLiveRegistrationsSync: false,
});

export function useFirebaseAuth() {
  return useContext(FirebaseAuthContext);
}

const ZET_ROLES = new Set<UserRole>(['zet_couple', 'zet_priest']);
const FINANCIAL_REPORT_ROLES = new Set<UserRole>([
  'zet_couple',
  'zet_priest',
  'pillar_structure',
  'pillar_structure_finance',
  'pillar_weekend',
]);
const TREASURY_ROLES = new Set<UserRole>([
  'zet_couple',
  'zet_priest',
  'pillar_structure',
  'pillar_structure_finance',
]);

export function FirebaseProvider({ children }: { children: ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [portalUser, setPortalUser] = useState<PortalUserRecord | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [defaultEntryMode, setDefaultEntryModeState] = useState<DefaultEntryMode>(() =>
    readLocalEntryMode()
  );
  const [dqMode, setDqModeState] = useState<DqMode>(() => readLocalDqMode());
  const [dqJourneyDay, setDqJourneyDayState] = useState<number>(() => readLocalDqJourneyDay());
  // Strictly in-memory Google OAuth access token for Google Sheets API (NEVER stored in localStorage/sessionStorage)
  const [googleAccessToken, setGoogleAccessToken] = useState<string | null>(null);
  const [publicAppsSyncNotice, setPublicAppsSyncNotice] = useState<string | null>(null);
  const [writeSyncNotice, setWriteSyncNotice] = useState<string | null>(null);
  const [hasLiveRegistrationsSync, setHasLiveRegistrationsSync] = useState(false);

  const isApplyingRemoteRef = useRef(false);
  const prevSnapshotsRef = useRef<{
    profiles: Map<string, string>;
    weekends: Map<string, string>;
    financialReports: Map<string, string>;
    ledgerEntries: Map<string, string>;
    loveCircles: Map<string, string>;
    communityEvents: Map<string, string>;
    prayerVigilSlots: Map<string, string>;
    feeSummaries: Map<string, string>;
  }>({
    profiles: new Map(),
    weekends: new Map(),
    financialReports: new Map(),
    ledgerEntries: new Map(),
    loveCircles: new Map(),
    communityEvents: new Map(),
    prayerVigilSlots: new Map(),
    feeSummaries: new Map(),
  });

  // 1. Validate Firestore connectivity on initial boot
  useEffect(() => {
    void testConnection();
  }, []);

  // 2. Track Firebase Auth state & attach role-scoped real-time Firestore listeners
  useEffect(() => {
    let active = true;
    const unsubscribes: Unsubscribe[] = [];
    let storeUnsub: (() => void) | null = null;
    let syncTimer: ReturnType<typeof setTimeout> | null = null;

    const cleanupListeners = () => {
      while (unsubscribes.length > 0) {
        const fn = unsubscribes.pop();
        if (fn) fn();
      }
      if (storeUnsub) {
        storeUnsub();
        storeUnsub = null;
      }
      if (syncTimer) {
        clearTimeout(syncTimer);
        syncTimer = null;
      }
    };

    const seedBaselinesFromStore = () => {
      const s = useCommunioStore.getState();
      prevSnapshotsRef.current = {
        profiles: new Map(s.communityProfiles.map((p) => [p.id, JSON.stringify(p)])),
        weekends: new Map(s.weekends.map((w) => [w.id, JSON.stringify(w)])),
        financialReports: new Map(
          s.weekendFinancialReports.map((r) => [r.id, JSON.stringify(r)])
        ),
        ledgerEntries: new Map(s.ledgerEntries.map((l) => [l.id, JSON.stringify(l)])),
        loveCircles: new Map(s.loveCircles.map((c) => [c.id, JSON.stringify(c)])),
        communityEvents: new Map(s.communityEvents.map((e) => [e.id, JSON.stringify(e)])),
        prayerVigilSlots: new Map(s.prayerVigilSlots.map((p) => [p.id, JSON.stringify(p)])),
        feeSummaries: new Map(
          Object.entries(s.weekendFeeHandoffSummaries ?? {}).map(([id, sum]) => [
            id,
            JSON.stringify(sum),
          ])
        ),
      };
    };

    const unsubAuth = onAuthStateChanged(auth, async (user) => {
      cleanupListeners();
      if (!active) return;

      setFirebaseUser(user);

      if (!user || !user.emailVerified) {
        if (!user) {
          setGoogleAccessToken(null);
        }
        setPortalUser(null);
        setPublicAppsSyncNotice(null);
        setHasLiveRegistrationsSync(false);
        setAuthReady(true);
        return;
      }

      try {
        const emailLower = (user.email ?? '').trim().toLowerCase();
        const store = useCommunioStore.getState();

        const ensurePromise = ensurePortalUserRecord(user);
        const raced = await raceWithTimeout(ensurePromise, 8000);
        if (!active) return;

        let record: PortalUserRecord;
        if (raced.status === 'resolved') {
          record = raced.value;
        } else {
          record = buildFallbackPortalUserRecord(user, emailLower, store);
          if (raced.status === 'timed_out') {
            // Hydrate real Firestore record seamlessly once the cold connection settles
            void ensurePromise
              .then((lateRecord) => {
                if (!active || auth.currentUser?.uid !== user.uid) return;
                setPortalUser(lateRecord);
                if (lateRecord.defaultEntryMode) {
                  writeLocalEntryMode(lateRecord.defaultEntryMode);
                  setDefaultEntryModeState(lateRecord.defaultEntryMode);
                }
                if (lateRecord.dqMode) {
                  writeLocalDqMode(lateRecord.dqMode);
                  setDqModeState(lateRecord.dqMode);
                }
                if (lateRecord.dqJourneyDay) {
                  writeLocalDqJourneyDay(lateRecord.dqJourneyDay);
                  setDqJourneyDayState(lateRecord.dqJourneyDay);
                }
                isApplyingRemoteRef.current = true;
                try {
                  useCommunioStore.getState().setAuthenticatedSession({
                    email: lateRecord.email,
                    role: lateRecord.role,
                    profileId: lateRecord.profileId || null,
                  });
                } finally {
                  isApplyingRemoteRef.current = false;
                }
              })
              .catch(() => {
                // Fallback session remains active while offline
              });
          }
        }
        if (!active) return;

        setPortalUser(record);
        if (record.defaultEntryMode) {
          writeLocalEntryMode(record.defaultEntryMode);
          setDefaultEntryModeState(record.defaultEntryMode);
        } else {
          setDefaultEntryModeState(readLocalEntryMode());
        }
        if (record.dqMode) {
          writeLocalDqMode(record.dqMode);
          setDqModeState(record.dqMode);
        }
        if (record.dqJourneyDay) {
          writeLocalDqJourneyDay(record.dqJourneyDay);
          setDqJourneyDayState(record.dqJourneyDay);
        }

        // Reflect verified Firebase Auth session in the portal store BEFORE marking authReady
        isApplyingRemoteRef.current = true;
        try {
          store.setAuthenticatedSession({
            email: record.email,
            role: record.role,
            profileId: record.profileId || null,
          });
        } finally {
          isApplyingRemoteRef.current = false;
        }
        setAuthReady(true);

        const isBootstrappedZet = isBootstrappedMasterZetEmail(emailLower);
        const isZet = ZET_ROLES.has(record.role) || isBootstrappedZet;
        const isContinuity = isZet || record.role === 'pillar_community';
        const isWeekend = isZet || record.role === 'pillar_weekend';
        const canSeeFinancialReports = FINANCIAL_REPORT_ROLES.has(record.role) || isBootstrappedZet;
        const canSeeTreasury = TREASURY_ROLES.has(record.role) || isBootstrappedZet;

        seedBaselinesFromStore();

        // A. Community Profiles (non-PII directory; ZET & Continuity receive pending_review registrations too)
        const profilesPath = 'communityProfiles';
        const profilesQuery =
          isZet || isContinuity
            ? collection(db, profilesPath)
            : query(collection(db, profilesPath), where('approvalStatus', '==', 'approved'));

        unsubscribes.push(
          onSnapshot(
            profilesQuery,
            (snap) => {
              if (snap.empty) return;
              isApplyingRemoteRef.current = true;
              try {
                useCommunioStore.setState((prev) => {
                  const byId = new Map(prev.communityProfiles.map((p) => [p.id, p]));
                  for (const d of snap.docs) {
                    const data = d.data();
                    const existing = byId.get(d.id);
                    const rawClaimedAt = data.claimedAt;
                    const claimedAtIso =
                      rawClaimedAt &&
                      typeof rawClaimedAt === 'object' &&
                      'toDate' in rawClaimedAt &&
                      typeof (rawClaimedAt as { toDate: () => Date }).toDate === 'function'
                        ? (rawClaimedAt as { toDate: () => Date }).toDate().toISOString()
                        : typeof rawClaimedAt === 'string'
                          ? rawClaimedAt
                          : rawClaimedAt === null
                            ? null
                            : existing?.claimedAt;
                    const claimedByUid =
                      typeof data.claimedByUid === 'string'
                        ? data.claimedByUid
                        : data.claimedByUid === null
                          ? null
                          : existing?.claimedByUid;

                    const merged: CommunityProfile = {
                      ...(existing ?? {
                        id: d.id,
                        entityType: data.entityType === 'clergy_religious' ? 'clergy_religious' : 'couple',
                        displayName: String(data.displayName ?? ''),
                        homeParish: String(data.homeParish ?? ''),
                        memberStatus: 'active',
                        isClaimed: Boolean(data.isClaimed),
                        consentGiven: true,
                        directoryOptIn: data.directoryOptIn !== false,
                        mediaOptIn: true,
                        updatedAt: new Date().toISOString().slice(0, 10),
                      }),
                      displayName: String(data.displayName ?? existing?.displayName ?? ''),
                      homeParish: String(data.homeParish ?? existing?.homeParish ?? ''),
                      batchNumber:
                        typeof data.batchNumber === 'number'
                          ? data.batchNumber
                          : existing?.batchNumber,
                      loveCircleId:
                        typeof data.loveCircleId === 'string'
                          ? data.loveCircleId
                          : existing?.loveCircleId,
                      approvalStatus:
                        (data.approvalStatus as CommunityProfile['approvalStatus']) ??
                        existing?.approvalStatus,
                      isClaimed: Boolean(data.isClaimed ?? existing?.isClaimed),
                      claimedByUid,
                      claimedAt: claimedAtIso,
                      directoryOptIn: data.directoryOptIn !== false,
                    };
                    byId.set(d.id, merged);
                  }
                  const updatedList = Array.from(byId.values());
                  prevSnapshotsRef.current.profiles = new Map(
                    updatedList.map((p) => [p.id, JSON.stringify(p)])
                  );
                  return { communityProfiles: updatedList };
                });
              } finally {
                isApplyingRemoteRef.current = false;
              }
            },
            (error) => handleFirestoreError(error, OperationType.LIST, profilesPath)
          )
        );

        // B. Own isolated PII document (/communityProfiles/{profileId}/private/details)
        if (record.profileId) {
          const safeProfId = sanitizeFirestoreId(record.profileId, 'cp');
          getDoc(doc(db, 'communityProfiles', safeProfId, 'private', 'details'))
            .then((piiSnap) => {
              if (!active || !piiSnap.exists()) return;
              const pii = piiSnap.data();
              isApplyingRemoteRef.current = true;
              try {
                useCommunioStore.setState((prev) => ({
                  communityProfiles: prev.communityProfiles.map((p) => {
                    if (p.id !== safeProfId) return p;
                    const userProvidedPhone = pii.userProvidedPhone === true;
                    const userProvidedAddress = pii.userProvidedAddress === true;
                    return {
                      ...p,
                      husbandEmail: (pii.husbandEmail as string) ?? p.husbandEmail,
                      wifeEmail: (pii.wifeEmail as string) ?? p.wifeEmail,
                      clergyEmail: (pii.clergyEmail as string) ?? p.clergyEmail,
                      husbandPhone: userProvidedPhone
                        ? ((pii.husbandPhone as string) ?? (pii.phone as string) ?? undefined)
                        : undefined,
                      wifePhone: userProvidedPhone ? ((pii.wifePhone as string) ?? undefined) : undefined,
                      clergyPhone: userProvidedPhone
                        ? ((pii.clergyPhone as string) ?? undefined)
                        : undefined,
                      homeAddress: userProvidedAddress
                        ? ((pii.homeAddress as string) ?? undefined)
                        : undefined,
                      userProvidedPhone,
                      userProvidedAddress,
                      phoneConsentTimestamp:
                        typeof pii.phoneConsentTimestamp === 'string'
                          ? pii.phoneConsentTimestamp
                          : undefined,
                      addressConsentTimestamp:
                        typeof pii.addressConsentTimestamp === 'string'
                          ? pii.addressConsentTimestamp
                          : undefined,
                      retainPhonePostWeekend:
                        typeof pii.retainPhonePostWeekend === 'boolean'
                          ? pii.retainPhonePostWeekend
                          : p.retainPhonePostWeekend,
                      dietaryRestrictions:
                        (pii.dietaryRestrictions as string) ?? p.dietaryRestrictions,
                      medicalMobilityNotes:
                        (pii.medicalMobilityNotes as string) ?? p.medicalMobilityNotes,
                      emergencyContactName:
                        (pii.emergencyContactName as string) ?? p.emergencyContactName,
                      memorialNotes: (pii.memorialNotes as string) ?? p.memorialNotes,
                    };
                  }),
                }));
              } finally {
                isApplyingRemoteRef.current = false;
              }
            })
            .catch(() => {
              // Private sub-doc may not exist yet for unseeded profiles
            });
        }

        // C. Weekends
        const weekendsPath = 'weekends';
        const weekendsQuery = isBootstrappedZet
          ? collection(db, weekendsPath)
          : query(collection(db, weekendsPath), where('visibility', '==', 'community'));

        unsubscribes.push(
          onSnapshot(
            weekendsQuery,
            (snap) => {
              if (snap.empty) return;
              isApplyingRemoteRef.current = true;
              try {
                useCommunioStore.setState((prev) => {
                  const byId = new Map(prev.weekends.map((w) => [w.id, w]));
                  for (const d of snap.docs) {
                    const data = d.data();
                    const existing = byId.get(d.id);
                    if (existing) {
                      byId.set(d.id, {
                        ...existing,
                        title: String(data.title ?? existing.title ?? ''),
                        formatMode:
                          (data.formatMode as WeekendBatch['formatMode']) ?? existing.formatMode,
                        venueName: String(data.venueName ?? existing.venueName),
                        venueAddress: String(data.venueAddress ?? existing.venueAddress),
                        venueMapsUrl:
                          typeof data.venueMapsUrl === 'string'
                            ? data.venueMapsUrl
                            : existing.venueMapsUrl,
                        startDate: String(data.startDate ?? existing.startDate),
                        endDate: String(data.endDate ?? existing.endDate),
                        presentingCouple1:
                          typeof data.presentingCouple1 === 'string'
                            ? data.presentingCouple1
                            : existing.presentingCouple1,
                        presentingCouple2:
                          typeof data.presentingCouple2 === 'string'
                            ? data.presentingCouple2
                            : existing.presentingCouple2,
                        presentingCouple3:
                          typeof data.presentingCouple3 === 'string'
                            ? data.presentingCouple3
                            : existing.presentingCouple3,
                        presentingPriest:
                          typeof data.presentingPriest === 'string'
                            ? data.presentingPriest
                            : existing.presentingPriest,
                        adminCouple:
                          typeof data.adminCouple === 'string'
                            ? data.adminCouple
                            : existing.adminCouple,
                        pillar2Synced:
                          typeof data.pillar2Synced === 'boolean'
                            ? data.pillar2Synced
                            : existing.pillar2Synced,
                        salubongEnrichmentBy:
                          typeof data.salubongEnrichmentBy === 'string'
                            ? data.salubongEnrichmentBy
                            : existing.salubongEnrichmentBy,
                        sundayTakeReportStatus:
                          data.sundayTakeReportStatus === 'submitted_to_finance' ||
                          data.sundayTakeReportStatus === 'pending'
                            ? data.sundayTakeReportStatus
                            : existing.sundayTakeReportStatus,
                        operationalFinance:
                          data.operationalFinance && typeof data.operationalFinance === 'object'
                            ? (data.operationalFinance as WeekendBatch['operationalFinance'])
                            : existing.operationalFinance,
                      });
                    }
                  }
                  const updated = Array.from(byId.values());
                  prevSnapshotsRef.current.weekends = new Map(
                    updated.map((w) => [w.id, JSON.stringify(w)])
                  );
                  return { weekends: updated };
                });
              } finally {
                isApplyingRemoteRef.current = false;
              }
            },
            (error) => handleFirestoreError(error, OperationType.LIST, weekendsPath)
          )
        );

        // D. Love Circles
        const circlesPath = 'loveCircles';
        const circlesQuery = isBootstrappedZet
          ? collection(db, circlesPath)
          : query(collection(db, circlesPath), where('isActive', '==', true));

        unsubscribes.push(
          onSnapshot(
            circlesQuery,
            (snap) => {
              if (snap.empty) return;
              isApplyingRemoteRef.current = true;
              try {
                useCommunioStore.setState((prev) => {
                  const byId = new Map(prev.loveCircles.map((c) => [c.id, c]));
                  for (const d of snap.docs) {
                    const data = d.data();
                    const existing = byId.get(d.id);
                    if (existing) {
                      byId.set(d.id, {
                        ...existing,
                        name: String(data.name ?? existing.name),
                        parishCluster: String(data.parishCluster ?? existing.parishCluster),
                        leaderCouple: String(data.leaderCouple ?? existing.leaderCouple),
                        meetingCadence: String(data.meetingCadence ?? existing.meetingCadence),
                        currentLcdjTopic: String(data.currentLcdjTopic ?? existing.currentLcdjTopic),
                      });
                    }
                  }
                  const updated = Array.from(byId.values());
                  prevSnapshotsRef.current.loveCircles = new Map(
                    updated.map((c) => [c.id, JSON.stringify(c)])
                  );
                  return { loveCircles: updated };
                });
              } finally {
                isApplyingRemoteRef.current = false;
              }
            },
            (error) => handleFirestoreError(error, OperationType.LIST, circlesPath)
          )
        );

        // E. Confidential Weekend Financial Reports (Authorized Roles Only)
        if (canSeeFinancialReports) {
          const finPath = 'weekendFinancialReports';
          const finQuery = isBootstrappedZet
            ? collection(db, finPath)
            : query(
                collection(db, finPath),
                where('authorizedUids', 'array-contains', user.uid)
              );

          unsubscribes.push(
            onSnapshot(
              finQuery,
              (snap) => {
                if (snap.empty) return;
                isApplyingRemoteRef.current = true;
                try {
                  useCommunioStore.setState((prev) => {
                    const byId = new Map(prev.weekendFinancialReports.map((r) => [r.id, r]));
                    for (const d of snap.docs) {
                      const data = d.data();
                      if (data.reportPayload && typeof data.reportPayload === 'object') {
                        byId.set(d.id, data.reportPayload as WeekendFinancialReport);
                      }
                    }
                    const updated = Array.from(byId.values());
                    prevSnapshotsRef.current.financialReports = new Map(
                      updated.map((r) => [r.id, JSON.stringify(r)])
                    );
                    return { weekendFinancialReports: updated };
                  });
                } finally {
                  isApplyingRemoteRef.current = false;
                }
              },
              (error) => handleFirestoreError(error, OperationType.LIST, finPath)
            )
          );
        }

        // F. Confidential Treasury Ledger (ZET & Structure Finance Only)
        if (canSeeTreasury) {
          const ledgerPath = 'treasuryLedger';
          const ledgerQuery = isBootstrappedZet
            ? collection(db, ledgerPath)
            : query(
                collection(db, ledgerPath),
                where('authorizedUids', 'array-contains', user.uid)
              );

          unsubscribes.push(
            onSnapshot(
              ledgerQuery,
              (snap) => {
                if (snap.empty) return;
                isApplyingRemoteRef.current = true;
                try {
                  useCommunioStore.setState((prev) => {
                    const byId = new Map(prev.ledgerEntries.map((l) => [l.id, l]));
                    const validCategories = new Set<WeekendLedgerEntry['category']>([
                      'pillar_1_weekend',
                      'pillar_2_formation',
                      'pillar_3_community',
                      'pillar_4_admin',
                      'interdependence',
                      'talk_12_sponsorship',
                      'approved_fundraising',
                      'candidate_fees',
                      'love_offering',
                      'hotel_venue',
                      'supplies',
                      'liturgy',
                      'misc',
                    ]);
                    const validMethods = new Set(['cash', 'gcash', 'bank_transfer', 'check', 'other']);
                    for (const d of snap.docs) {
                      const data = d.data();
                      const existing = byId.get(d.id);
                      const rawCategory = String(data.category ?? existing?.category ?? 'pillar_4_admin') as WeekendLedgerEntry['category'];
                      const safeCategory: WeekendLedgerEntry['category'] = validCategories.has(rawCategory)
                        ? rawCategory
                        : existing?.category ?? 'pillar_4_admin';
                      const rawMethod = String(data.paymentMethod ?? existing?.paymentMethod ?? 'cash');
                      const safeMethod = (validMethods.has(rawMethod) ? rawMethod : 'cash') as NonNullable<
                        WeekendLedgerEntry['paymentMethod']
                      >;
                      const remotePaths = Array.isArray(data.attachmentPaths)
                        ? (data.attachmentPaths as unknown[]).filter((p): p is string => typeof p === 'string' && p.length > 0)
                        : [];
                      const mergedAttachments =
                        existing?.attachments && existing.attachments.length >= remotePaths.length
                          ? existing.attachments
                          : remotePaths.map((p, idx) => {
                              const matched = existing?.attachments?.find((a) => a.path === p);
                              if (matched) return matched;
                              const ext = p.split('.').pop()?.toLowerCase();
                              const mimeType =
                                ext === 'pdf'
                                  ? 'application/pdf'
                                  : ext === 'png'
                                    ? 'image/png'
                                    : ext === 'webp'
                                      ? 'image/webp'
                                      : 'image/jpeg';
                              return {
                                id: `att-${d.id}-${idx}`,
                                path: p,
                                fileName: p.split('/').pop() || `receipt-${idx + 1}`,
                                mimeType,
                                uploadedAt: String(data.entryDate ?? new Date().toISOString().slice(0, 10)),
                                uploadedByName: 'Finance Couple',
                              } as const;
                            });

                      const remotePurgedSummary =
                        typeof data.proofPurgedSummary === 'string' && data.proofPurgedSummary.trim().length > 0
                          ? data.proofPurgedSummary.trim()
                          : null;

                      byId.set(d.id, {
                        id: d.id,
                        weekendId: typeof data.weekendId === 'string' ? data.weekendId : existing?.weekendId ?? '',
                        entryType: data.entryType === 'outflow' ? 'expense' : 'income',
                        category: safeCategory,
                        description: String(data.description ?? existing?.description ?? 'Treasury Entry'),
                        amount: Number(data.amount ?? existing?.amount ?? 0),
                        recordedAt: String(data.entryDate ?? existing?.recordedAt ?? new Date().toISOString().slice(0, 10)),
                        paymentMethod: safeMethod,
                        referenceNumber: typeof data.referenceNumber === 'string' ? data.referenceNumber : existing?.referenceNumber,
                        fundraisingApprovalRef:
                          typeof data.fundraisingApprovalRef === 'string'
                            ? data.fundraisingApprovalRef
                            : existing?.fundraisingApprovalRef,
                        notes: typeof data.notes === 'string' ? data.notes : existing?.notes,
                        status: data.status === 'voided' ? 'voided' : 'active',
                        voidReason: typeof data.voidReason === 'string' ? data.voidReason : existing?.voidReason,
                        voidedAt: existing?.voidedAt,
                        voidedByName: existing?.voidedByName,
                        proofPurged:
                          existing?.proofPurged ??
                          (remotePurgedSummary
                            ? {
                                purgedAt: String(data.entryDate ?? new Date().toISOString().slice(0, 10)),
                                purgedByName: 'Finance / ZET',
                                purgedByRole: 'Finance & ZET',
                                purgedCount: 1,
                                reason: remotePurgedSummary,
                              }
                            : undefined),
                        attachments: remotePurgedSummary
                          ? []
                          : mergedAttachments.length > 0
                            ? [...mergedAttachments]
                            : existing?.attachments,
                      });
                    }
                    const updated = Array.from(byId.values());
                    prevSnapshotsRef.current.ledgerEntries = new Map(
                      updated.map((l) => [l.id, JSON.stringify(l)])
                    );
                    return { ledgerEntries: updated };
                  });
                } finally {
                  isApplyingRemoteRef.current = false;
                }
              },
              (error) => handleFirestoreError(error, OperationType.LIST, ledgerPath)
            )
          );
        }

        // F2. Live Weekend Registrations (/weekends/{id}/registrations & /publicWeekendApplications) + Tombstone Suppression
        // SEC-1 (R.A. 10173): Full registration documents (phone, dietary, medical, emergency, assistance)
        // are readable strictly by Pillar 1 (`pillar_weekend`) and ZET (`isWeekend`).
        const canReadWeekendRegistrations = isWeekend;
        const canReadZeroPiiFeeSummary =
          isWeekend ||
          record.role === 'pillar_structure_finance' ||
          record.role === 'pillar_structure';

        if (isWeekend) {
          setPublicAppsSyncNotice(null);

          unsubscribes.push(
            subscribeDeletedRegistrationTombstones((remoteTombstoneKeys) => {
              if (!active) return;
              isApplyingRemoteRef.current = true;
              try {
                useCommunioStore.setState((prev) => {
                  const nextTombstones = Array.from(new Set(remoteTombstoneKeys));
                  const merged = mergeLiveCandidatesIntoStore(prev.candidates, [], prev.weekends, {
                    stripUpcomingSeeds: true,
                    tombstoneKeys: nextTombstones,
                  });
                  return {
                    deletedRegistrationTombstones: nextTombstones,
                    candidates: merged.candidates,
                  };
                });
              } finally {
                isApplyingRemoteRef.current = false;
              }
            })
          );

          unsubscribes.push(
            subscribePublicWeekendApplications(
              null,
              (apps) => {
                if (!active) return;
                setPublicAppsSyncNotice(null);
                setHasLiveRegistrationsSync(true);
                const liveCandidates = apps.map((app) => mapPublicApplicationToCandidate(app));
                isApplyingRemoteRef.current = true;
                try {
                  useCommunioStore.setState((prev) => {
                    const merged = mergeLiveCandidatesIntoStore(
                      prev.candidates,
                      liveCandidates,
                      prev.weekends,
                      {
                        stripUpcomingSeeds: true,
                        tombstoneKeys: prev.deletedRegistrationTombstones,
                      }
                    );
                    return { candidates: merged.candidates };
                  });
                } finally {
                  isApplyingRemoteRef.current = false;
                }
              },
              (err) => {
                if (!active) return;
                const code = String(err.code || '').toLowerCase();
                if (code.includes('permission-denied')) {
                  setPublicAppsSyncNotice(
                    'Live Firestore registrations require a verified Pillar 1 or ZET Firebase account (Role Switcher previews do not bypass Firestore rules).'
                  );
                } else {
                  setPublicAppsSyncNotice(
                    `Live registrations listener paused (${err.message || 'retrying'}).`
                  );
                }
              }
            )
          );
        } else {
          setHasLiveRegistrationsSync(false);
          setPublicAppsSyncNotice(null);
        }

        // F3. Authoritative Coordinator Registrations (/weekends/{id}/registrations) — strictly Pillar 1 & ZET only
        if (canReadWeekendRegistrations) {
          const activeUpcomingWeekends = useCommunioStore
            .getState()
            .weekends.filter((w) => w.status !== 'completed');

          for (const wk of activeUpcomingWeekends) {
            unsubscribes.push(
              subscribeWeekendRegistrations(
                wk.id,
                (regs) => {
                  if (!active) return;
                  setHasLiveRegistrationsSync(true);
                  const authoritativeCandidates = regs.map((reg) =>
                    mapWeekendRegistrationToCandidate(reg)
                  );
                  isApplyingRemoteRef.current = true;
                  try {
                    useCommunioStore.setState((prev) => {
                      const merged = mergeLiveCandidatesIntoStore(
                        prev.candidates,
                        authoritativeCandidates,
                        prev.weekends,
                        {
                          stripUpcomingSeeds: true,
                          authoritative: true,
                          tombstoneKeys: prev.deletedRegistrationTombstones,
                        }
                      );
                      return { candidates: merged.candidates };
                    });
                  } finally {
                    isApplyingRemoteRef.current = false;
                  }
                },
                (err) => {
                  if (!active) return;
                  const code = String(err.code || '').toLowerCase();
                  if (!code.includes('permission-denied')) {
                    console.warn(
                      `Weekend registrations listener (${wk.id}) paused:`,
                      err.message
                    );
                  }
                }
              )
            );
          }
        }

        // F3b. Zero-PII Aggregate Fee Summary (/weekends/{id}/feeSummary/current) — Finance, Pillar 1 & ZET
        if (canReadZeroPiiFeeSummary) {
          const activeUpcomingWeekends = useCommunioStore
            .getState()
            .weekends.filter((w) => w.status !== 'completed');
          for (const wk of activeUpcomingWeekends) {
            unsubscribes.push(
              subscribeWeekendFeeSummary(wk.id, (summary) => {
                if (!active) return;
                isApplyingRemoteRef.current = true;
                try {
                  useCommunioStore.getState().upsertWeekendFeeHandoffSummary(summary);
                } finally {
                  isApplyingRemoteRef.current = false;
                }
              })
            );
          }
        }

        // F4. Pillar 4 Structure Collections (Audit Logs & Financial Handoffs) — Pillar 4 & ZET
        const canSeeStructure =
          isZet ||
          record.role === 'pillar_structure' ||
          record.role === 'pillar_structure_secretariat' ||
          record.role === 'pillar_structure_finance' ||
          record.role === 'pillar_structure_governance';

        if (canSeeStructure) {
          unsubscribes.push(
            subscribePillar4Collections({
              canSeeFinance: canSeeTreasury,
              canSeeStructure,
              onAuditLogs: (remoteLogs) => {
                if (!active || remoteLogs.length === 0) return;
                isApplyingRemoteRef.current = true;
                try {
                  useCommunioStore.setState((prev) => {
                    const byId = new Map(prev.auditLogs.map((l) => [l.id, l]));
                    for (const entry of remoteLogs) {
                      byId.set(entry.id, entry);
                    }
                    return {
                      auditLogs: Array.from(byId.values()).sort(
                        (a, b) => a.sequence_num - b.sequence_num
                      ),
                    };
                  });
                } finally {
                  isApplyingRemoteRef.current = false;
                }
              },
            })
          );
        }

        // G. Debounced per-document diff writer for local edits -> Firestore
        // Commits cache snapshot ONLY AFTER await sync*ToFirestore(...) succeeds so failed writes remain retryable.
        const commitSyncedDoc = async (
          cache: Map<string, string>,
          id: string,
          serialized: string,
          collectionLabel: string,
          writeFn: () => Promise<void>
        ) => {
          try {
            await writeFn();
            cache.set(id, serialized);
          } catch (err) {
            const code = String((err as { code?: string })?.code ?? '').toLowerCase();
            const message = err instanceof Error ? err.message : String(err);
            console.warn(
              `[FirebaseProvider] Sync failed for ${collectionLabel} (${code || 'error'}):`,
              message
            );
            if (
              code.includes('permission-denied') ||
              message.toLowerCase().includes('permission-denied') ||
              message.toLowerCase().includes('missing or insufficient permissions')
            ) {
              setWriteSyncNotice(
                `Cloud sync blocked for ${collectionLabel} (permission denied). Role Switcher previews do not bypass Firestore rules — sign in with an authorized account to persist changes.`
              );
            }
          }
        };

        storeUnsub = useCommunioStore.subscribe(() => {
          if (isApplyingRemoteRef.current) return;
          if (syncTimer) clearTimeout(syncTimer);
          syncTimer = setTimeout(async () => {
            const state = useCommunioStore.getState();
            const prev = prevSnapshotsRef.current;

            // 1. Sync changed profiles (own profile, or any profile if ZET/Continuity)
            for (const p of state.communityProfiles) {
              const serialized = JSON.stringify(p);
              if (prev.profiles.get(p.id) !== serialized) {
                const isOwn = p.id === record.profileId;
                if (isOwn || isContinuity) {
                  await commitSyncedDoc(prev.profiles, p.id, serialized, 'communityProfiles', () =>
                    syncProfileToFirestore(p, user.uid, {
                      isZetOrContinuity: isContinuity,
                      isZet,
                      ownerUid: isOwn ? user.uid : undefined,
                    })
                  );
                }
              }
            }

            // 2. Sync changed weekends & zero-PII fee summaries (ZET / Weekend Pillar)
            if (isWeekend) {
              for (const w of state.weekends) {
                const serialized = JSON.stringify(w);
                if (prev.weekends.get(w.id) !== serialized) {
                  await commitSyncedDoc(prev.weekends, w.id, serialized, 'weekends', () =>
                    syncWeekendToFirestore(w as WeekendBatch, user.uid)
                  );
                }
              }
              for (const summary of Object.values(state.weekendFeeHandoffSummaries ?? {})) {
                if (!summary?.weekendId) continue;
                const serialized = JSON.stringify(summary);
                if (prev.feeSummaries.get(summary.weekendId) !== serialized) {
                  await commitSyncedDoc(
                    prev.feeSummaries,
                    summary.weekendId,
                    serialized,
                    'feeSummary',
                    () => saveWeekendFeeSummaryToFirestore(summary, user.uid)
                  );
                }
              }
            }

            // 3. Sync changed financial reports (Authorized officers)
            if (canSeeFinancialReports) {
              for (const r of state.weekendFinancialReports) {
                const serialized = JSON.stringify(r);
                if (prev.financialReports.get(r.id) !== serialized) {
                  await commitSyncedDoc(
                    prev.financialReports,
                    r.id,
                    serialized,
                    'weekendFinancialReports',
                    async () => {
                      // Ensure parent weekend doc exists first (Master Consistency Invariant)
                      const parentWknd = state.weekends.find((w) => w.id === r.weekendId);
                      if (parentWknd && isWeekend) {
                        await syncWeekendToFirestore(parentWknd, user.uid);
                      }
                      await syncFinancialReportToFirestore(r, user.uid, [user.uid]);
                    }
                  );
                }
              }
            }

            // 4. Sync changed treasury ledger entries (ZET / Structure)
            if (canSeeTreasury) {
              for (const l of state.ledgerEntries) {
                const serialized = JSON.stringify(l);
                if (prev.ledgerEntries.get(l.id) !== serialized) {
                  await commitSyncedDoc(
                    prev.ledgerEntries,
                    l.id,
                    serialized,
                    'ledgerEntries',
                    () => syncLedgerEntryToFirestore(l as WeekendLedgerEntry, user.uid, [user.uid])
                  );
                }
              }
            }

            // 5. Sync changed Love Circles (ZET / Continuity)
            if (isContinuity) {
              for (const c of state.loveCircles) {
                const serialized = JSON.stringify(c);
                if (prev.loveCircles.get(c.id) !== serialized) {
                  await commitSyncedDoc(prev.loveCircles, c.id, serialized, 'loveCircles', () =>
                    syncLoveCircleToFirestore(c as LoveCircle)
                  );
                }
              }
            }

            // 6. Sync changed Community Events (ZET / Continuity / Weekend)
            if (isContinuity || isWeekend) {
              for (const e of state.communityEvents) {
                const serialized = JSON.stringify(e);
                if (prev.communityEvents.get(e.id) !== serialized) {
                  await commitSyncedDoc(
                    prev.communityEvents,
                    e.id,
                    serialized,
                    'communityEvents',
                    () => syncCommunityEventToFirestore(e as CommunityEvent, user.uid)
                  );
                }
              }
            }

            // 7. Sync changed Prayer Vigil sign-ups (any verified user)
            for (const slot of state.prayerVigilSlots) {
              const serialized = JSON.stringify(slot);
              if (prev.prayerVigilSlots.get(slot.id) !== serialized) {
                await commitSyncedDoc(
                  prev.prayerVigilSlots,
                  slot.id,
                  serialized,
                  'prayerVigilSlots',
                  () => syncPrayerVigilSlotToFirestore(slot as PrayerVigilSlot, user.uid)
                );
              }
            }
          }, 900);
        });
      } catch (err) {
        console.error('Firebase auth sync error:', err);
        setAuthReady(true);
      }
    });

    return () => {
      active = false;
      cleanupListeners();
      unsubAuth();
    };
  }, []);

  const finalizeVerifiedFirebaseUser = useCallback(async (user: User) => {
    const store = useCommunioStore.getState();
    const emailLower = (user.email ?? '').trim().toLowerCase();
    const ensurePromise = ensurePortalUserRecord(user);
    const raced = await raceWithTimeout(ensurePromise, 6000);
    let record: PortalUserRecord;
    if (raced.status === 'resolved') {
      record = raced.value;
    } else {
      record = buildFallbackPortalUserRecord(user, emailLower, store);
      if (raced.status === 'timed_out') {
        void ensurePromise
          .then((lateRecord) => {
            if (auth.currentUser?.uid !== user.uid) return;
            setPortalUser(lateRecord);
            if (lateRecord.defaultEntryMode) {
              writeLocalEntryMode(lateRecord.defaultEntryMode);
              setDefaultEntryModeState(lateRecord.defaultEntryMode);
            }
            if (lateRecord.dqMode) {
              writeLocalDqMode(lateRecord.dqMode);
              setDqModeState(lateRecord.dqMode);
            }
            if (lateRecord.dqJourneyDay) {
              writeLocalDqJourneyDay(lateRecord.dqJourneyDay);
              setDqJourneyDayState(lateRecord.dqJourneyDay);
            }
            useCommunioStore.getState().setAuthenticatedSession({
              email: lateRecord.email,
              role: lateRecord.role,
              profileId: lateRecord.profileId || null,
            });
          })
          .catch(() => {
            // Fallback session remains active while offline
          });
      }
    }
    setFirebaseUser(user);
    setPortalUser(record);
    const effectiveMode = record.defaultEntryMode ?? readLocalEntryMode();
    if (record.defaultEntryMode) {
      writeLocalEntryMode(record.defaultEntryMode);
    }
    setDefaultEntryModeState(effectiveMode);
    store.setAuthenticatedSession({
      email: record.email,
      role: record.role,
      profileId: record.profileId || null,
    });
    setAuthReady(true);
    return { ok: true as const, role: record.role, defaultEntryMode: effectiveMode };
  }, []);

  const resumeExistingSession = useCallback(async () => {
    const current = auth.currentUser;
    if (!current || !current.emailVerified) {
      return { ok: false, error: 'No verified session found. Please sign in below.' };
    }
    return finalizeVerifiedFirebaseUser(current);
  }, [finalizeVerifiedFirebaseUser]);

  const signInWithGoogle = useCallback(async () => {
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const user = cred.user;
      if (!user.emailVerified) {
        setGoogleAccessToken(null);
        await signOut(auth);
        return {
          ok: false,
          error: 'Please use a verified Google account email to access the WWME DOP Portal.',
        };
      }
      const oauthCred = GoogleAuthProvider.credentialFromResult(cred);
      if (oauthCred?.accessToken) {
        setGoogleAccessToken(oauthCred.accessToken);
      }
      return await finalizeVerifiedFirebaseUser(user);
    } catch (error) {
      const code =
        typeof error === 'object' && error !== null && 'code' in error
          ? String((error as { code?: unknown }).code)
          : '';
      if (
        code &&
        code !== 'auth/popup-closed-by-user' &&
        code !== 'auth/cancelled-popup-request' &&
        code !== 'auth/popup-blocked'
      ) {
        console.warn('Google sign-in handled:', code);
      }

      if (code === 'auth/popup-closed-by-user') {
        return {
          ok: false,
          errorCode: code,
          popupIssue: true,
          error:
            'The Google sign-in window closed before finishing. In embedded preview panels, browsers sometimes restrict popups—try opening the portal in a full browser tab or signing in with Email & Password below.',
        };
      }
      if (code === 'auth/popup-blocked' || code === 'auth/cancelled-popup-request') {
        return {
          ok: false,
          errorCode: code,
          popupIssue: true,
          error:
            'Your browser blocked the Google sign-in popup inside the preview panel. Allow popups for this site, open the portal in a full browser tab, or use Email & Password below.',
        };
      }
      if (code === 'auth/unauthorized-domain') {
        const host =
          typeof window !== 'undefined' ? window.location.hostname : 'this preview domain';
        return {
          ok: false,
          errorCode: code,
          popupIssue: true,
          error: `Google Sign-In is not yet authorized for "${host}" in Firebase Console (Authentication → Settings → Authorized domains). You can add this domain in Firebase Console or open the authorized portal URL.`,
        };
      }
      if (
        code === 'auth/operation-not-supported-in-this-environment' ||
        code === 'auth/web-storage-unsupported'
      ) {
        return {
          ok: false,
          errorCode: code,
          popupIssue: true,
          error:
            'This embedded preview frame has restricted browser storage for Google popups. Open the portal in a full browser tab to sign in with Google, or use Email & Password below.',
        };
      }
      if (code === 'auth/network-request-failed') {
        return {
          ok: false,
          errorCode: code,
          error: 'Network error while reaching Google Sign-In. Please check your connection and try again.',
        };
      }
      return {
        ok: false,
        errorCode: code || undefined,
        popupIssue: true,
        error: code
          ? `Unable to sign in with Google (${code}). If you are inside the side panel preview, try opening the portal in a new tab or using Email & Password.`
          : 'Unable to sign in with Google right now. If you are inside the side panel preview, try opening the portal in a new tab or using Email & Password.',
      };
    }
  }, [finalizeVerifiedFirebaseUser]);

  const sendEmailSignInLink = useCallback(
    async (email: string, continueUrl?: string) => {
      const cleanEmail = email.trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
        return {
          ok: false,
          error: 'Please enter a valid email address (for example, Yahoo, iCloud, Outlook, or Gmail).',
        };
      }

      const fallbackOrigin =
        typeof window !== 'undefined' ? `${window.location.origin}/login` : '';
      const actionCodeSettings: ActionCodeSettings = {
        url: continueUrl || fallbackOrigin,
        handleCodeInApp: true,
      };

      try {
        await sendSignInLinkToEmail(auth, cleanEmail, actionCodeSettings);
        if (typeof window !== 'undefined') {
          try {
            window.localStorage.setItem(EMAIL_LINK_STORAGE_KEY, cleanEmail);
          } catch {
            // Ignore restricted iframe storage errors
          }
        }
        return { ok: true };
      } catch (error) {
        const code =
          typeof error === 'object' && error !== null && 'code' in error
            ? String((error as { code?: unknown }).code)
            : '';
        if (code === 'auth/operation-not-allowed') {
          return {
            ok: false,
            error:
              'One-Tap Email Link sign-in is not turned on yet in Firebase Console (Authentication → Sign-in method → Email/Password → Email link). Please use Google Sign-In above or ask the ZET admin to enable Email Link sign-in.',
          };
        }
        if (code === 'auth/unauthorized-continue-uri' || code === 'auth/invalid-continue-uri') {
          return {
            ok: false,
            error:
              'This website address must be added under Firebase Console → Authentication → Settings → Authorized domains before sending email links.',
          };
        }
        if (code === 'auth/too-many-requests') {
          return {
            ok: false,
            error: 'Too many sign-in links requested. Please wait a few minutes and try again.',
          };
        }
        if (code === 'auth/invalid-email') {
          return {
            ok: false,
            error: 'Please enter a valid email address.',
          };
        }
        return {
          ok: false,
          error: 'Unable to send your sign-in email link right now. Please try again.',
        };
      }
    },
    []
  );

  const isIncomingEmailSignInLink = useCallback((href?: string) => {
    if (typeof window === 'undefined') return false;
    return isSignInWithEmailLink(auth, href ?? window.location.href);
  }, []);

  const getStoredEmailLinkAddress = useCallback(() => {
    if (typeof window === 'undefined') return '';
    try {
      return (window.localStorage.getItem(EMAIL_LINK_STORAGE_KEY) ?? '').trim().toLowerCase();
    } catch {
      return '';
    }
  }, []);

  const completeEmailLinkSignIn = useCallback(
    async (emailOverride?: string, href?: string): Promise<EmailSignInCompleteResult> => {
      if (typeof window === 'undefined') {
        return { ok: false, error: 'Email sign-in links can only be completed in a browser.' };
      }
      const linkUrl = href ?? window.location.href;
      if (!isSignInWithEmailLink(auth, linkUrl)) {
        return { ok: false, error: 'This URL is not a valid email sign-in link.' };
      }

      let storedEmail = '';
      try {
        storedEmail = window.localStorage.getItem(EMAIL_LINK_STORAGE_KEY) ?? '';
      } catch {
        storedEmail = '';
      }

      const resolvedEmail = (emailOverride ?? storedEmail).trim().toLowerCase();

      if (!resolvedEmail) {
        return { ok: false, needsEmailConfirmation: true };
      }

      try {
        const cred = await signInWithEmailLink(auth, resolvedEmail, linkUrl);
        try {
          window.localStorage.removeItem(EMAIL_LINK_STORAGE_KEY);
        } catch {
          // Ignore storage errors
        }
        return await finalizeVerifiedFirebaseUser(cred.user);
      } catch (error) {
        const code =
          typeof error === 'object' && error !== null && 'code' in error
            ? String((error as { code?: unknown }).code)
            : '';
        if (code === 'auth/expired-action-code' || code === 'auth/invalid-action-code') {
          return {
            ok: false,
            error:
              'This email sign-in link has expired or was already used. Please request a fresh Email Link.',
          };
        }
        if (code === 'auth/invalid-email') {
          return {
            ok: false,
            needsEmailConfirmation: true,
            error:
              'That email address does not match the one that requested this link. Please confirm your email and try again.',
          };
        }
        if (code === 'auth/operation-not-allowed') {
          return {
            ok: false,
            error:
              'One-Tap Email Link sign-in is not turned on yet in Firebase Console.',
          };
        }
        return {
          ok: false,
          error: 'Unable to complete email sign-in right now. Please request a fresh Email Link.',
        };
      }
    },
    [finalizeVerifiedFirebaseUser]
  );

  const signInWithEmailPassword = useCallback(
    async (email: string, password: string): Promise<EmailPasswordAuthResult> => {
      const cleanEmail = email.trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
        return { ok: false, error: 'Please enter a valid email address.' };
      }
      if (!password) {
        return { ok: false, error: 'Please enter your password.' };
      }

      try {
        const cred = await withTimeout(
          signInWithEmailAndPassword(auth, cleanEmail, password),
          8000,
          'signInWithEmailAndPassword'
        );
        const user = cred.user;

        if (!user.emailVerified) {
          let sent = false;
          try {
            const continueUrl =
              typeof window !== 'undefined' ? `${window.location.origin}/login` : undefined;
            await sendEmailVerification(
              user,
              continueUrl ? { url: continueUrl, handleCodeInApp: false } : undefined
            );
            sent = true;
          } catch {
            // Firebase rate-limits repeated verification emails; still guide the user cleanly
          }
          await signOut(auth).catch(() => {});
          return {
            ok: false,
            needsEmailVerification: true,
            verificationEmailSent: sent,
            error: sent
              ? `We just sent a one-time verification link to ${cleanEmail}. Please open that email, click the link to verify your address, and then sign in with your password.`
              : `Please verify ${cleanEmail} first by clicking the verification link in your inbox (check Spam if needed), then sign in again.`,
          };
        }

        return await finalizeVerifiedFirebaseUser(user);
      } catch (error) {
        const code =
          typeof error === 'object' && error !== null && 'code' in error
            ? String((error as { code?: unknown }).code)
            : '';
        if (error instanceof Error && error.message.includes('timed out')) {
          return {
            ok: false,
            error:
              'Sign-in took too long to reach Firebase. Please try again or open the portal in a new browser tab.',
          };
        }
        if (code === 'auth/too-many-requests') {
          return {
            ok: false,
            error: 'Too many failed sign-in attempts. Please wait a few minutes or reset your password.',
          };
        }
        if (code === 'auth/operation-not-allowed') {
          return {
            ok: false,
            error: 'Email & Password sign-in is not enabled in Firebase Console yet.',
          };
        }
        if (code === 'auth/network-request-failed') {
          return {
            ok: false,
            error: 'Network error while reaching Firebase Auth. Please check your connection and try again.',
          };
        }
        if (
          code === 'auth/invalid-credential' ||
          code === 'auth/user-not-found' ||
          code === 'auth/wrong-password' ||
          code === 'auth/invalid-email'
        ) {
          return {
            ok: false,
            accountNotFound: true,
            error:
              'We could not match that email and password yet. If you normally sign in with Google, use "Continue with Google" above—or click "Forgot / Set Password?" or "First time? Activate Email & Password" below.',
          };
        }
        console.warn('Email/password sign-in handled:', code || error);
        return {
          ok: false,
          error: code
            ? `Unable to sign in with email and password (${code}). Please try again.`
            : 'Unable to sign in with email and password right now. Please try again.',
        };
      }
    },
    [finalizeVerifiedFirebaseUser]
  );

  const registerEmailPasswordAccount = useCallback(
    async (
      email: string,
      password: string,
      onCreated?: (uid: string) => Promise<void>
    ): Promise<EmailPasswordAuthResult> => {
      const cleanEmail = email.trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
        return { ok: false, error: 'Please enter a valid email address.' };
      }
      if (password.length < 6) {
        return { ok: false, error: 'Password must be at least 6 characters long.' };
      }

      try {
        const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
        if (onCreated) {
          await onCreated(cred.user.uid);
        }
        const continueUrl =
          typeof window !== 'undefined' ? `${window.location.origin}/login` : undefined;
        await sendEmailVerification(
          cred.user,
          continueUrl ? { url: continueUrl, handleCodeInApp: false } : undefined
        );
        await signOut(auth).catch(() => {});
        return {
          ok: true,
          needsEmailVerification: true,
          verificationEmailSent: true,
        };
      } catch (error) {
        const code =
          typeof error === 'object' && error !== null && 'code' in error
            ? String((error as { code?: unknown }).code)
            : '';
        if (code === 'auth/email-already-in-use') {
          return {
            ok: false,
            alreadyExists: true,
            error:
              'This email already has an account in Firebase (for example via Google or Email Link). Click "Forgot / Set Password" below to attach or reset your password for this email.',
          };
        }
        if (code === 'auth/weak-password') {
          return { ok: false, error: 'Please choose a stronger password (at least 6 characters).' };
        }
        if (code === 'auth/invalid-email') {
          return { ok: false, error: 'Please enter a valid email address.' };
        }
        if (code === 'auth/operation-not-allowed') {
          return {
            ok: false,
            error:
              'Email & Password sign-in is not turned on yet in Firebase Console (Authentication → Sign-in method → Email/Password).',
          };
        }
        return {
          ok: false,
          error: code
            ? `Unable to activate Email & Password right now (${code}). Please try again.`
            : 'Unable to activate Email & Password right now. Please try again.',
        };
      }
    },
    []
  );

  const sendPasswordReset = useCallback(async (email: string) => {
    const cleanEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return { ok: false, error: 'Please enter your email address first.' };
    }
    try {
      const continueUrl =
        typeof window !== 'undefined' ? `${window.location.origin}/login` : undefined;
      await sendPasswordResetEmail(
        auth,
        cleanEmail,
        continueUrl ? { url: continueUrl, handleCodeInApp: false } : undefined
      );
      return { ok: true };
    } catch (error) {
      const code =
        typeof error === 'object' && error !== null && 'code' in error
          ? String((error as { code?: unknown }).code)
          : '';
      if (code === 'auth/too-many-requests') {
        return { ok: false, error: 'Too many requests. Please wait a few minutes and try again.' };
      }
      return {
        ok: false,
        error: 'Unable to send a password setup/reset email right now. Please try again.',
      };
    }
  }, []);

  const updateDefaultEntryMode = useCallback(async (mode: DefaultEntryMode) => {
    writeLocalEntryMode(mode);
    setDefaultEntryModeState(mode);
    setPortalUser((prev) => (prev ? { ...prev, defaultEntryMode: mode } : prev));
    const current = auth.currentUser;
    if (current && current.emailVerified) {
      await updatePortalUserEntryMode(current.uid, mode).catch(() => {
        // Local storage already persisted; Firestore sync will retry on next update
      });
    }
  }, []);

  const updateDqPreferences = useCallback(
    async (prefs: { dqMode?: DqMode; dqJourneyDay?: number }) => {
      if (prefs.dqMode) {
        writeLocalDqMode(prefs.dqMode);
        setDqModeState(prefs.dqMode);
      }
      const nextDay =
        prefs.dqJourneyDay !== undefined ? clampDqJourneyDay(prefs.dqJourneyDay) : undefined;
      if (nextDay !== undefined) {
        writeLocalDqJourneyDay(nextDay);
        setDqJourneyDayState(nextDay);
      }
      setPortalUser((prev) =>
        prev
          ? {
              ...prev,
              ...(prefs.dqMode ? { dqMode: prefs.dqMode } : {}),
              ...(nextDay !== undefined ? { dqJourneyDay: nextDay } : {}),
            }
          : prev
      );
      const current = auth.currentUser;
      if (current && current.emailVerified) {
        await updatePortalUserDqPreferences(current.uid, {
          ...(prefs.dqMode ? { dqMode: prefs.dqMode } : {}),
          ...(nextDay !== undefined ? { dqJourneyDay: nextDay } : {}),
        }).catch(() => {
          // Local storage already persisted; Firestore sync will retry on next update
        });
      }
    },
    []
  );

  const refreshPortalUser = useCallback(async () => {
    const current = auth.currentUser;
    if (!current || !current.emailVerified) return null;
    const record = await ensurePortalUserRecord(current);
    setPortalUser(record);
    if (record.defaultEntryMode) {
      writeLocalEntryMode(record.defaultEntryMode);
      setDefaultEntryModeState(record.defaultEntryMode);
    }
    if (record.dqMode) {
      writeLocalDqMode(record.dqMode);
      setDqModeState(record.dqMode);
    }
    if (record.dqJourneyDay) {
      writeLocalDqJourneyDay(record.dqJourneyDay);
      setDqJourneyDayState(record.dqJourneyDay);
    }
    useCommunioStore.getState().setAuthenticatedSession({
      email: record.email,
      role: record.role,
      profileId: record.profileId || null,
    });
    return record;
  }, []);

  const connectGoogleSheets = useCallback(async () => {
    try {
      const provider = createGoogleSheetsProvider();
      const cred = await signInWithPopup(auth, provider);
      const oauthCred = GoogleAuthProvider.credentialFromResult(cred);
      const token = oauthCred?.accessToken ?? null;
      if (!token) {
        return {
          ok: false,
          error: 'Google did not return a Sheets access token. Please allow Google Sheets access when prompted.',
        };
      }
      setGoogleAccessToken(token);
      if (cred.user.emailVerified) {
        await finalizeVerifiedFirebaseUser(cred.user);
      }
      return { ok: true, accessToken: token };
    } catch (error) {
      const code =
        typeof error === 'object' && error !== null && 'code' in error
          ? String((error as { code?: unknown }).code)
          : '';
      if (code === 'auth/popup-closed-by-user') {
        return { ok: false, error: 'Google Sheets connection window was closed before completing.' };
      }
      if (code === 'auth/popup-blocked' || code === 'auth/cancelled-popup-request') {
        return {
          ok: false,
          error: 'Your browser blocked the Google popup. Please allow popups or open the portal in a full tab.',
        };
      }
      return {
        ok: false,
        error: code
          ? `Could not connect Google Sheets (${code}). Please try again.`
          : 'Could not connect Google Sheets right now. Please try again.',
      };
    }
  }, [finalizeVerifiedFirebaseUser]);

  const clearGoogleAccessToken = useCallback(() => {
    setGoogleAccessToken(null);
  }, []);

  const dismissWriteSyncNotice = useCallback(() => {
    setWriteSyncNotice(null);
  }, []);

  const signOutFirebase = useCallback(async () => {
    setGoogleAccessToken(null);
    setWriteSyncNotice(null);
    await signOut(auth).catch(() => {});
    setFirebaseUser(null);
    setPortalUser(null);
  }, []);

  return (
    <FirebaseAuthContext.Provider
      value={{
        firebaseUser,
        portalUser,
        authReady,
        defaultEntryMode,
        updateDefaultEntryMode,
        dqMode,
        dqJourneyDay,
        updateDqPreferences,
        signInWithGoogle,
        resumeExistingSession,
        signInWithEmailPassword,
        registerEmailPasswordAccount,
        sendPasswordReset,
        sendEmailSignInLink,
        isIncomingEmailSignInLink,
        getStoredEmailLinkAddress,
        completeEmailLinkSignIn,
        googleAccessToken,
        hasGoogleSheetsAccess: Boolean(googleAccessToken),
        connectGoogleSheets,
        clearGoogleAccessToken,
        signOutFirebase,
        refreshPortalUser,
        publicAppsSyncNotice,
        writeSyncNotice,
        dismissWriteSyncNotice,
        hasLiveRegistrationsSync,
      }}
    >
      {children}
      {writeSyncNotice && (
        <div
          role="alert"
          className="fixed bottom-4 right-4 z-[90] max-w-md rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-950 shadow-lg flex items-start gap-3"
        >
          <p className="flex-1 leading-relaxed">{writeSyncNotice}</p>
          <button
            type="button"
            onClick={dismissWriteSyncNotice}
            className="shrink-0 rounded-md border border-amber-300 bg-white px-2 py-1 text-[11px] font-semibold text-amber-900 hover:bg-amber-100 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}
    </FirebaseAuthContext.Provider>
  );
}
