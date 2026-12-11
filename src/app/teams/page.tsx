'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Award,
  BookOpen,
  BookOpenCheck,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Compass,
  Flame,
  HandHeart,
  Heart,
  Link2,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  UserPlus,
  Users,
} from 'lucide-react';
import { Card, Button, Input } from '@/components/ui/primitives';
import { RoleDashboardHero } from '@/components/RoleDashboardHero';
import { AdaptiveWidgetCard } from '@/components/AdaptiveWidgetCard';
import { CrossPillarHandoffs } from '@/components/CrossPillarHandoffs';
import { WeekendDetailModal } from '@/components/weekend/WeekendDetailModal';
import { PreTeamDossierModal } from '@/components/teams/PreTeamDossierModal';
import { DeeperRosterModal } from '@/components/teams/DeeperRosterModal';
import { WorkshopPairingModal } from '@/components/teams/WorkshopPairingModal';
import { TeamHeartbeatModal } from '@/components/teams/TeamHeartbeatModal';
import { EVENT_TYPE_LABELS, TeamEventModal } from '@/components/teams/TeamEventModal';
import {
  WeekendTeamSlotModal,
  type WeekendSlottingDraft,
} from '@/components/teams/WeekendTeamSlotModal';
import { TeamChangeCoApprovalQueue } from '@/components/teams/TeamChangeCoApprovalQueue';
import { RookieWeekendTrackerCard } from '@/components/teams/RookieWeekendTrackerCard';
import { useFirebaseAuth } from '@/components/providers/FirebaseProvider';
import { useCommunioStore } from '@/store/useCommunioStore';
import { usePermissions } from '@/hooks/usePermissions';
import { isBootstrappedMasterZetEmail } from '@/lib/firebase';
import { SEED_WEEKENDS } from '@/lib/seed-data';
import { normalizeNameKey, resolveWeekendPresentingTeam } from '@/lib/weekend-pillar-sync';
import {
  addWorkshopSessionInFirestore,
  buildCertifiedWorkshopperPool,
  buildInitialDeeperWeekends,
  buildInitialPreTeamCandidates,
  buildInitialTeamFormationEvents,
  buildInitialWorkshopPairings,
  buildInitialWorkshopSessions,
  buildTeamHeartbeatRows,
  checkRookieWeekendConflicts,
  computePairingWatchdogs,
  countChecklistProgress,
  createDefaultTalkChecklist,
  deletePreTeamCandidateInFirestore,
  deleteTeamFormationEventInFirestore,
  deleteWorkshopPairingInFirestore,
  saveWeekendTeamSlottingToFirestore,
  subscribeTeamsPillarWorkspace,
  subscribeWorkshopPairingSessions,
  updateWorkshopPairingChecklistAsWorkshopper,
  upsertDeeperWeekendInFirestore,
  upsertPreTeamCandidateInFirestore,
  upsertTeamFormationEventInFirestore,
  upsertWorkshopPairingInFirestore,
  type TeamHeartbeatRow,
} from '@/lib/teams-pillar-sync';
import { formatWeekendName, formatWeekendTitleName } from '@/lib/utils';
import type {
  CertifiedWorkshopperRecord,
  DeeperAttendeeHandoff,
  DeeperWeekendBatch,
  PreTeamCandidate,
  PreTeamPipelineStage,
  TeamFormationEvent,
  WeekendBatch,
  WorkshopCheckInLog,
  WorkshopPairing,
  WorkshopPairingStatus,
  WorkshopSessionLog,
} from '@/types/communio';

type PulseFilter = 'all' | 'preteams' | 'workshopping' | 'active_teams' | 'needs_warmth';
type HeartbeatFilter = 'all' | 'active' | 'ao2019' | 'needs_warmth' | 'on_leave' | 'emeritus';

const PRETEAM_STAGE_LABEL: Record<PreTeamPipelineStage, string> = {
  discerned: 'Discerned',
  kick_off_1: 'Kick-Off 1',
  kick_off_2: 'Kick-Off 2',
  ready_for_deeper: 'Ready for Deeper',
  attended_deeper: 'Attended Deeper',
  writing: 'Writing Set 1',
};

const PAIRING_STATUS_LABEL: Record<WorkshopPairingStatus, string> = {
  assigned: 'Assigned',
  drafting: 'Drafting',
  in_workshopping: 'In Workshopping',
  weekend_ready: 'Weekend-Ready',
};

const PAIRING_STATUS_STYLE: Record<WorkshopPairingStatus, string> = {
  assigned: 'text-[#53565A] bg-slate-100 border-slate-200',
  drafting: 'text-amber-800 bg-amber-50 border-amber-200',
  in_workshopping: 'text-[#007a82] bg-[#00A3AD]/10 border-[#00A3AD]/25',
  weekend_ready: 'text-emerald-800 bg-emerald-50 border-emerald-200',
};

function createPrefilledPairingDraft(params: {
  menteeName: string;
  menteeProfileId?: string;
  menteeEntityType?: 'couple' | 'priest';
  talkSet: 'set_1' | 'set_2' | 'set_3';
  workshopperName?: string;
  workshopperProfileId?: string;
  workshopperUid?: string;
  deeperCompletedDate?: string;
  targetWeekendId?: string;
  targetWeekendLabel?: string;
  targetWeekendDate?: string;
}): WorkshopPairing {
  const today = new Date().toISOString().slice(0, 10);
  return {
    id: `wp-draft-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    menteeProfileId: params.menteeProfileId || '',
    menteeName: params.menteeName,
    menteeEntityType: params.menteeEntityType ?? 'couple',
    workshopperProfileId: params.workshopperProfileId || '',
    workshopperName: params.workshopperName || '',
    workshopperUid: params.workshopperUid,
    talkSet: params.talkSet,
    startDate: today,
    deeperCompletedDate: params.deeperCompletedDate,
    status: 'assigned',
    targetWeekendId: params.targetWeekendId,
    targetWeekendLabel: params.targetWeekendLabel,
    targetWeekendDate: params.targetWeekendDate,
    talkChecklists: createDefaultTalkChecklist(params.talkSet),
    checkInLogs: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

export default function PillarTeamsPage() {
  const { firebaseUser } = useFirebaseAuth();
  const { canEditPillar } = usePermissions();

  const activeRole = useCommunioStore((s) => s.activeRole);
  const claimedProfileId = useCommunioStore((s) => s.claimedProfileId);
  const weekends = useCommunioStore((s) => s.weekends);
  const weekendTeams = useCommunioStore((s) => s.weekendTeams);
  const weekendRosters = useCommunioStore((s) => s.weekendRosters);
  const communityProfiles = useCommunioStore((s) => s.communityProfiles);
  const presentingTeamsManifest = useCommunioStore((s) => s.presentingTeamsManifest);
  const rookieWeekendRecords = useCommunioStore((s) => s.rookieWeekendRecords);
  const presenterAvailabilities = useCommunioStore((s) => s.presenterAvailabilities);
  const pillarSubmissions = useCommunioStore((s) => s.pillarSubmissions);
  const updateWeekendMinorDetails = useCommunioStore((s) => s.updateWeekendMinorDetails);
  const updateTeamAssignment = useCommunioStore((s) => s.updateTeamAssignment);
  const addPortalNotification = useCommunioStore((s) => s.addPortalNotification);

  const [nowMs] = useState(() => Date.now());

  const isZet =
    activeRole === 'zet_couple' ||
    activeRole === 'zet_priest' ||
    isBootstrappedMasterZetEmail(firebaseUser?.email);
  const canManage = canEditPillar('pillar_teams') || activeRole === 'pillar_teams' || isZet;

  // Coordinator / Member profile & Original Weekend resolution (matches Pillar 1 & Member pages)
  const myProfile = useMemo(() => {
    if (claimedProfileId) {
      const byClaim = communityProfiles.find((p) => p.id === claimedProfileId);
      if (byClaim) return byClaim;
    }
    return communityProfiles[0] ?? null;
  }, [communityProfiles, claimedProfileId]);

  const myOriginalWeekend = useMemo(() => {
    const allKnown = [
      ...weekends,
      ...SEED_WEEKENDS.filter((sw) => !weekends.some((w) => w.id === sw.id)),
    ];
    if (myProfile?.id === 'cp-master-zet') {
      const mar19 = allKnown.find((w) => w.id === 'wknd-mar-19');
      if (mar19) return mar19;
    }
    if (myProfile?.batchNumber) {
      const byBatch = allKnown.find((w) => w.batchNumber === myProfile.batchNumber);
      if (byBatch) return byBatch;
    }
    return (
      allKnown.find((w) => w.id === 'wknd-mar-19') ??
      allKnown.find((w) => w.status === 'completed') ??
      allKnown[0]
    );
  }, [weekends, myProfile]);

  const actorName =
    myProfile?.displayName ||
    firebaseUser?.displayName ||
    'Pillar 2 Coordinator';
  const actorUid = firebaseUser?.uid || myProfile?.id || 'pillar2-local';
  const actorLogRole: 'pillar_teams' | 'zet' | 'workshopper' = isZet
    ? 'zet'
    : canManage
      ? 'pillar_teams'
      : 'workshopper';

  // Deterministic initial seeds (used when Firestore collection is empty or offline)
  const seedPreTeams = useMemo(
    () => buildInitialPreTeamCandidates(presentingTeamsManifest),
    [presentingTeamsManifest]
  );
  const seedDeeper = useMemo(() => buildInitialDeeperWeekends(), []);
  const seedPairings = useMemo(() => buildInitialWorkshopPairings(weekends), [weekends]);
  const seedSessions = useMemo(() => buildInitialWorkshopSessions(), []);
  const seedFormationEvents = useMemo(() => buildInitialTeamFormationEvents(), []);

  // Firestore remote snapshots + optimistic local state
  const [remotePreTeams, setRemotePreTeams] = useState<PreTeamCandidate[] | null>(null);
  const [localPreTeams, setLocalPreTeams] = useState<PreTeamCandidate[] | null>(null);

  const [remoteDeeper, setRemoteDeeper] = useState<DeeperWeekendBatch[] | null>(null);
  const [localDeeper, setLocalDeeper] = useState<DeeperWeekendBatch[] | null>(null);

  const [remotePairings, setRemotePairings] = useState<WorkshopPairing[] | null>(null);
  const [localPairings, setLocalPairings] = useState<WorkshopPairing[] | null>(null);

  const [remoteFormationEvents, setRemoteFormationEvents] = useState<TeamFormationEvent[] | null>(
    null
  );
  const [localFormationEvents, setLocalFormationEvents] = useState<TeamFormationEvent[] | null>(
    null
  );

  const [remoteSessionsByPairing, setRemoteSessionsByPairing] = useState<
    Record<string, WorkshopSessionLog[]>
  >({});
  const [localSessionsByPairing, setLocalSessionsByPairing] = useState<
    Record<string, WorkshopSessionLog[]>
  >({});

  // Workshopper readiness check overrides (editable by Pillar 2 / ZET)
  const [workshopperOverrides, setWorkshopperOverrides] = useState<
    Record<string, Partial<CertifiedWorkshopperRecord>>
  >({});

  // UI Filters & Modals
  const [pulseFilter, setPulseFilter] = useState<PulseFilter>('all');
  const [workshopStudioTab, setWorkshopStudioTab] = useState<'matrix' | 'pool'>('matrix');
  const [heartbeatSearch, setHeartbeatSearch] = useState('');
  const [heartbeatFilter, setHeartbeatFilter] = useState<HeartbeatFilter>('all');
  const [showRookieTracker, setShowRookieTracker] = useState(false);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);

  // Modal targets
  const [detailWeekendId, setDetailWeekendId] = useState<string | null>(null);
  const [preTeamModalOpen, setPreTeamModalOpen] = useState(false);
  const [activePreTeam, setActivePreTeam] = useState<PreTeamCandidate | null>(null);

  const [deeperModalOpen, setDeeperModalOpen] = useState(false);
  const [activeDeeper, setActiveDeeper] = useState<DeeperWeekendBatch | null>(null);

  const [pairingModalOpen, setPairingModalOpen] = useState(false);
  const [activePairing, setActivePairing] = useState<WorkshopPairing | null>(null);
  const [isDraftNewPairing, setIsDraftNewPairing] = useState(false);

  const [activeHeartbeatTeam, setActiveHeartbeatTeam] = useState<TeamHeartbeatRow | null>(null);

  const [eventModalOpen, setEventModalOpen] = useState(false);
  const [activeFormationEvent, setActiveFormationEvent] = useState<TeamFormationEvent | null>(null);

  const [slottingWeekend, setSlottingWeekend] = useState<WeekendBatch | null>(null);

  const flashNotice = (msg: string) => {
    setSyncNotice(msg);
    window.setTimeout(() => {
      setSyncNotice((prev) => (prev === msg ? null : prev));
    }, 4500);
  };

  // Real-time Firestore subscriptions for Pillar 2 workspace
  useEffect(() => {
    if (!firebaseUser || !firebaseUser.emailVerified) return;
    const isBootstrapped = isBootstrappedMasterZetEmail(firebaseUser.email);
    const unsub = subscribeTeamsPillarWorkspace(firebaseUser.uid, isBootstrapped, canManage, {
      onPreTeams: (items) => {
        if (items.length > 0) setRemotePreTeams(items);
      },
      onDeeperWeekends: (items) => {
        if (items.length > 0) setRemoteDeeper(items);
      },
      onPairings: (items) => {
        if (items.length > 0) setRemotePairings(items);
      },
      onFormationEvents: (items) => {
        if (items.length > 0) setRemoteFormationEvents(items);
      },
    });
    return () => unsub();
  }, [firebaseUser, canManage]);

  // Real-time Firestore subscription for sessions of the currently open pairing
  const openPairingIdForSub =
    pairingModalOpen && activePairing && !isDraftNewPairing ? activePairing.id : null;

  useEffect(() => {
    if (!openPairingIdForSub || !firebaseUser || !firebaseUser.emailVerified) return;
    const isBootstrapped = isBootstrappedMasterZetEmail(firebaseUser.email);
    const unsub = subscribeWorkshopPairingSessions(
      openPairingIdForSub,
      firebaseUser.uid,
      isBootstrapped,
      (items) => {
        setRemoteSessionsByPairing((prev) => ({ ...prev, [openPairingIdForSub]: items }));
      }
    );
    return () => unsub();
  }, [openPairingIdForSub, firebaseUser]);

  // Resolved active datasets (optimistic local -> Firestore -> deterministic seed)
  const preTeamCandidates = useMemo(
    () => localPreTeams ?? remotePreTeams ?? seedPreTeams,
    [localPreTeams, remotePreTeams, seedPreTeams]
  );
  const deeperBatches = useMemo(
    () => localDeeper ?? remoteDeeper ?? seedDeeper,
    [localDeeper, remoteDeeper, seedDeeper]
  );
  const workshopPairings = useMemo(
    () => localPairings ?? remotePairings ?? seedPairings,
    [localPairings, remotePairings, seedPairings]
  );
  const formationEvents = useMemo(
    () => localFormationEvents ?? remoteFormationEvents ?? seedFormationEvents,
    [localFormationEvents, remoteFormationEvents, seedFormationEvents]
  );

  // Heartbeat rows & Certified Workshopper pool
  const heartbeatRows = useMemo(
    () =>
      buildTeamHeartbeatRows({
        communityProfiles,
        presentingTeamsManifest,
        weekends,
        weekendTeams,
        weekendRosters,
        rookieWeekendRecords,
        teamFormationEvents: formationEvents,
        nowMs,
      }),
    [
      communityProfiles,
      presentingTeamsManifest,
      weekends,
      weekendTeams,
      weekendRosters,
      rookieWeekendRecords,
      formationEvents,
      nowMs,
    ]
  );

  const workshopperPool = useMemo(
    () =>
      buildCertifiedWorkshopperPool(
        heartbeatRows,
        workshopPairings,
        communityProfiles,
        workshopperOverrides
      ),
    [heartbeatRows, workshopPairings, communityProfiles, workshopperOverrides]
  );

  // Determine whether the current user is an assigned Certified Workshopper on specific pairings
  const isAssignedWorkshopperFor = useCallback(
    (pairing: WorkshopPairing): boolean => {
      if (firebaseUser?.uid && pairing.workshopperUid && pairing.workshopperUid === firebaseUser.uid) {
        return true;
      }
      if (myProfile?.id && pairing.workshopperProfileId && pairing.workshopperProfileId === myProfile.id) {
        return true;
      }
      const myKey = normalizeNameKey(myProfile?.displayName || actorName);
      const wsKey = normalizeNameKey(pairing.workshopperName);
      return Boolean(myKey && wsKey && (myKey === wsKey || myKey.includes(wsKey) || wsKey.includes(myKey)));
    },
    [firebaseUser, myProfile, actorName]
  );

  const myAssignedPairings = useMemo(
    () => workshopPairings.filter((p) => isAssignedWorkshopperFor(p)),
    [workshopPairings, isAssignedWorkshopperFor]
  );

  // Upcoming Weekends (next 3–4 upcoming Weekends for Team Slotting Matrix)
  const upcomingOnly = weekends
    .filter((w) => w.status !== 'completed')
    .sort((a, b) => (a.startDate || '').localeCompare(b.startDate || ''));
  const upcomingWeekends =
    upcomingOnly.length > 0
      ? upcomingOnly.slice(0, 4)
      : [...weekends]
          .sort((a, b) => (b.startDate || '').localeCompare(a.startDate || ''))
          .slice(0, 4);

  // 4-Chip Team Health Pulse live counts
  const pulseCounts = useMemo(() => {
    const preTeamsInPipeline = preTeamCandidates.filter((c) => c.status !== 'writing').length;
    const writingAndWorkshopping = workshopPairings.filter(
      (p) => p.status !== 'weekend_ready'
    ).length;
    const activePresentingTeams = heartbeatRows.filter((r) => r.status === 'active').length;
    const ao2019UpdatedTeams = heartbeatRows.filter((r) => r.ao2019UpdatedSets.length > 0).length;
    const needsWarmthOrRecharge = heartbeatRows.filter(
      (r) => r.needsRechargeFlag || r.missedMeetingsFlag || r.status === 'needs_recharge'
    ).length;
    return {
      preTeamsInPipeline,
      writingAndWorkshopping,
      activePresentingTeams,
      ao2019UpdatedTeams,
      needsWarmthOrRecharge,
    };
  }, [preTeamCandidates, workshopPairings, heartbeatRows]);

  // Set Progression & "Adminization" candidates
  const progressionCandidates = useMemo(() => {
    const set2Ready = heartbeatRows.filter((r) => r.progressionEligible === 'eligible_set_2');
    const set3AdminReady = heartbeatRows.filter(
      (r) => r.progressionEligible === 'eligible_set_3_admin'
    );
    return { set2Ready, set3AdminReady };
  }, [heartbeatRows]);

  // Filtered Heartbeat Rows
  const filteredHeartbeatRows = useMemo(() => {
    const q = heartbeatSearch.trim().toLowerCase();
    return heartbeatRows.filter((row) => {
      if (heartbeatFilter === 'active' && row.status !== 'active') return false;
      if (heartbeatFilter === 'ao2019' && row.ao2019UpdatedSets.length === 0) return false;
      if (
        heartbeatFilter === 'needs_warmth' &&
        !row.needsRechargeFlag &&
        !row.missedMeetingsFlag &&
        row.status !== 'needs_recharge'
      ) {
        return false;
      }
      if (heartbeatFilter === 'on_leave' && row.status !== 'on_leave') return false;
      if (heartbeatFilter === 'emeritus' && row.status !== 'emeritus') return false;

      if (!q) return true;
      return (
        row.displayName.toLowerCase().includes(q) ||
        row.homeParish.toLowerCase().includes(q) ||
        row.nextScheduledWeekend.toLowerCase().includes(q) ||
        (row.presentingRemarks ?? '').toLowerCase().includes(q)
      );
    });
  }, [heartbeatRows, heartbeatSearch, heartbeatFilter]);

  // Active Pairing sessions (merged local + remote + seed)
  const activePairingSessions = useMemo(() => {
    if (!activePairing) return [];
    const local = localSessionsByPairing[activePairing.id] ?? [];
    const remote = remoteSessionsByPairing[activePairing.id] ?? [];
    const seed = seedSessions[activePairing.id] ?? [];
    const byId = new Map<string, WorkshopSessionLog>();
    for (const s of [...seed, ...remote, ...local]) {
      byId.set(s.id, s);
    }
    return Array.from(byId.values()).sort((a, b) => b.sessionDate.localeCompare(a.sessionDate));
  }, [activePairing, localSessionsByPairing, remoteSessionsByPairing, seedSessions]);

  // Pulse chip click handler (scrolls & filters cleanly)
  const handleSelectPulseChip = (chip: Exclude<PulseFilter, 'all'>) => {
    if (pulseFilter === chip) {
      setPulseFilter('all');
      if (chip === 'active_teams' || chip === 'needs_warmth') {
        setHeartbeatFilter('all');
      }
      return;
    }
    setPulseFilter(chip);
    if (chip === 'preteams') {
      document.getElementById('preteam-gateway-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else if (chip === 'workshopping') {
      setWorkshopStudioTab('matrix');
      document.getElementById('workshopper-studio-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else if (chip === 'active_teams') {
      setHeartbeatFilter('active');
      document.getElementById('workbench-burning')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else if (chip === 'needs_warmth') {
      setHeartbeatFilter('needs_warmth');
      document.getElementById('workbench-burning')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  // ============================================================================
  // CRUD Handlers (Optimistic Local + Firestore Sync)
  // ============================================================================
  const handleSavePreTeam = async (candidate: PreTeamCandidate) => {
    const next = preTeamCandidates.some((c) => c.id === candidate.id)
      ? preTeamCandidates.map((c) => (c.id === candidate.id ? candidate : c))
      : [candidate, ...preTeamCandidates];
    setLocalPreTeams(next);

    if (firebaseUser?.emailVerified) {
      try {
        await upsertPreTeamCandidateInFirestore(candidate, firebaseUser.uid);
      } catch {
        // Optimistic state already updated
      }
    }
    flashNotice(`Saved Pre-Team dossier for ${candidate.coupleName}.`);
  };

  const handleDeletePreTeam = async (candidateId: string) => {
    setLocalPreTeams(preTeamCandidates.filter((c) => c.id !== candidateId));
    if (firebaseUser?.emailVerified) {
      try {
        await deletePreTeamCandidateInFirestore(candidateId);
      } catch {
        // Ignore if seed-only record
      }
    }
    flashNotice('Removed Pre-Team candidate from pipeline.');
  };

  const handleSaveDeeperBatch = async (batch: DeeperWeekendBatch) => {
    const next = deeperBatches.some((b) => b.id === batch.id)
      ? deeperBatches.map((b) => (b.id === batch.id ? batch : b))
      : [batch, ...deeperBatches];
    setLocalDeeper(next);

    if (firebaseUser?.emailVerified) {
      try {
        await upsertDeeperWeekendInFirestore(batch, firebaseUser.uid);
      } catch {
        // Optimistic state preserved
      }
    }
    flashNotice(`Saved National Deeper Weekend (${batch.batchLabel}).`);
  };

  const handleLaunchSet1PairingFromDeeper = (
    handoff: DeeperAttendeeHandoff,
    deeperEndDate: string
  ) => {
    const targetWknd = upcomingWeekends.find((w) => w.id === handoff.targetRookieWeekendId);
    const matchingWs = workshopperPool.find(
      (w) => normalizeNameKey(w.coupleName) === normalizeNameKey(handoff.workshopperName || '')
    );
    const draft = createPrefilledPairingDraft({
      menteeName: handoff.coupleName,
      menteeProfileId: handoff.profileId,
      talkSet: 'set_1',
      workshopperName: handoff.workshopperName || '',
      workshopperProfileId: handoff.workshopperProfileId || matchingWs?.profileId,
      workshopperUid: matchingWs?.ownerUid,
      deeperCompletedDate: deeperEndDate || undefined,
      targetWeekendId: targetWknd?.id,
      targetWeekendLabel: targetWknd ? formatWeekendName(targetWknd.startDate) : undefined,
      targetWeekendDate: targetWknd?.startDate,
    });
    setDeeperModalOpen(false);
    setActivePairing(draft);
    setIsDraftNewPairing(true);
    setPairingModalOpen(true);
  };

  const handleSavePairing = async (pairing: WorkshopPairing) => {
    const exists = workshopPairings.some((p) => p.id === pairing.id);
    const next = exists
      ? workshopPairings.map((p) => (p.id === pairing.id ? pairing : p))
      : [pairing, ...workshopPairings];
    setLocalPairings(next);
    setActivePairing(pairing);
    setIsDraftNewPairing(false);

    if (firebaseUser?.emailVerified) {
      try {
        await upsertWorkshopPairingInFirestore(pairing, firebaseUser.uid);
      } catch {
        // Optimistic state preserved
      }
    }
    flashNotice(`Saved workshopping pairing for ${pairing.menteeName}.`);
  };

  const handleUpdateChecklistAsWorkshopper = async (
    pairingId: string,
    talkSet: 'set_1' | 'set_2' | 'set_3',
    patch: {
      talkChecklists: Record<string, boolean>;
      status: WorkshopPairingStatus;
      lastSessionAt?: string;
      weekendReadyAt?: string;
    }
  ) => {
    const next = workshopPairings.map((p) =>
      p.id === pairingId
        ? {
            ...p,
            talkChecklists: patch.talkChecklists,
            status: patch.status,
            lastSessionAt: patch.lastSessionAt ?? p.lastSessionAt,
            weekendReadyAt: patch.weekendReadyAt ?? p.weekendReadyAt,
            updatedAt: new Date().toISOString(),
          }
        : p
    );
    setLocalPairings(next);
    const updated = next.find((p) => p.id === pairingId) ?? null;
    if (updated) setActivePairing(updated);

    if (firebaseUser?.emailVerified) {
      try {
        await updateWorkshopPairingChecklistAsWorkshopper(pairingId, talkSet, patch);
      } catch {
        // Optimistic state preserved
      }
    }
    flashNotice('AO2019 talk readiness checklist updated.');
  };

  const handleAddWorkshopSession = async (
    pairing: WorkshopPairing,
    session: WorkshopSessionLog
  ) => {
    setLocalSessionsByPairing((prev) => ({
      ...prev,
      [pairing.id]: [session, ...(prev[pairing.id] ?? [])],
    }));

    const nextPairings = workshopPairings.map((p) =>
      p.id === pairing.id
        ? {
            ...p,
            lastSessionAt: session.sessionDate,
            status: p.status === 'assigned' ? ('in_workshopping' as WorkshopPairingStatus) : p.status,
            updatedAt: new Date().toISOString(),
          }
        : p
    );
    setLocalPairings(nextPairings);
    const updatedPairing = nextPairings.find((p) => p.id === pairing.id) ?? pairing;
    setActivePairing(updatedPairing);

    if (firebaseUser?.emailVerified) {
      try {
        await addWorkshopSessionInFirestore(updatedPairing, session, firebaseUser.uid);
        if (canManage) {
          await upsertWorkshopPairingInFirestore(updatedPairing, firebaseUser.uid);
        } else {
          await updateWorkshopPairingChecklistAsWorkshopper(
            updatedPairing.id,
            updatedPairing.talkSet,
            {
              talkChecklists: updatedPairing.talkChecklists,
              status: updatedPairing.status,
              lastSessionAt: session.sessionDate,
            }
          );
        }
      } catch {
        // Optimistic state preserved
      }
    }
    flashNotice(`Logged workshopping session for ${pairing.menteeName}.`);
  };

  const handleSendPairingCheckIn = async (
    pairing: WorkshopPairing,
    log: WorkshopCheckInLog
  ) => {
    const updated: WorkshopPairing = {
      ...pairing,
      checkInLogs: [log, ...(pairing.checkInLogs ?? [])].slice(0, 30),
      updatedAt: new Date().toISOString(),
    };
    const next = workshopPairings.map((p) => (p.id === pairing.id ? updated : p));
    setLocalPairings(next);
    setActivePairing(updated);

    addPortalNotification({
      recipientRoles: log.ccZet
        ? ['pillar_teams', 'zet_couple', 'zet_priest']
        : ['pillar_teams'],
      eventType: 'general',
      title: `Workshopping Check-In: ${pairing.menteeName} (${pairing.talkSet.replace('_', ' ').toUpperCase()})`,
      message: `Sent to Workshopper ${pairing.workshopperName}${log.ccZet ? ' (CC: ZET)' : ''}: ${log.message}`,
      applicantName: pairing.menteeName,
      href: '/teams',
      channelsDispatched: ['in_app'],
    });

    if (firebaseUser?.emailVerified) {
      try {
        await upsertWorkshopPairingInFirestore(updated, firebaseUser.uid);
      } catch {
        // Optimistic state preserved
      }
    }
    flashNotice(
      `Warm check-in dispatched to ${pairing.workshopperName}${log.ccZet ? ' (CC: ZET)' : ''}.`
    );
  };

  const handleNotifyPostWeekendFeedback = async (
    pairing: WorkshopPairing,
    feedback: string
  ) => {
    const updated: WorkshopPairing = {
      ...pairing,
      postWeekendFeedback: feedback,
      postWeekendFeedbackBy: actorName,
      updatedAt: new Date().toISOString(),
    };
    const next = workshopPairings.map((p) => (p.id === pairing.id ? updated : p));
    setLocalPairings(next);
    setActivePairing(updated);

    addPortalNotification({
      recipientRoles: ['pillar_teams', 'zet_couple', 'zet_priest'],
      eventType: 'general',
      title: `Post-Weekend Rookie Feedback: ${pairing.menteeName}`,
      message: `Shared with Pillar 2, ZET, and Workshopper ${pairing.workshopperName}: ${feedback}`,
      applicantName: pairing.menteeName,
      weekendCode: pairing.targetWeekendLabel,
      href: '/teams',
      channelsDispatched: ['in_app'],
    });

    if (firebaseUser?.emailVerified) {
      try {
        await upsertWorkshopPairingInFirestore(updated, firebaseUser.uid);
      } catch {
        // Optimistic state preserved
      }
    }
    flashNotice('Post-Weekend feedback shared with Pillar 2, ZET, and assigned Workshopper.');
  };

  const handleDeletePairing = async (pairingId: string) => {
    setLocalPairings(workshopPairings.filter((p) => p.id !== pairingId));
    if (firebaseUser?.emailVerified) {
      try {
        await deleteWorkshopPairingInFirestore(pairingId);
      } catch {
        // Ignore if seed-only
      }
    }
    flashNotice('Removed workshopping pairing.');
  };

  const handleSendTeamWarmCheckIn = async (
    team: TeamHeartbeatRow,
    message: string,
    ccZet: boolean
  ) => {
    addPortalNotification({
      recipientRoles: ccZet
        ? ['pillar_teams', 'zet_couple', 'zet_priest']
        : ['pillar_teams'],
      eventType: 'general',
      title: `Warm Check-In Sent: ${team.displayName}`,
      message: `${message}${ccZet ? ' (CC: Zone Ecclesial Team)' : ''}`,
      applicantName: team.displayName,
      href: '/teams',
      channelsDispatched: ['in_app'],
    });
    flashNotice(`Warm check-in logged for ${team.displayName}.`);
  };

  const handleSaveFormationEvent = async (event: TeamFormationEvent) => {
    const next = formationEvents.some((e) => e.id === event.id)
      ? formationEvents.map((e) => (e.id === event.id ? event : e))
      : [event, ...formationEvents];
    setLocalFormationEvents(next);

    if (firebaseUser?.emailVerified) {
      try {
        await upsertTeamFormationEventInFirestore(event, firebaseUser.uid);
      } catch {
        // Optimistic state preserved
      }
    }
    flashNotice(`Saved "${event.title}".`);
  };

  const handleDeleteFormationEvent = async (eventId: string) => {
    setLocalFormationEvents(formationEvents.filter((e) => e.id !== eventId));
    if (firebaseUser?.emailVerified) {
      try {
        await deleteTeamFormationEventInFirestore(eventId);
      } catch {
        // Ignore if seed-only
      }
    }
    flashNotice('Formation gathering removed.');
  };

  const handleSaveWeekendSlotting = async (
    weekend: WeekendBatch,
    draft: WeekendSlottingDraft
  ) => {
    const updatedWeekend: WeekendBatch = {
      ...weekend,
      presentingCouple1: draft.presentingCouple1,
      presentingCouple2: draft.presentingCouple2,
      presentingCouple3: draft.presentingCouple3,
      presentingPriest: draft.presentingPriest,
      adminCouple: draft.adminCouple,
      pillar2Synced: true,
    };

    updateWeekendMinorDetails(weekend.id, {
      presentingCouple1: draft.presentingCouple1,
      presentingCouple2: draft.presentingCouple2,
      presentingCouple3: draft.presentingCouple3,
      presentingPriest: draft.presentingPriest,
      adminCouple: draft.adminCouple,
      pillar2Synced: true,
    });

    if (draft.presentingCouple1) {
      updateTeamAssignment(weekend.id, 'set_1', draft.presentingCouple1, '');
    }
    if (draft.presentingCouple2) {
      updateTeamAssignment(weekend.id, 'set_2', draft.presentingCouple2, '');
    }
    if (draft.presentingCouple3) {
      updateTeamAssignment(weekend.id, 'set_3_mentor', draft.presentingCouple3, '');
    }
    if (draft.presentingPriest) {
      updateTeamAssignment(weekend.id, 'presenting_priest', draft.presentingPriest, '');
    }
    if (draft.adminCouple) {
      updateTeamAssignment(weekend.id, 'coordinators', draft.adminCouple, '');
    }

    if (firebaseUser?.emailVerified) {
      try {
        await saveWeekendTeamSlottingToFirestore(updatedWeekend, firebaseUser.uid);
      } catch {
        // Store state already updated
      }
    }
    flashNotice(
      `Team slotting for ${formatWeekendTitleName(weekend.startDate)} synced with Pillar 1.`
    );
  };

  const toggleWorkshopperCheck = (
    profileId: string,
    field:
      | 'allThreeSetsWritten'
      | 'activePresenterPast12m'
      | 'workshoppersWorkshopDone'
      | 'activeInSharingGroup'
      | 'zetAndNationalConfirmed',
    currentVal: boolean
  ) => {
    if (!canManage) return;
    setWorkshopperOverrides((prev) => ({
      ...prev,
      [profileId]: {
        ...(prev[profileId] ?? {}),
        [field]: !currentVal,
      },
    }));
  };

  const openProgressionPairing = (
    row: TeamHeartbeatRow,
    targetSet: 'set_2' | 'set_3'
  ) => {
    const draft = createPrefilledPairingDraft({
      menteeName: row.displayName,
      menteeProfileId: row.profileId || row.id,
      menteeEntityType: row.entityType,
      talkSet: targetSet,
    });
    setActivePairing(draft);
    setIsDraftNewPairing(true);
    setPairingModalOpen(true);
  };

  const openAssignForWorkshopper = (ws: CertifiedWorkshopperRecord) => {
    const draft = createPrefilledPairingDraft({
      menteeName: '',
      talkSet: 'set_1',
      workshopperName: ws.coupleName,
      workshopperProfileId: ws.profileId,
      workshopperUid: ws.ownerUid,
    });
    setActivePairing(draft);
    setIsDraftNewPairing(true);
    setPairingModalOpen(true);
  };

  return (
    <div className="space-y-8 pb-12">
      {/* ====================================================================
          SECTION 1: SHARED ROLE DASHBOARD HERO (BANNER + 4-CHIP PULSE + 10/10)
      ==================================================================== */}
      <RoleDashboardHero
        profile={myProfile}
        originalWeekend={myOriginalWeekend}
        onOpenWeekendDetail={(id) => setDetailWeekendId(id)}
        ariaLabel="Pillar 2 Teams and Formation Hero"
        heroGridClassName="p1-hero-grid"
        sustainBorderedWidget
        leftSlot={
          <div className="space-y-4">
            {/* Pillar 2 Main Widget: Pre-Team Discernment & Team Readiness */}
            <AdaptiveWidgetCard
              title="pre-team discernment & team readiness"
              category="Pillar 2 · Teams & Formation"
              subtitle="KO1 · KO2 · ZET discernment pipeline and active team readiness"
              icon={<Users className="h-5 w-5" />}
              iconContainerClass="bg-[#CB333B]/10 text-[#CB333B]"
              accent="red"
              metrics={[
                { value: pulseCounts.preTeamsInPipeline, label: 'Pre-Teams', tone: 'gold' },
                { value: pulseCounts.activePresentingTeams, label: 'Active Teams', tone: 'teal' },
                {
                  value: pillarSubmissions.filter(
                    (s) => s.status === 'pending' && s.pillarRole === 'pillar_teams'
                  ).length,
                  label: 'Co-Approvals',
                  tone: 'red',
                },
              ]}
              modalMaxWidthClass="sm:max-w-2xl"
              inlineClassName="border-0 bg-transparent shadow-none"
            >
            <Card className="rounded-2xl border border-gray-200 bg-white p-5 space-y-4">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#CB333B]">
                    Pillar 2 · Teams &amp; Formation Studio
                  </p>
                  <h2 className="mt-0.5 font-heading text-xl font-medium tracking-tight text-[#53565A] lowercase sm:text-2xl">
                    shepherding &amp; formation home
                  </h2>
                  <p className="mt-1 text-xs text-[#53565A]/75">
                    Growing new Presenting Teams from discernment through AO2019 workshopping,
                    while keeping every active team&apos;s heart burning in love and fidelity.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {syncNotice && (
                    <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-800">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {syncNotice}
                    </span>
                  )}
                  {!canManage && myAssignedPairings.length > 0 && (
                    <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#00A3AD]/30 bg-[#00A3AD]/10 px-2.5 py-1 text-xs font-semibold text-[#007a82]">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      Workshopper ({myAssignedPairings.length})
                    </span>
                  )}
                  {!canManage && myAssignedPairings.length === 0 && (
                    <span className="text-xs font-medium text-[#53565A]/70">
                      View-only · Pillar 2 &amp; ZET
                    </span>
                  )}
                </div>
              </div>

              {/* 4-Chip "Team Health Pulse" Strip */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => handleSelectPulseChip('preteams')}
                  className={`group flex items-center justify-between rounded-xl border p-3.5 text-left transition-all cursor-pointer ${
                    pulseFilter === 'preteams'
                      ? 'border-[#CB333B] bg-[#FFF8F6] shadow-xs ring-1 ring-[#CB333B]/20'
                      : 'border-gray-200 bg-[#FAFAF8] hover:border-[#CB333B]/40 hover:bg-white'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#53565A]/75">Pre-Teams in Pipeline</p>
                    <p className="mt-1 font-heading text-2xl font-bold text-[#53565A] tabular-nums">
                      {pulseCounts.preTeamsInPipeline}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#53565A]/65 truncate">
                      Discerned · Kick-Off 1 &amp; 2 · Ready
                    </p>
                  </div>
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#CB333B]/10 text-[#CB333B]">
                    <UserPlus className="h-4 w-4" />
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => handleSelectPulseChip('workshopping')}
                  className={`group flex items-center justify-between rounded-xl border p-3.5 text-left transition-all cursor-pointer ${
                    pulseFilter === 'workshopping'
                      ? 'border-[#00A3AD] bg-[#F2FBFC] shadow-xs ring-1 ring-[#00A3AD]/20'
                      : 'border-gray-200 bg-[#FAFAF8] hover:border-[#00A3AD]/45 hover:bg-white'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#53565A]/75">
                      Writing &amp; Workshopping
                    </p>
                    <p className="mt-1 font-heading text-2xl font-bold text-[#007a82] tabular-nums">
                      {pulseCounts.writingAndWorkshopping}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#53565A]/65 truncate">
                      Rookies &amp; teams drafting Sets 1–3
                    </p>
                  </div>
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#00A3AD]/10 text-[#007a82]">
                    <BookOpenCheck className="h-4 w-4" />
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => handleSelectPulseChip('active_teams')}
                  className={`group flex items-center justify-between rounded-xl border p-3.5 text-left transition-all cursor-pointer ${
                    pulseFilter === 'active_teams'
                      ? 'border-emerald-600 bg-emerald-50/50 shadow-xs ring-1 ring-emerald-600/20'
                      : 'border-gray-200 bg-[#FAFAF8] hover:border-emerald-400 hover:bg-white'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#53565A]/75">
                      Active Presenting Teams
                    </p>
                    <p className="mt-1 font-heading text-2xl font-bold text-emerald-700 tabular-nums">
                      {pulseCounts.activePresentingTeams}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#53565A]/65 truncate">
                      Active Couples &amp; Presenting Priests
                    </p>
                  </div>
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
                    <Heart className="h-4 w-4" />
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => handleSelectPulseChip('needs_warmth')}
                  className={`group flex items-center justify-between rounded-xl border p-3.5 text-left transition-all cursor-pointer ${
                    pulseFilter === 'needs_warmth'
                      ? 'border-[#F0B323] bg-[#FFFBEB] shadow-xs ring-1 ring-[#F0B323]/30'
                      : 'border-gray-200 bg-[#FAFAF8] hover:border-[#F0B323] hover:bg-white'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#53565A]/75">
                      Needs Warmth / Recharge
                    </p>
                    <p className="mt-1 font-heading text-2xl font-bold text-amber-800 tabular-nums">
                      {pulseCounts.needsWarmthOrRecharge}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#53565A]/65 truncate">
                      Approaching 12m or missed meetings
                    </p>
                  </div>
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#F0B323]/20 text-amber-800">
                    <Flame className="h-4 w-4" />
                  </div>
                </button>
              </div>
            </Card>
            </AdaptiveWidgetCard>

            {/* Certified Workshopper Quick-Launch Banner (only for non-Pillar-2 Workshoppers) */}
            {!canManage && myAssignedPairings.length > 0 && (
              <div className="rounded-2xl border border-[#00A3AD]/30 bg-[#F2FBFC] p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-xs font-semibold text-[#007a82]">
                      Your Assigned Workshopping Pairings
                    </p>
                    <p className="mt-0.5 text-xs text-[#53565A]/80">
                      Click any pairing below to log AO2019 workshopping sessions and check off
                      drafted talks.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {myAssignedPairings.map((p) => (
                      <Button
                        key={p.id}
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setActivePairing(p);
                          setIsDraftNewPairing(false);
                          setPairingModalOpen(true);
                        }}
                      >
                        <BookOpenCheck className="h-3.5 w-3.5 text-[#00A3AD]" />
                        {p.menteeName} ({p.talkSet.replace('_', ' ').toUpperCase()})
                      </Button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        }
      />

      {/* ====================================================================
          SECTION 2: WORKBENCH A — "GROWING NEW TEAMS"
      ==================================================================== */}
      <section id="workbench-growing" className="space-y-6">
        <div className="flex flex-col gap-1 border-b border-gray-200 pb-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#CB333B]">
              Workbench A
            </p>
            <h3 className="font-heading text-xl font-medium text-[#53565A]">
              growing new teams
            </h3>
          </div>
          <p className="text-xs text-[#53565A]/70">
            Pre-Team discernment, National Deeper gateway, Certified Workshoppers &amp; AO2019 talk
            mentoring
          </p>
        </div>

        {/* A. Pre-Team Pipeline & National Deeper Weekend Gateway */}
        <div
          id="preteam-gateway-section"
          className="p1-below-grid grid grid-cols-1 gap-6 xl:grid-cols-12 items-start"
        >
          {/* Pre-Team Pipeline Table */}
          <div className="xl:col-span-7 min-w-0">
            <AdaptiveWidgetCard
              title="Pre-Team Discernment Pipeline"
              category="Pillar 2 · Growing New Teams"
              subtitle="Update Kick-Off dates, eligibility checkpoints, and ZET endorsement"
              icon={<Sparkles className="h-5 w-5" />}
              iconContainerClass="bg-[#CB333B]/10 text-[#CB333B]"
              accent="gold"
              metrics={[{ value: preTeamCandidates.length, label: 'Candidates', tone: 'gold' }]}
              modalMaxWidthClass="sm:max-w-3xl"
              inlineClassName="overflow-hidden"
            >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 px-5 py-4">
              <div>
                <h4 className="font-heading text-base font-semibold text-[#53565A]">
                  Pre-Team Discernment Pipeline
                </h4>
                <p className="text-xs text-[#53565A]/70">
                  Click any couple or priest to update Kick-Off dates, eligibility checkpoints, and
                  ZET endorsement.
                </p>
              </div>
              {canManage && (
                <Button
                  size="sm"
                  variant="primary"
                  onClick={() => {
                    setActivePreTeam(null);
                    setPreTeamModalOpen(true);
                  }}
                >
                  <Plus className="h-3.5 w-3.5 text-[#F0B323]" />
                  Add Pre-Team
                </Button>
              )}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-gray-100 bg-[#FAFAF8] text-[11px] font-semibold text-[#53565A]/70">
                    <th className="px-4 py-3">Couple / Priest</th>
                    <th className="px-3 py-3">Checkpoints (5)</th>
                    <th className="px-3 py-3">Stage</th>
                    <th className="px-4 py-3 text-right">Target Deeper</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {preTeamCandidates.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-5 py-10 text-center text-xs text-[#53565A]/60">
                        No pre-team candidates tracked yet.
                      </td>
                    </tr>
                  ) : (
                    preTeamCandidates.map((cand) => {
                      const checksDone = [
                        cand.catholicValidMarriage,
                        cand.dailyDialogue,
                        cand.kickOff1Done,
                        cand.kickOff2Done,
                        cand.zetEndorsed,
                      ].filter(Boolean).length;
                      const deeperBatchLabel =
                        deeperBatches.find((b) => b.id === cand.deeperBatchId)?.batchLabel ||
                        'TBD';
                      return (
                        <tr
                          key={cand.id}
                          tabIndex={0}
                          role="button"
                          onClick={() => {
                            setActivePreTeam(cand);
                            setPreTeamModalOpen(true);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              setActivePreTeam(cand);
                              setPreTeamModalOpen(true);
                            }
                          }}
                          className="cursor-pointer transition-colors hover:bg-[#FFF9F7]"
                        >
                          <td className="px-4 py-3">
                            <p className="font-semibold text-[#53565A]">{cand.coupleName}</p>
                            <p className="mt-0.5 text-[11px] text-[#53565A]/65">
                              {cand.homeParish} ·{' '}
                              {cand.entityType === 'priest' ? 'Priest' : 'Couple'}
                            </p>
                          </td>
                          <td className="px-3 py-3">
                            <div className="flex items-center gap-2">
                              <div className="flex items-center gap-1" title="Marriage · 10/10 · KO1 · KO2 · ZET">
                                {[
                                  { ok: cand.catholicValidMarriage, label: 'Valid Marriage' },
                                  { ok: cand.dailyDialogue, label: 'Daily 10/10' },
                                  { ok: cand.kickOff1Done, label: 'Kick-Off 1' },
                                  { ok: cand.kickOff2Done, label: 'Kick-Off 2' },
                                  { ok: cand.zetEndorsed, label: 'ZET Endorsed' },
                                ].map((item) => (
                                  <span
                                    key={item.label}
                                    title={`${item.label}: ${item.ok ? 'Done' : 'Pending'}`}
                                    className={`h-2.5 w-2.5 rounded-full ${
                                      item.ok ? 'bg-emerald-500' : 'bg-gray-200'
                                    }`}
                                  />
                                ))}
                              </div>
                              <span className="font-medium text-[#53565A] tabular-nums">
                                {checksDone}/5
                              </span>
                            </div>
                            <p className="mt-0.5 text-[11px] text-[#53565A]/65">
                              {cand.zetEndorsed
                                ? 'ZET Endorsed'
                                : cand.kickOff2Done
                                  ? 'Awaiting ZET Endorsement'
                                  : cand.kickOff1Done
                                    ? 'Kick-Off 2 next'
                                    : 'Kick-Off 1 next'}
                            </p>
                          </td>
                          <td className="px-3 py-3">
                            <span className="font-medium text-[#53565A]">
                              {PRETEAM_STAGE_LABEL[cand.status]}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right text-[#53565A]/80 tabular-nums">
                            {deeperBatchLabel}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
            </AdaptiveWidgetCard>
          </div>

          {/* National Deeper Weekend Gateway (NET-owned) */}
          <div className="xl:col-span-5 min-w-0">
          <AdaptiveWidgetCard
            title="national deeper weekend gateway"
            category="Pillar 2 · NET Formation"
            subtitle="Attendance & 3-part commissioning handoff"
            icon={<Compass className="h-5 w-5" />}
            iconContainerClass="bg-[#CB333B]/10 text-[#CB333B]"
            accent="red"
            metrics={[{ value: deeperBatches.length, label: 'Scheduled', tone: 'red' }]}
            modalMaxWidthClass="sm:max-w-2xl"
            inlineClassName="border-0 bg-transparent shadow-none"
          >
          <Card className="rounded-2xl border border-gray-200 bg-white shadow-xs overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 px-5 py-4">
              <div>
                <div className="flex items-center gap-2">
                  <Compass className="h-4 w-4 text-[#CB333B]" />
                  <h4 className="font-heading text-base font-semibold text-[#53565A]">
                    National Deeper Weekend Gateway
                  </h4>
                </div>
                <p className="mt-0.5 text-xs text-[#53565A]/70">
                  NET-owned Deeper Weekends · Attendance &amp; 3-part commissioning handoff.
                </p>
              </div>
              {canManage && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setActiveDeeper(null);
                    setDeeperModalOpen(true);
                  }}
                >
                  <Plus className="h-3.5 w-3.5 text-[#CB333B]" />
                  Add Batch
                </Button>
              )}
            </div>

            <div className="divide-y divide-gray-100">
              {deeperBatches.length === 0 ? (
                <p className="px-5 py-10 text-center text-xs text-[#53565A]/60">
                  No National Deeper Weekends recorded yet.
                </p>
              ) : (
                deeperBatches.map((batch) => {
                  const handoffList = Object.values(batch.attendeeHandoffs ?? {});
                  const totalAtt = handoffList.length;
                  const fullyHandedOff = handoffList.filter(
                    (a) =>
                      a.outlineProvided &&
                      Boolean(a.workshopperName) &&
                      Boolean(a.targetRookieWeekendId)
                  ).length;
                  const isPastBatch =
                    Boolean(batch.endDate) && new Date(`${batch.endDate}T23:59:59`).getTime() < nowMs;

                  return (
                    <div
                      key={batch.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => {
                        setActiveDeeper(batch);
                        setDeeperModalOpen(true);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setActiveDeeper(batch);
                          setDeeperModalOpen(true);
                        }
                      }}
                      className="cursor-pointer px-5 py-4 transition-colors hover:bg-[#FFFDF5]"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#CB333B]">
                            National (NET) · {isPastBatch ? 'Completed' : 'Upcoming'}
                          </p>
                          <p className="mt-0.5 font-semibold text-sm text-[#53565A]">
                            {batch.batchLabel}
                          </p>
                          <p className="mt-0.5 text-xs text-[#53565A]/75 tabular-nums">
                            {batch.startDate}
                            {batch.endDate ? ` to ${batch.endDate}` : ''} · {batch.venue}
                          </p>
                        </div>
                        <ArrowUpRight className="h-4 w-4 shrink-0 text-[#53565A]/45" />
                      </div>
                      <p className="mt-2 text-[11px] text-[#53565A]/75">
                        NET Team:{' '}
                        <span className="font-medium">
                          {batch.nationalPresentingCouple || 'TBD'}
                        </span>
                        {batch.nationalPresentingPriest
                          ? ` & ${batch.nationalPresentingPriest}`
                          : ''}
                      </p>
                      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#53565A]/75 tabular-nums">
                        <span>
                          Parañaque Attendees:{' '}
                          <strong className="text-[#53565A]">{totalAtt}</strong>
                        </span>
                        <span>
                          3-Part Handoff Complete:{' '}
                          <strong className="text-[#007a82]">
                            {fullyHandedOff}/{totalAtt}
                          </strong>
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </Card>
          </AdaptiveWidgetCard>
          </div>
        </div>

        {/* B. Certified Workshopper Pool & "Who Is Workshopping Whom" Pairing Matrix */}
        <AdaptiveWidgetCard
          id="workshopper-studio-section"
          title="workshopper stewardship studio"
          category="Pillar 2 · AO2019 Pairings"
          subtitle="Coordinating pairings, talk sets, and Rookie Weekend conflict checks"
          icon={<BookOpen className="h-5 w-5" />}
          iconContainerClass="bg-[#00A3AD]/12 text-[#007a82]"
          accent="teal"
          metrics={[
            { value: workshopPairings.length, label: 'Pairings', tone: 'teal' },
            { value: pulseCounts.writingAndWorkshopping, label: 'Writing', tone: 'gold' },
          ]}
          modalMaxWidthClass="sm:max-w-3xl"
          inlineClassName="border-0 bg-transparent shadow-none"
        >
        <Card className="rounded-2xl border border-gray-200 bg-white shadow-xs overflow-hidden">
          <div className="flex flex-col gap-3 border-b border-gray-100 px-5 py-4 md:flex-row md:items-center md:justify-between">
            <div>
              <h4 className="font-heading text-base font-semibold text-[#53565A]">
                Workshopper Stewardship Studio
              </h4>
              <p className="text-xs text-[#53565A]/70">
                Pillar 2 coordinates pairings in partnership with ZET — enforcing different
                Workshoppers per Set, no self-volunteering, and Rookie Weekend conflict checks.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-xl border border-gray-200 bg-[#FAFAF8] p-1">
                <button
                  type="button"
                  onClick={() => setWorkshopStudioTab('matrix')}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    workshopStudioTab === 'matrix'
                      ? 'bg-[#CB333B] text-white shadow-xs'
                      : 'text-[#53565A] hover:text-[#CB333B]'
                  }`}
                >
                  Pairing Matrix ({workshopPairings.length})
                </button>
                <button
                  type="button"
                  onClick={() => setWorkshopStudioTab('pool')}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    workshopStudioTab === 'pool'
                      ? 'bg-[#CB333B] text-white shadow-xs'
                      : 'text-[#53565A] hover:text-[#CB333B]'
                  }`}
                >
                  Certified Workshopper Pool ({workshopperPool.length})
                </button>
              </div>
              {canManage && (
                <Button
                  size="sm"
                  variant="primary"
                  onClick={() => {
                    setActivePairing(null);
                    setIsDraftNewPairing(true);
                    setPairingModalOpen(true);
                  }}
                >
                  <Plus className="h-3.5 w-3.5 text-[#F0B323]" />
                  Assign Pairing
                </Button>
              )}
            </div>
          </div>

          {workshopStudioTab === 'matrix' ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[880px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-gray-100 bg-[#FAFAF8] text-[11px] font-semibold text-[#53565A]/70">
                    <th className="px-4 py-3">Mentee Couple / Priest</th>
                    <th className="px-3 py-3">Assigned Workshopper</th>
                    <th className="px-3 py-3">Set &amp; AO2019</th>
                    <th className="px-3 py-3">Start / Last Session</th>
                    <th className="px-3 py-3">Status</th>
                    <th className="px-3 py-3">Target Rookie Weekend</th>
                    <th className="px-4 py-3 text-right">Watchdogs &amp; Alerts</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {workshopPairings.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-5 py-10 text-center text-xs text-[#53565A]/60">
                        No workshopping pairings assigned yet.
                      </td>
                    </tr>
                  ) : (
                    workshopPairings.map((p) => {
                      const progress = countChecklistProgress(p.talkSet, p.talkChecklists);
                      const watchdogs = computePairingWatchdogs(p, nowMs);
                      const conflicts = checkRookieWeekendConflicts(p, weekends, weekendTeams);
                      const mine = isAssignedWorkshopperFor(p);

                      return (
                        <tr
                          key={p.id}
                          tabIndex={0}
                          role="button"
                          onClick={() => {
                            setActivePairing(p);
                            setIsDraftNewPairing(false);
                            setPairingModalOpen(true);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              setActivePairing(p);
                              setIsDraftNewPairing(false);
                              setPairingModalOpen(true);
                            }
                          }}
                          className="cursor-pointer transition-colors hover:bg-[#F9FCFC]"
                        >
                          <td className="px-4 py-3.5">
                            <p className="font-semibold text-[#53565A]">{p.menteeName}</p>
                            <p className="mt-0.5 text-[11px] text-[#53565A]/65">
                              {p.menteeEntityType === 'priest' ? 'Priest' : 'Couple'}
                              {p.deeperCompletedDate
                                ? ` · Deeper ${p.deeperCompletedDate}`
                                : ''}
                            </p>
                          </td>
                          <td className="px-3 py-3.5">
                            <p className="font-medium text-[#53565A]">
                              {p.workshopperName || 'Unassigned'}
                            </p>
                            {mine && !canManage && (
                              <p className="mt-0.5 text-[11px] font-semibold text-[#007a82]">
                                Your mentee · Click to log session
                              </p>
                            )}
                          </td>
                          <td className="px-3 py-3.5 tabular-nums">
                            <p className="font-semibold text-[#53565A]">
                              {p.talkSet.replace('_', ' ').toUpperCase()}
                            </p>
                            <p className="mt-0.5 text-[11px] text-[#007a82]">
                              {progress.done}/{progress.total} talks ready
                            </p>
                          </td>
                          <td className="px-3 py-3.5 tabular-nums text-[#53565A]/80">
                            <p>Started {p.startDate || '—'}</p>
                            <p className="mt-0.5 text-[11px] text-[#53565A]/65">
                              Last: {p.lastSessionAt || 'None logged'}
                            </p>
                          </td>
                          <td className="px-3 py-3.5">
                            <span
                              className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold ${PAIRING_STATUS_STYLE[p.status]}`}
                            >
                              {PAIRING_STATUS_LABEL[p.status]}
                            </span>
                          </td>
                          <td className="px-3 py-3.5 tabular-nums text-[#53565A]/80">
                            <p className="font-medium text-[#53565A]">
                              {p.targetWeekendLabel || 'TBD'}
                            </p>
                            {p.targetWeekendDate && (
                              <p className="mt-0.5 text-[11px] text-[#53565A]/65">
                                {p.targetWeekendDate}
                              </p>
                            )}
                          </td>
                          <td className="px-4 py-3.5 text-right">
                            <div className="flex flex-col items-end gap-1">
                              {conflicts.length > 0 && (
                                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#CB333B]">
                                  <AlertTriangle className="h-3.5 w-3.5" />
                                  Rookie Conflict
                                </span>
                              )}
                              {watchdogs.length > 0 ? (
                                watchdogs.map((w) => (
                                  <span
                                    key={w.code}
                                    title={w.detail}
                                    className={`text-[11px] font-semibold ${
                                      w.severity === 'red' ? 'text-[#CB333B]' : 'text-amber-700'
                                    }`}
                                  >
                                    {w.label}
                                  </span>
                                ))
                              ) : conflicts.length === 0 ? (
                                <span className="text-[11px] text-emerald-700">On track</span>
                              ) : null}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          ) : (
            /* Certified Workshopper Pool Tab */
            <div className="overflow-x-auto">
              <table className="w-full min-w-[860px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-gray-100 bg-[#FAFAF8] text-[11px] font-semibold text-[#53565A]/70">
                    <th className="px-4 py-3">Certified Workshopper Couple</th>
                    <th className="px-3 py-3 text-center">All 3 Sets</th>
                    <th className="px-3 py-3 text-center">Active (12m)</th>
                    <th className="px-3 py-3 text-center">WS Workshop</th>
                    <th className="px-3 py-3 text-center">Sharing Grp</th>
                    <th className="px-3 py-3 text-center">ZET &amp; Nat&apos;l</th>
                    <th className="px-3 py-3">Mentoring Load</th>
                    {canManage && <th className="px-4 py-3 text-right">Action</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {workshopperPool.length === 0 ? (
                    <tr>
                      <td
                        colSpan={canManage ? 8 : 7}
                        className="px-5 py-10 text-center text-xs text-[#53565A]/60"
                      >
                        No 3-Setter couples indexed in the Workshopper Pool yet.
                      </td>
                    </tr>
                  ) : (
                    workshopperPool.map((ws) => {
                      const checkFields: {
                        key:
                          | 'allThreeSetsWritten'
                          | 'activePresenterPast12m'
                          | 'workshoppersWorkshopDone'
                          | 'activeInSharingGroup'
                          | 'zetAndNationalConfirmed';
                        val: boolean;
                      }[] = [
                        { key: 'allThreeSetsWritten', val: ws.allThreeSetsWritten },
                        { key: 'activePresenterPast12m', val: ws.activePresenterPast12m },
                        { key: 'workshoppersWorkshopDone', val: ws.workshoppersWorkshopDone },
                        { key: 'activeInSharingGroup', val: ws.activeInSharingGroup },
                        { key: 'zetAndNationalConfirmed', val: ws.zetAndNationalConfirmed },
                      ];
                      return (
                        <tr key={ws.profileId} className="hover:bg-[#FAFAF8]">
                          <td className="px-4 py-3">
                            <p className="font-semibold text-[#53565A]">{ws.coupleName}</p>
                            <p className="mt-0.5 text-[11px] text-[#53565A]/65">{ws.homeParish}</p>
                          </td>
                          {checkFields.map((f) => (
                            <td key={f.key} className="px-3 py-3 text-center">
                              <input
                                type="checkbox"
                                checked={f.val}
                                disabled={!canManage}
                                onChange={() => toggleWorkshopperCheck(ws.profileId, f.key, f.val)}
                                className="h-4 w-4 accent-[#00A3AD] cursor-pointer disabled:cursor-default"
                              />
                            </td>
                          ))}
                          <td className="px-3 py-3 tabular-nums">
                            {ws.activeMenteeCount > 0 ? (
                              <span
                                className={`font-semibold ${
                                  ws.activeMenteeCount >= 2 ? 'text-amber-800' : 'text-[#007a82]'
                                }`}
                              >
                                Mentoring: {ws.activeMenteeCount}{' '}
                                {ws.activeMenteeCount === 1 ? 'couple' : 'couples'}
                              </span>
                            ) : (
                              <span className="font-medium text-emerald-700">Available</span>
                            )}
                          </td>
                          {canManage && (
                            <td className="px-4 py-3 text-right">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => openAssignForWorkshopper(ws)}
                              >
                                Assign Mentee
                              </Button>
                            </td>
                          )}
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          )}
        </Card>
        </AdaptiveWidgetCard>
      </section>

      {/* ====================================================================
          SECTION 3: WORKBENCH B — "KEEPING HEARTS BURNING"
      ==================================================================== */}
      <section id="workbench-burning" className="space-y-6">
        <div className="flex flex-col gap-1 border-b border-gray-200 pb-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#CB333B]">
              Workbench B
            </p>
            <h3 className="font-heading text-xl font-medium text-[#53565A]">
              keeping hearts burning
            </h3>
          </div>
          <p className="text-xs text-[#53565A]/70">
            Active team heartbeat, warm accompaniment, Team Community Meetings &amp; Set progression
          </p>
        </div>

        {/* Active Team Roster & "Heartbeat" Table */}
        <AdaptiveWidgetCard
          title="active team roster & heartbeat"
          category="Pillar 2 · Keeping Hearts Burning"
          subtitle="AO 2019 talk readiness, presentation history, Rookie affirmations & warm check-ins"
          icon={<Heart className="h-5 w-5" />}
          iconContainerClass="bg-[#CB333B]/10 text-[#CB333B]"
          accent="red"
          metrics={[
            { value: pulseCounts.activePresentingTeams, label: 'Active', tone: 'emerald' },
            { value: pulseCounts.ao2019UpdatedTeams, label: 'AO 2019', tone: 'gold' },
          ]}
          modalMaxWidthClass="sm:max-w-3xl"
          inlineClassName="border-0 bg-transparent shadow-none"
        >
        <Card className="rounded-2xl border border-gray-200 bg-white shadow-xs overflow-hidden">
          <div className="flex flex-col gap-3 border-b border-gray-100 px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h4 className="font-heading text-base font-semibold text-[#53565A]">
                Active Team Roster &amp; Heartbeat ({filteredHeartbeatRows.length})
              </h4>
              <p className="text-xs text-[#53565A]/70">
                Click any Presenting Couple or Priest to view AO 2019 talk updates, presentation
                history, Rookie affirmations, and send a warm check-in.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative w-full sm:w-56">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#53565A]/50" />
                <Input
                  value={heartbeatSearch}
                  onChange={(e) => setHeartbeatSearch(e.target.value)}
                  placeholder="Search couple, priest, parish..."
                  className="h-9 pl-8 text-xs"
                />
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { key: 'all', label: 'All' },
                    { key: 'active', label: 'Active' },
                    { key: 'ao2019', label: 'AO 2019 Updated' },
                    { key: 'needs_warmth', label: 'Needs Warmth' },
                    { key: 'on_leave', label: 'Non-Active / Leave' },
                    { key: 'emeritus', label: 'Emeritus' },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.key}
                    type="button"
                    onClick={() => setHeartbeatFilter(f.key)}
                    className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                      heartbeatFilter === f.key
                        ? 'bg-[#CB333B] text-white'
                        : 'border border-gray-200 bg-white text-[#53565A] hover:bg-gray-50'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-gray-100 bg-[#FAFAF8] text-[11px] font-semibold text-[#53565A]/70">
                  <th className="px-4 py-3">Presenting Couple / Priest</th>
                  <th className="px-3 py-3">Qualified Sets &amp; AO 2019</th>
                  <th className="px-3 py-3">Last Presented</th>
                  <th className="px-3 py-3">Team Meetings</th>
                  <th className="px-3 py-3">Next Scheduled</th>
                  <th className="px-4 py-3 text-right">Status &amp; Warmth Pulse</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredHeartbeatRows.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-10 text-center text-xs text-[#53565A]/60">
                      No presenting teams match this filter.
                    </td>
                  </tr>
                ) : (
                  filteredHeartbeatRows.map((row) => (
                    <tr
                      key={row.id}
                      tabIndex={0}
                      role="button"
                      onClick={() => setActiveHeartbeatTeam(row)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setActiveHeartbeatTeam(row);
                        }
                      }}
                      className="cursor-pointer transition-colors hover:bg-[#FFFBF2]"
                    >
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <p className="font-semibold text-[#53565A]">{row.displayName}</p>
                          {row.presentingTeamStatus === 'active_bicol' && (
                            <span className="rounded-full bg-[#00A3AD]/12 px-2 py-0.5 text-[10px] font-semibold text-[#007a82]">
                              Bicol
                            </span>
                          )}
                          {row.workshopperStatus === 'facilitator' && (
                            <span className="rounded-full bg-sky-100 px-2 py-0.5 text-[10px] font-semibold text-sky-800">
                              WS Facilitator
                            </span>
                          )}
                          {row.workshopperStatus === 'attended' && (
                            <span className="rounded-full bg-sky-50 px-2 py-0.5 text-[10px] font-semibold text-sky-700">
                              WS Certified
                            </span>
                          )}
                          {row.workshopperStatus === 'invited' && (
                            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">
                              WS Invited
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-[11px] text-[#53565A]/65">
                          {row.entityType === 'priest' ? 'Presenting Priest' : 'Presenting Couple'}{' '}
                          · {row.homeParish}
                          {row.presentingSetCounts ? ` · Tally ${row.presentingSetCounts}` : ''}
                        </p>
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex flex-wrap items-center gap-1">
                          <span className="font-medium text-[#53565A]">
                            {row.setsWritten.length > 0
                              ? row.setsWritten.map((s) => s.replace('_', ' ').toUpperCase()).join(' · ')
                              : 'Discernment / Set 1'}
                          </span>
                          {row.writingTalkSet && (
                            <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-semibold text-[#CB333B]">
                              Writing {row.writingTalkSet.replace('set_', 'S')}
                            </span>
                          )}
                        </div>
                        {row.ao2019UpdatedSets.length > 0 ? (
                          <div className="mt-1 flex flex-wrap items-center gap-1">
                            <span className="rounded-md border border-[#F0B323]/60 bg-[#FFFDF2] px-1.5 py-0.5 text-[10px] font-semibold text-amber-900">
                              AO2019: {row.ao2019UpdatedSets.map((s) => s.replace('set_', 'S')).join(' · ')}
                            </span>
                            {row.ao2019TeamMeetingUpdated && (
                              <span className="rounded-md bg-emerald-50 px-1.5 py-0.5 text-[10px] font-medium text-emerald-700">
                                Talk Update ✓
                              </span>
                            )}
                          </div>
                        ) : (
                          <p className="mt-0.5 text-[10px] text-[#53565A]/55">
                            AO2019 update pending
                          </p>
                        )}
                      </td>
                      <td className="px-3 py-3 tabular-nums text-[#53565A]/80">
                        <p>{row.lastPresentedDate || '—'}</p>
                        {row.monthsSinceLastPresented !== null && (
                          <p className="mt-0.5 text-[11px] text-[#53565A]/60">
                            {row.monthsSinceLastPresented}m ago
                          </p>
                        )}
                      </td>
                      <td className="px-3 py-3 tabular-nums text-[#53565A]">
                        {row.teamMeetingsAttended}/{row.totalRecentMeetings} recent
                      </td>
                      <td className="px-3 py-3 text-[#53565A]/80">
                        {row.nextScheduledWeekend || 'Open to give'}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex flex-col items-end gap-1">
                          {row.presentingTeamStatus === 'non_active' ? (
                            <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                              Non-Active 2026
                            </span>
                          ) : row.needsRechargeFlag ? (
                            <span className="inline-flex items-center gap-1 rounded-md border border-[#F0B323] bg-[#FFFBEB] px-2 py-0.5 text-[11px] font-semibold text-amber-900">
                              <Flame className="h-3 w-3 text-[#F0B323]" />
                              Time to Recharge
                            </span>
                          ) : row.status === 'active' ? (
                            <span className="text-[11px] font-semibold text-emerald-700">
                              Active
                            </span>
                          ) : row.status === 'on_leave' ? (
                            <span className="text-[11px] font-semibold text-[#53565A]/70">
                              On Leave
                            </span>
                          ) : (
                            <span className="text-[11px] font-semibold text-[#53565A]/70">
                              Emeritus
                            </span>
                          )}
                          {row.missedMeetingsFlag && row.presentingTeamStatus !== 'non_active' && (
                            <span className="text-[11px] font-medium text-amber-700">
                              Gentle connection check-in
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>
        </AdaptiveWidgetCard>

        {/* Team Community Meetings & Ongoing Formation + Set Progression Tracker */}
        <div className="p1-below-grid grid grid-cols-1 gap-6 xl:grid-cols-12 items-start">
          {/* Team Community Meetings & Ongoing Formation Card List */}
          <div className="xl:col-span-7 min-w-0">
          <AdaptiveWidgetCard
            title="team community meetings & formation"
            category="Pillar 2 · Ongoing Formation"
            subtitle="10/10 & Emmaus gatherings, enrichments, and Harana sweeps"
            icon={<CalendarDays className="h-5 w-5" />}
            iconContainerClass="bg-[#00A3AD]/12 text-[#007a82]"
            accent="teal"
            metrics={[{ value: formationEvents.length, label: 'Gatherings', tone: 'teal' }]}
            modalMaxWidthClass="sm:max-w-2xl"
            inlineClassName="border-0 bg-transparent shadow-none"
          >
          <Card className="rounded-2xl border border-gray-200 bg-white shadow-xs overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 px-5 py-4">
              <div>
                <h4 className="font-heading text-base font-semibold text-[#53565A]">
                  Team Community Meetings &amp; Ongoing Formation
                </h4>
                <p className="text-xs text-[#53565A]/70">
                  10/10 &amp; Emmaus gatherings, Daylong Team Enrichments, Harana / Deeper Sweeps,
                  and Workshopper&apos;s Workshops.
                </p>
              </div>
              {canManage && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setActiveFormationEvent(null);
                    setEventModalOpen(true);
                  }}
                >
                  <Plus className="h-3.5 w-3.5 text-[#CB333B]" />
                  Schedule Gathering
                </Button>
              )}
            </div>

            <div className="divide-y divide-gray-100">
              {formationEvents.length === 0 ? (
                <p className="px-5 py-10 text-center text-xs text-[#53565A]/60">
                  No Team Community Meetings or formation events scheduled yet.
                </p>
              ) : (
                formationEvents.map((ev) => (
                  <div
                    key={ev.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => {
                      setActiveFormationEvent(ev);
                      setEventModalOpen(true);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setActiveFormationEvent(ev);
                        setEventModalOpen(true);
                      }
                    }}
                    className="cursor-pointer px-5 py-4 transition-colors hover:bg-[#FAFAF8]"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#007a82]">
                          {EVENT_TYPE_LABELS[ev.eventType]}
                        </p>
                        <p className="mt-0.5 text-sm font-semibold text-[#53565A]">{ev.title}</p>
                        <p className="mt-0.5 text-xs text-[#53565A]/75 tabular-nums">
                          {ev.date} · {ev.venue}
                          {ev.facilitator ? ` · Facilitated by ${ev.facilitator}` : ''}
                        </p>
                      </div>
                      <span className="shrink-0 text-xs font-semibold text-[#53565A] tabular-nums">
                        {ev.attendeeNames.length} attending
                      </span>
                    </div>
                    {ev.theme && (
                      <p className="mt-1.5 text-xs text-[#53565A]/75 line-clamp-2">
                        Theme: {ev.theme}
                      </p>
                    )}
                  </div>
                ))
              )}
            </div>
          </Card>
          </AdaptiveWidgetCard>
          </div>

          {/* Set Progression & "Adminization" Tracker */}
          <div className="xl:col-span-5 min-w-0">
          <AdaptiveWidgetCard
            title="set progression & adminization"
            category="Pillar 2 · Canonical Milestones"
            subtitle="Set 1 → Set 2 and Set 2 → Set 3 / Admin discernment"
            icon={<Award className="h-5 w-5" />}
            iconContainerClass="bg-[#F0B323]/20 text-[#8C6400]"
            accent="gold"
            metrics={[
              { value: progressionCandidates.set2Ready.length, label: 'Set 2 Ready', tone: 'gold' },
              { value: progressionCandidates.set3AdminReady.length, label: 'Set 3 / Admin', tone: 'red' },
            ]}
            modalMaxWidthClass="sm:max-w-2xl"
            inlineClassName="border-0 bg-transparent shadow-none"
          >
          <Card className="rounded-2xl border border-gray-200 bg-white shadow-xs overflow-hidden">
            <div className="border-b border-gray-100 px-5 py-4">
              <div className="flex items-center gap-2">
                <Award className="h-4 w-4 text-[#CB333B]" />
                <h4 className="font-heading text-base font-semibold text-[#53565A]">
                  Set Progression &amp; &ldquo;Adminization&rdquo; Tracker
                </h4>
              </div>
              <p className="mt-0.5 text-xs text-[#53565A]/70">
                Canonical milestones for Set 1 → Set 2 and Set 2 → Set 3 / Admin discernment.
              </p>
            </div>

            <div className="divide-y divide-gray-100 p-5 space-y-5">
              {/* Set 1 -> Set 2 */}
              <div className="space-y-2.5">
                <div>
                  <p className="text-xs font-semibold text-[#53565A]">
                    Eligible for Set 1 → Set 2 ({progressionCandidates.set2Ready.length})
                  </p>
                  <p className="text-[11px] text-[#53565A]/65">
                    Presented Set 1 ≥2× in 2 years with 3rd Setter recommendation.
                  </p>
                </div>
                {progressionCandidates.set2Ready.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-gray-200 p-3 text-[11px] text-[#53565A]/60">
                    No teams currently queued for Set 2 progression.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {progressionCandidates.set2Ready.map((row) => (
                      <div
                        key={row.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-gray-100 bg-[#FAFAF8] p-3"
                      >
                        <div>
                          <p className="text-xs font-semibold text-[#53565A]">{row.displayName}</p>
                          <p className="text-[11px] text-[#53565A]/70">{row.progressionDetail}</p>
                        </div>
                        {canManage && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => openProgressionPairing(row, 'set_2')}
                          >
                            Start Set 2 Pairing
                          </Button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Set 2 -> Set 3 / Admin */}
              <div className="space-y-2.5 pt-4">
                <div>
                  <p className="text-xs font-semibold text-[#53565A]">
                    Eligible for Set 2 → Set 3 / Admin ({progressionCandidates.set3AdminReady.length})
                  </p>
                  <p className="text-[11px] text-[#53565A]/65">
                    Set 1 ≥2× + Set 2 ≥3× with unanimous team discernment.
                  </p>
                </div>
                {progressionCandidates.set3AdminReady.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-gray-200 p-3 text-[11px] text-[#53565A]/60">
                    No teams currently queued for Set 3 / Adminization.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {progressionCandidates.set3AdminReady.map((row) => (
                      <div
                        key={row.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-gray-100 bg-[#FAFAF8] p-3"
                      >
                        <div>
                          <p className="text-xs font-semibold text-[#53565A]">{row.displayName}</p>
                          <p className="text-[11px] text-[#53565A]/70">{row.progressionDetail}</p>
                        </div>
                        {canManage && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => openProgressionPairing(row, 'set_3')}
                          >
                            Start Set 3 Pairing
                          </Button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </Card>
          </AdaptiveWidgetCard>
          </div>
        </div>

        {/* Existing Pillar 2 Co-Approver Queue & Collapsible Rookie Affirmation Tracker */}
        <TeamChangeCoApprovalQueue />

        <AdaptiveWidgetCard
          title="rookie weekend affirmations & evaluations"
          category="Pillar 2 · Celebrating Rookies"
          subtitle="Affirmation letters and Observing Admin evaluations"
          icon={<Sparkles className="h-5 w-5" />}
          iconContainerClass="bg-[#CB333B]/10 text-[#CB333B]"
          accent="red"
          metrics={[{ value: rookieWeekendRecords.length, label: 'Records', tone: 'gold' }]}
          modalMaxWidthClass="sm:max-w-3xl"
          inlineClassName="border-0 bg-transparent shadow-none"
        >
        <Card className="rounded-2xl border border-gray-200 bg-white overflow-hidden">
          <button
            type="button"
            onClick={() => setShowRookieTracker((v) => !v)}
            className="flex w-full items-center justify-between px-5 py-3.5 text-left transition-colors hover:bg-[#FAFAF8] cursor-pointer"
          >
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#CB333B]" />
              <span className="font-heading text-sm font-semibold text-[#53565A]">
                Rookie Weekend Affirmations &amp; Observing Admin Evaluations (
                {rookieWeekendRecords.length})
              </span>
            </div>
            {showRookieTracker ? (
              <ChevronUp className="h-4 w-4 text-[#53565A]/60" />
            ) : (
              <ChevronDown className="h-4 w-4 text-[#53565A]/60" />
            )}
          </button>
          {showRookieTracker && (
            <div className="border-t border-gray-100 p-4">
              <RookieWeekendTrackerCard canManage={canManage} />
            </div>
          )}
        </Card>
        </AdaptiveWidgetCard>
      </section>

      {/* ====================================================================
          SECTION 4: UPCOMING WEEKEND TEAM SLOTTING & FORMATION LIBRARY
      ==================================================================== */}
      <AdaptiveWidgetCard
        id="workbench-slotting"
        title="upcoming weekend team slotting & library"
        category="Pillar 2 · Slotting & Outlines"
        subtitle="Slot the 5 canonical presenting roles and access AO2019 outlines"
        icon={<CalendarDays className="h-5 w-5" />}
        iconContainerClass="bg-[#CB333B]/10 text-[#CB333B]"
        accent="red"
        metrics={[
          { value: upcomingWeekends.length, label: 'Weekends', tone: 'red' },
          { value: 'AO2019', label: 'Library', tone: 'teal' },
        ]}
        modalMaxWidthClass="sm:max-w-3xl"
        inlineClassName="border-0 bg-transparent shadow-none"
      >
      <section className="space-y-6 p-4 lg:p-0">
        <div className="flex flex-col gap-1 border-b border-gray-200 pb-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#CB333B]">
              Section 4 · Slotting &amp; Formation Library
            </p>
            <h3 className="font-heading text-xl font-medium text-[#53565A]">
              upcoming weekend team slotting
            </h3>
          </div>
          <p className="text-xs text-[#53565A]/70">
            Click any upcoming Weekend to slot the 5 canonical roles — automatically synced with
            Pillar 1&apos;s Weekend Info Card
          </p>
        </div>

        {/* Upcoming Weekend Team Slotting Matrix */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {upcomingWeekends.map((wk) => {
            const team = resolveWeekendPresentingTeam(wk, weekendTeams);
            const wkAvail = presenterAvailabilities.filter((a) => a.weekendId === wk.id);
            const filledSlots = [
              team.presentingCouple1,
              team.presentingCouple2,
              team.presentingCouple3,
              team.adminCouple,
              team.presentingPriest,
            ].filter(Boolean).length;

            return (
              <div
                key={wk.id}
                role="button"
                tabIndex={0}
                onClick={() => setSlottingWeekend(wk)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSlottingWeekend(wk);
                  }
                }}
                className="group cursor-pointer rounded-2xl border border-gray-200 bg-white p-5 shadow-xs transition-all hover:border-[#CB333B]/45 hover:shadow-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 text-[11px] font-semibold text-[#53565A]/70 tabular-nums">
                      <CalendarDays className="h-3.5 w-3.5 text-[#CB333B]" />
                      <span>{wk.startDate}</span>
                    </div>
                    <h4 className="mt-1 font-heading text-base font-semibold text-[#53565A] group-hover:text-[#CB333B]">
                      {formatWeekendTitleName(wk.startDate)} Weekend
                    </h4>
                    <p className="text-xs text-[#53565A]/70">{wk.venueName}</p>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <span
                      className={`inline-flex items-center gap-1 text-[11px] font-semibold ${
                        wk.pillar2Synced ? 'text-emerald-700' : 'text-amber-700'
                      }`}
                    >
                      <Link2 className="h-3.5 w-3.5" />
                      {wk.pillar2Synced ? 'Synced w/ Pillar 1' : 'Pending Pillar 1 Sync'}
                    </span>
                    <span className="text-[11px] text-[#53565A]/70 tabular-nums">
                      {filledSlots}/5 roles slotted
                    </span>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2 text-xs">
                  <div className="rounded-lg bg-[#FAFAF8] px-3 py-2">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-[#53565A]/60">
                      1st Setter
                    </span>
                    <p className="font-medium text-[#53565A] truncate">
                      {team.presentingCouple1 || 'Open slot'}
                    </p>
                  </div>
                  <div className="rounded-lg bg-[#FAFAF8] px-3 py-2">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-[#53565A]/60">
                      2nd Setter
                    </span>
                    <p className="font-medium text-[#53565A] truncate">
                      {team.presentingCouple2 || 'Open slot'}
                    </p>
                  </div>
                  <div className="rounded-lg bg-[#FAFAF8] px-3 py-2">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-[#53565A]/60">
                      3rd Setter (Mentor)
                    </span>
                    <p className="font-medium text-[#53565A] truncate">
                      {team.presentingCouple3 || 'Open slot'}
                    </p>
                  </div>
                  <div className="rounded-lg bg-[#FAFAF8] px-3 py-2">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-[#53565A]/60">
                      Weekend Admin Couple
                    </span>
                    <p className="font-medium text-[#53565A] truncate">
                      {team.adminCouple || 'Open slot'}
                    </p>
                  </div>
                  <div className="rounded-lg bg-[#FAFAF8] px-3 py-2 sm:col-span-2">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-[#53565A]/60">
                      Presenting Priest
                    </span>
                    <p className="font-medium text-[#53565A] truncate">
                      {team.presentingPriest || 'Open slot'}
                    </p>
                  </div>
                </div>

                {/* Live "Give a Weekend" Availability Summary */}
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 pt-3 text-[11px]">
                  <span className="inline-flex items-center gap-1.5 font-medium text-[#007a82]">
                    <HandHeart className="h-3.5 w-3.5" />
                    {wkAvail.length > 0
                      ? `${wkAvail.length} "Give a Weekend" ${
                          wkAvail.length === 1 ? 'submission' : 'submissions'
                        }: ${wkAvail
                          .slice(0, 2)
                          .map((a) => a.presenterName)
                          .join(', ')}${wkAvail.length > 2 ? ` +${wkAvail.length - 2}` : ''}`
                      : 'No "Give a Weekend" volunteers yet'}
                  </span>
                  <span className="font-semibold text-[#CB333B]">
                    {canManage ? 'Edit Slotting →' : 'View Team →'}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Formation Library Quick Links */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <Link
            href="/library"
            className="group flex items-start justify-between gap-3 rounded-2xl border border-gray-200 bg-white p-4 transition-all hover:border-[#CB333B]/45 hover:shadow-xs"
          >
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-[#CB333B]">
                <BookOpenCheck className="h-4 w-4" />
                <span className="text-xs font-semibold">AO2019 Weekend Talk Outlines</span>
              </div>
              <p className="text-xs text-[#53565A]/75">
                Canonical outlines for Sets 1, 2, 3 and Presenting Priests in strict AO2019
                fidelity.
              </p>
            </div>
            <ArrowUpRight className="h-4 w-4 shrink-0 text-[#53565A]/45 group-hover:text-[#CB333B]" />
          </Link>

          <Link
            href="/library"
            className="group flex items-start justify-between gap-3 rounded-2xl border border-gray-200 bg-white p-4 transition-all hover:border-[#00A3AD]/50 hover:shadow-xs"
          >
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-[#007a82]">
                <BookOpen className="h-4 w-4" />
                <span className="text-xs font-semibold">Workshopper&apos;s Manual</span>
              </div>
              <p className="text-xs text-[#53565A]/75">
                Workshopping standards, accompaniment covenant, and talk readiness review guides.
              </p>
            </div>
            <ArrowUpRight className="h-4 w-4 shrink-0 text-[#53565A]/45 group-hover:text-[#007a82]" />
          </Link>

          <Link
            href="/library"
            className="group flex items-start justify-between gap-3 rounded-2xl border border-gray-200 bg-white p-4 transition-all hover:border-[#F0B323] hover:shadow-xs"
          >
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-amber-800">
                <Users className="h-4 w-4" />
                <span className="text-xs font-semibold">Team Building Guidelines</span>
              </div>
              <p className="text-xs text-[#53565A]/75">
                Pre-Team discernment criteria, Kick-Off 1 &amp; 2 syllabus, Deeper gateway &amp; Set
                progression.
              </p>
            </div>
            <ArrowUpRight className="h-4 w-4 shrink-0 text-[#53565A]/45 group-hover:text-amber-800" />
          </Link>
        </div>
      </section>
      </AdaptiveWidgetCard>

      {/* ====================================================================
          CROSS-PILLAR INTERCONNECTION (READ-ONLY)
      ==================================================================== */}
      <CrossPillarHandoffs currentPillar="teams" />

      {/* ====================================================================
          INTERACTIVE DOSSIER MODALS (Standardized top-right ✕, Esc dismissible)
      ==================================================================== */}
      <WeekendDetailModal
        weekendId={detailWeekendId}
        canEdit={canManage}
        onClose={() => setDetailWeekendId(null)}
      />

      <PreTeamDossierModal
        open={preTeamModalOpen}
        candidate={activePreTeam}
        deeperBatches={deeperBatches}
        canEdit={canManage}
        isZet={isZet}
        actorName={actorName}
        onClose={() => {
          setPreTeamModalOpen(false);
          setActivePreTeam(null);
        }}
        onSave={handleSavePreTeam}
        onDelete={canManage ? handleDeletePreTeam : undefined}
      />

      <DeeperRosterModal
        open={deeperModalOpen}
        batch={activeDeeper}
        preTeamCandidates={preTeamCandidates}
        upcomingWeekends={upcomingWeekends}
        canEdit={canManage}
        onClose={() => {
          setDeeperModalOpen(false);
          setActiveDeeper(null);
        }}
        onSave={handleSaveDeeperBatch}
        onLaunchSet1Pairing={handleLaunchSet1PairingFromDeeper}
      />

      <WorkshopPairingModal
        open={pairingModalOpen}
        pairing={activePairing}
        allPairings={workshopPairings}
        workshopperPool={workshopperPool}
        weekends={weekends}
        weekendTeams={weekendTeams}
        sessions={activePairingSessions}
        canManagePairing={canManage}
        canLogSessions={
          canManage || (activePairing ? isAssignedWorkshopperFor(activePairing) : false)
        }
        actorName={actorName}
        actorUid={actorUid}
        actorLogRole={actorLogRole}
        nowMs={nowMs}
        onClose={() => {
          setPairingModalOpen(false);
          setActivePairing(null);
          setIsDraftNewPairing(false);
        }}
        onSavePairing={handleSavePairing}
        onUpdateChecklistAsWorkshopper={handleUpdateChecklistAsWorkshopper}
        onAddSession={handleAddWorkshopSession}
        onSendCheckIn={handleSendPairingCheckIn}
        onNotifyPostWeekendFeedback={handleNotifyPostWeekendFeedback}
        onDeletePairing={canManage ? handleDeletePairing : undefined}
      />

      <TeamHeartbeatModal
        open={Boolean(activeHeartbeatTeam)}
        team={activeHeartbeatTeam}
        canManage={canManage}
        onClose={() => setActiveHeartbeatTeam(null)}
        onSendWarmCheckIn={handleSendTeamWarmCheckIn}
      />

      <TeamEventModal
        open={eventModalOpen}
        event={activeFormationEvent}
        activeTeams={heartbeatRows}
        canEdit={canManage}
        onClose={() => {
          setEventModalOpen(false);
          setActiveFormationEvent(null);
        }}
        onSave={handleSaveFormationEvent}
        onDelete={canManage ? handleDeleteFormationEvent : undefined}
      />

      <WeekendTeamSlotModal
        open={Boolean(slottingWeekend)}
        weekend={slottingWeekend}
        weekendTeams={weekendTeams}
        availabilities={presenterAvailabilities}
        pairings={workshopPairings}
        canEdit={canManage}
        onClose={() => setSlottingWeekend(null)}
        onSave={handleSaveWeekendSlotting}
      />
    </div>
  );
}
