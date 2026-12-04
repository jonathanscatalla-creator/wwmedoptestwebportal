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
  onAuthStateChanged,
  signInWithPopup,
  signOut,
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
  MASTER_ZET_FIREBASE_EMAIL,
  OperationType,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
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
  type PortalUserRecord,
} from '@/lib/firebase-sync';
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

interface FirebaseAuthContextValue {
  firebaseUser: User | null;
  portalUser: PortalUserRecord | null;
  authReady: boolean;
  signInWithGoogle: () => Promise<{ ok: boolean; error?: string; role?: UserRole }>;
  signOutFirebase: () => Promise<void>;
}

const FirebaseAuthContext = createContext<FirebaseAuthContextValue>({
  firebaseUser: null,
  portalUser: null,
  authReady: false,
  signInWithGoogle: async () => ({ ok: false, error: 'Firebase provider not mounted.' }),
  signOutFirebase: async () => {},
});

export function useFirebaseAuth() {
  return useContext(FirebaseAuthContext);
}

const ZET_ROLES = new Set<UserRole>(['zet_couple', 'zet_priest']);
const FINANCIAL_REPORT_ROLES = new Set<UserRole>([
  'zet_couple',
  'zet_priest',
  'pillar_structure',
  'pillar_weekend',
  'presenting_team',
]);
const TREASURY_ROLES = new Set<UserRole>(['zet_couple', 'zet_priest', 'pillar_structure']);

export function FirebaseProvider({ children }: { children: ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [portalUser, setPortalUser] = useState<PortalUserRecord | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const isApplyingRemoteRef = useRef(false);
  const prevSnapshotsRef = useRef<{
    profiles: Map<string, string>;
    weekends: Map<string, string>;
    financialReports: Map<string, string>;
    ledgerEntries: Map<string, string>;
    loveCircles: Map<string, string>;
    communityEvents: Map<string, string>;
    prayerVigilSlots: Map<string, string>;
  }>({
    profiles: new Map(),
    weekends: new Map(),
    financialReports: new Map(),
    ledgerEntries: new Map(),
    loveCircles: new Map(),
    communityEvents: new Map(),
    prayerVigilSlots: new Map(),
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
      };
    };

    const unsubAuth = onAuthStateChanged(auth, async (user) => {
      cleanupListeners();
      if (!active) return;

      setFirebaseUser(user);

      if (!user || !user.emailVerified) {
        setPortalUser(null);
        setAuthReady(true);
        return;
      }

      try {
        const emailLower = (user.email ?? '').trim().toLowerCase();
        const store = useCommunioStore.getState();
        const matchedProfile = store.communityProfiles.find((p) =>
          [p.husbandEmail, p.wifeEmail, p.clergyEmail, p.survivingSpouseEmail]
            .filter(Boolean)
            .some((e) => e!.trim().toLowerCase() === emailLower)
        );

        const record = await ensurePortalUserRecord(user, matchedProfile?.id);
        if (!active) return;

        setPortalUser(record);
        setAuthReady(true);

        // Reflect verified Firebase Auth session in the portal store
        isApplyingRemoteRef.current = true;
        try {
          store.setAuthenticatedSession({
            email: record.email,
            role: record.role,
            profileId: record.profileId || matchedProfile?.id || `usr-${record.uid}`,
          });
        } finally {
          isApplyingRemoteRef.current = false;
        }

        const isBootstrappedZet = emailLower === MASTER_ZET_FIREBASE_EMAIL;
        const isZet = ZET_ROLES.has(record.role) || isBootstrappedZet;
        const isContinuity = isZet || record.role === 'pillar_community';
        const isWeekend = isZet || record.role === 'pillar_weekend';
        const canSeeFinancialReports = FINANCIAL_REPORT_ROLES.has(record.role) || isBootstrappedZet;
        const canSeeTreasury = TREASURY_ROLES.has(record.role) || isBootstrappedZet;

        seedBaselinesFromStore();

        // A. Community Profiles (non-PII directory)
        const profilesPath = 'communityProfiles';
        const profilesQuery = isBootstrappedZet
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
                    const merged: CommunityProfile = {
                      ...(existing ?? {
                        id: d.id,
                        entityType: 'couple',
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
                  communityProfiles: prev.communityProfiles.map((p) =>
                    p.id === safeProfId
                      ? {
                          ...p,
                          husbandEmail: (pii.husbandEmail as string) ?? p.husbandEmail,
                          wifeEmail: (pii.wifeEmail as string) ?? p.wifeEmail,
                          clergyEmail: (pii.clergyEmail as string) ?? p.clergyEmail,
                          husbandPhone: (pii.husbandPhone as string) ?? p.husbandPhone,
                          wifePhone: (pii.wifePhone as string) ?? p.wifePhone,
                          clergyPhone: (pii.clergyPhone as string) ?? p.clergyPhone,
                          homeAddress: (pii.homeAddress as string) ?? p.homeAddress,
                          dietaryRestrictions:
                            (pii.dietaryRestrictions as string) ?? p.dietaryRestrictions,
                          medicalMobilityNotes:
                            (pii.medicalMobilityNotes as string) ?? p.medicalMobilityNotes,
                          emergencyContactName:
                            (pii.emergencyContactName as string) ?? p.emergencyContactName,
                          emergencyContactPhone:
                            (pii.emergencyContactPhone as string) ?? p.emergencyContactPhone,
                          memorialNotes: (pii.memorialNotes as string) ?? p.memorialNotes,
                        }
                      : p
                  ),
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
                        venueName: String(data.venueName ?? existing.venueName),
                        venueAddress: String(data.venueAddress ?? existing.venueAddress),
                        startDate: String(data.startDate ?? existing.startDate),
                        endDate: String(data.endDate ?? existing.endDate),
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
                    for (const d of snap.docs) {
                      const data = d.data();
                      const existing = byId.get(d.id);
                      if (existing) {
                        const validCategories = new Set([
                          'candidate_fees',
                          'love_offering',
                          'hotel_venue',
                          'supplies',
                          'liturgy',
                          'misc',
                        ]);
                        const rawCategory = String(data.category ?? existing.category);
                        const safeCategory = (
                          validCategories.has(rawCategory) ? rawCategory : existing.category
                        ) as typeof existing.category;
                        byId.set(d.id, {
                          ...existing,
                          category: safeCategory,
                          description: String(data.description ?? existing.description),
                          amount: Number(data.amount ?? existing.amount),
                        });
                      }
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

        // G. Debounced per-document diff writer for local edits -> Firestore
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
                prev.profiles.set(p.id, serialized);
                const isOwn = p.id === record.profileId;
                if (isOwn || isContinuity) {
                  await syncProfileToFirestore(p, user.uid, {
                    isZetOrContinuity: isContinuity,
                    ownerUid: isOwn ? user.uid : undefined,
                  }).catch(() => {});
                }
              }
            }

            // 2. Sync changed weekends (ZET / Weekend Pillar)
            if (isWeekend) {
              for (const w of state.weekends) {
                const serialized = JSON.stringify(w);
                if (prev.weekends.get(w.id) !== serialized) {
                  prev.weekends.set(w.id, serialized);
                  await syncWeekendToFirestore(w as WeekendBatch, user.uid).catch(() => {});
                }
              }
            }

            // 3. Sync changed financial reports (Authorized officers)
            if (canSeeFinancialReports) {
              for (const r of state.weekendFinancialReports) {
                const serialized = JSON.stringify(r);
                if (prev.financialReports.get(r.id) !== serialized) {
                  prev.financialReports.set(r.id, serialized);
                  // Ensure parent weekend doc exists first (Master Consistency Invariant)
                  const parentWknd = state.weekends.find((w) => w.id === r.weekendId);
                  if (parentWknd && isWeekend) {
                    await syncWeekendToFirestore(parentWknd, user.uid).catch(() => {});
                  }
                  await syncFinancialReportToFirestore(r, user.uid, [user.uid]).catch(() => {});
                }
              }
            }

            // 4. Sync changed treasury ledger entries (ZET / Structure)
            if (canSeeTreasury) {
              for (const l of state.ledgerEntries) {
                const serialized = JSON.stringify(l);
                if (prev.ledgerEntries.get(l.id) !== serialized) {
                  prev.ledgerEntries.set(l.id, serialized);
                  await syncLedgerEntryToFirestore(l as WeekendLedgerEntry, user.uid, [
                    user.uid,
                  ]).catch(() => {});
                }
              }
            }

            // 5. Sync changed Love Circles (ZET / Continuity)
            if (isContinuity) {
              for (const c of state.loveCircles) {
                const serialized = JSON.stringify(c);
                if (prev.loveCircles.get(c.id) !== serialized) {
                  prev.loveCircles.set(c.id, serialized);
                  await syncLoveCircleToFirestore(c as LoveCircle).catch(() => {});
                }
              }
            }

            // 6. Sync changed Community Events (ZET / Continuity / Weekend)
            if (isContinuity || isWeekend) {
              for (const e of state.communityEvents) {
                const serialized = JSON.stringify(e);
                if (prev.communityEvents.get(e.id) !== serialized) {
                  prev.communityEvents.set(e.id, serialized);
                  await syncCommunityEventToFirestore(e as CommunityEvent, user.uid).catch(
                    () => {}
                  );
                }
              }
            }

            // 7. Sync changed Prayer Vigil sign-ups (any verified user)
            for (const slot of state.prayerVigilSlots) {
              const serialized = JSON.stringify(slot);
              if (prev.prayerVigilSlots.get(slot.id) !== serialized) {
                prev.prayerVigilSlots.set(slot.id, serialized);
                await syncPrayerVigilSlotToFirestore(slot as PrayerVigilSlot, user.uid).catch(
                  () => {}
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

  const signInWithGoogle = useCallback(async () => {
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const user = cred.user;
      if (!user.emailVerified) {
        await signOut(auth);
        return {
          ok: false,
          error: 'Please use a verified Google account email to access the WWME DOP Portal.',
        };
      }
      const emailLower = (user.email ?? '').trim().toLowerCase();
      const store = useCommunioStore.getState();
      const matchedProfile = store.communityProfiles.find((p) =>
        [p.husbandEmail, p.wifeEmail, p.clergyEmail, p.survivingSpouseEmail]
          .filter(Boolean)
          .some((e) => e!.trim().toLowerCase() === emailLower)
      );
      const record = await ensurePortalUserRecord(user, matchedProfile?.id);
      setPortalUser(record);
      store.setAuthenticatedSession({
        email: record.email,
        role: record.role,
        profileId: record.profileId || matchedProfile?.id || `usr-${record.uid}`,
      });
      return { ok: true, role: record.role };
    } catch (error) {
      const msg =
        error instanceof Error && error.message.includes('popup-closed-by-user')
          ? 'Google sign-in window was closed before completing.'
          : 'Unable to sign in with Google right now. Please try again.';
      return { ok: false, error: msg };
    }
  }, []);

  const signOutFirebase = useCallback(async () => {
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
        signInWithGoogle,
        signOutFirebase,
      }}
    >
      {children}
    </FirebaseAuthContext.Provider>
  );
}
