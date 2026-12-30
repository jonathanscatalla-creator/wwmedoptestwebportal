'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  CalendarDays,
  CheckCircle2,
  Circle,
  ClipboardCheck,
  Clock,
  Compass,
  Download,
  ExternalLink,
  RefreshCw,
  HeartHandshake,
  Hotel,
  Link2,
  Lock,
  Mail,
  MapPin,
  Pencil,
  Plus,
  Printer,
  Search,
  Sparkles,
  Upload,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { Button, Card, Input, Select } from '@/components/ui/primitives';
import { ReadOnlyBadge } from '@/components/auth/PermissionGate';
import { useFirebaseAuth } from '@/components/providers/FirebaseProvider';
import { BentoHubDashboard } from '@/components/hub/BentoHubDashboard';
import { AdaptiveWidgetCard } from '@/components/AdaptiveWidgetCard';
import { PillarFlaggedEffortsStrip } from '@/components/sustain/PillarFlaggedEffortsStrip';
import { CrossPillarHandoffs } from '@/components/CrossPillarHandoffs';
import {
  AttendeeRegistrationFormBody,
  AttendeeRegistrationModal,
} from '@/components/weekend/AttendeeRegistrationModal';
import {
  WeekendInfoEditModal,
  type WeekendInfoDraft,
} from '@/components/weekend/WeekendInfoEditModal';
import { WeekendTaskModal } from '@/components/weekend/WeekendTaskModal';
import {
  SalubongCoordinationModal,
  computePrayerCoupleCrossChecks,
} from '@/components/weekend/SalubongCoordinationModal';
import {
  OperationalFinanceModal,
  computeRegistrationFeeSummary,
} from '@/components/weekend/OperationalFinanceModal';
import { WeekendDetailModal } from '@/components/weekend/WeekendDetailModal';
import { PastWeekendsDirectory } from '@/components/weekend/PastWeekendsDirectory';
import { useCommunioStore } from '@/store/useCommunioStore';
import { usePermissions } from '@/hooks/usePermissions';
import { auth, isBootstrappedMasterZetEmail } from '@/lib/firebase';
import { SEED_WEEKENDS } from '@/lib/seed-data';
import { WWME_DOP_RETREAT_VENUES } from '@/lib/venues';
import {
  ConnectGoogleSheetsButton,
  GoogleSheetsWriteConfirmModal,
} from '@/components/sheets/GoogleSheetsConnectControls';
import {
  buildInitialRegistrationsForWeekend,
  buildInitialSalubongForWeekend,
  buildInitialTasksForWeekend,
  deleteRegistrationAcrossFirestoreAndAudit,
  deleteSalubongConfirmationInFirestore,
  deleteWeekendTaskInFirestore,
  formatModeToWeekendMode,
  getDefaultOperationalFinance,
  isLiveInFormatMode,
  markPublicWeekendApplicationStatusInFirestore,
  resolveWeekendFormatMode,
  resolveWeekendPresentingTeam,
  saveWeekendInfoToFirestore,
  subscribePublicWeekendApplications,
  subscribeWeekendPillarSubcollections,
  upsertSalubongConfirmationInFirestore,
  upsertWeekendRegistrationInFirestore,
  upsertWeekendTaskInFirestore,
} from '@/lib/weekend-pillar-sync';
import {
  isAfterNov30_2026,
  mapGoogleFormsRowToCandidate,
  matchesTombstone,
  mergeLiveCandidatesIntoStore,
  resolveWeekendIdForSheetRow,
} from '@/lib/weekend-registration-merge';
import {
  extractCandidateFirstNamesOnly,
  matchPrayerCoupleOfferInFirestore,
} from '@/lib/sustain-weekend-sync';
import { computeWeekendFeeHandoffSummary } from '@/lib/finance-stewardship-seed';
import {
  cn,
  downloadCSV,
  formatPHP,
  formatWeekendName,
  formatWeekendTitleName,
  getDaysUntilWeekend,
  getNextUpcomingWeekend,
} from '@/lib/utils';
import type {
  PrayerCoupleOffer,
  RegistrationFeeStatus,
  RegistrationPipelineStatus,
  SalubongConfirmation,
  WeekendBatch,
  WeekendOperationalFinance,
  WeekendRegistration,
  WeekendTaskItem,
} from '@/types/communio';

const FEE_STATUS_META: Record<
  RegistrationFeeStatus,
  { label: string; className: string }
> = {
  paid: { label: 'Paid', className: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  partial: { label: 'Partial', className: 'bg-amber-50 text-amber-900 border-amber-200' },
  unpaid: { label: 'Unpaid', className: 'bg-red-50 text-[#CB333B] border-red-200' },
  waived_sponsored: {
    label: 'Waived / Sponsored',
    className: 'bg-[#00A3AD]/10 text-[#007a82] border-[#00A3AD]/30',
  },
};

const PIPELINE_STATUS_META: Record<
  RegistrationPipelineStatus,
  { label: string; dotClass: string; textClass: string }
> = {
  confirmed: { label: 'Confirmed', dotClass: 'bg-emerald-600', textClass: 'text-emerald-800' },
  pending_reservation: {
    label: 'Pending Reservation',
    dotClass: 'bg-[#00A3AD]',
    textClass: 'text-[#007a82]',
  },
  rescheduled: { label: 'Rescheduled', dotClass: 'bg-amber-500', textClass: 'text-amber-800' },
  unresponsive: { label: 'Unresponsive', dotClass: 'bg-orange-500', textClass: 'text-orange-800' },
  cancelled: { label: 'Cancelled Slot', dotClass: 'bg-slate-400', textClass: 'text-slate-600' },
  // Backward-compatibility aliases for existing Firestore / seed records
  inquiry: {
    label: 'Pending Reservation',
    dotClass: 'bg-[#00A3AD]',
    textClass: 'text-[#007a82]',
  },
  waitlisted: { label: 'Rescheduled', dotClass: 'bg-amber-500', textClass: 'text-amber-800' },
};

const CURATED_WEEKEND_VENUES = WWME_DOP_RETREAT_VENUES.filter((v) => !v.historicalOnly).map(
  (v) => v.name
);

function normalizeSignUpStatus(status: RegistrationPipelineStatus): RegistrationPipelineStatus {
  if (status === 'inquiry') return 'pending_reservation';
  if (status === 'waitlisted') return 'rescheduled';
  return status;
}

const TARGET_COUPLES_CAPACITY = 15;
const MINIMUM_COUPLES_REQUIRED = 5;

export default function WeekendPillarWorkspacePage() {
  const { canEdit: checkEdit } = usePermissions();
  const {
    firebaseUser,
    portalUser,
    googleAccessToken,
    hasGoogleSheetsAccess,
    connectGoogleSheets,
    clearGoogleAccessToken,
  } = useFirebaseAuth();

  const weekends = useCommunioStore((s) => s.weekends);
  const weekendVolunteerSignups = useCommunioStore((s) => s.weekendVolunteerSignups);
  const activeRole = useCommunioStore((s) => s.activeRole);
  const claimedProfileId = useCommunioStore((s) => s.claimedProfileId);
  const communityProfiles = useCommunioStore((s) => s.communityProfiles);
  const candidates = useCommunioStore((s) => s.candidates);
  const candidatePrayerMatches = useCommunioStore((s) => s.candidatePrayerMatches);
  const preWeekendTasks = useCommunioStore((s) => s.preWeekendTasks);
  const weekendTeams = useCommunioStore((s) => s.weekendTeams);
  const sundayCommunityRsvps = useCommunioStore((s) => s.sundayCommunityRsvps);
  const salubongRsvps = useCommunioStore((s) => s.salubongRsvps);
  const prayerCoupleOffers = useCommunioStore((s) => s.prayerCoupleOffers);
  const matchPrayerCoupleOffer = useCommunioStore((s) => s.matchPrayerCoupleOffer);
  const updateWeekendMinorDetails = useCommunioStore((s) => s.updateWeekendMinorDetails);
  const updateWeekendModeConfig = useCommunioStore((s) => s.updateWeekendModeConfig);
  const updateTeamAssignment = useCommunioStore((s) => s.updateTeamAssignment);
  const upsertWeekendFeeHandoffSummary = useCommunioStore(
    (s) => s.upsertWeekendFeeHandoffSummary
  );

  const canEdit =
    checkEdit('weekends') ||
    activeRole === 'pillar_weekend' ||
    activeRole === 'zet_couple' ||
    activeRole === 'zet_priest';

  // Determine default next upcoming Weekend
  const nextUpcomingWeekend = useMemo(() => getNextUpcomingWeekend(weekends), [weekends]);
  const [selectedWeekendId, setSelectedWeekendId] = useState<string | null>(null);

  const resolvedActiveWeekend: WeekendBatch | null = useMemo(() => {
    if (selectedWeekendId) {
      const found = weekends.find((w) => w.id === selectedWeekendId);
      if (found) return found;
    }
    return nextUpcomingWeekend ?? weekends[0] ?? null;
  }, [selectedWeekendId, weekends, nextUpcomingWeekend]);

  const activeWeekend: WeekendBatch = useMemo(
    () =>
      resolvedActiveWeekend ?? {
        id: '',
        batchNumber: 0,
        theme: '',
        venueName: '',
        startDate: '',
        endDate: '',
        status: 'planning',
      },
    [resolvedActiveWeekend]
  );

  // Coordinator's Own Original Weekend Banner
  const myProfile = useMemo(
    () => communityProfiles.find((p) => p.id === claimedProfileId) ?? communityProfiles[0],
    [communityProfiles, claimedProfileId]
  );

  const myOriginalWeekend = useMemo(() => {
    const allKnown = [
      ...weekends,
      ...SEED_WEEKENDS.filter((sw) => !weekends.some((w) => w.id === sw.id)),
    ];
    if (myProfile?.batchNumber) {
      const byBatch = allKnown.find((w) => w.batchNumber === myProfile.batchNumber);
      if (byBatch) return byBatch;
    }
    return (
      allKnown.find((w) => w.status === 'completed') ??
      allKnown[0]
    );
  }, [weekends, myProfile]);

  // Sort Weekends cleanly into Upcoming vs Past for the Batch Switcher
  const { upcomingWeekends, pastWeekends } = useMemo(() => {
    const upcoming = weekends
      .filter((w) => w.status !== 'completed')
      .sort((a, b) => (a.startDate || '').localeCompare(b.startDate || ''));
    const past = weekends
      .filter((w) => w.status === 'completed')
      .sort((a, b) => (b.startDate || '').localeCompare(a.startDate || ''));
    return { upcomingWeekends: upcoming, pastWeekends: past };
  }, [weekends]);

  // Live Firestore subcollection cache keyed by weekendId
  const [remoteRegsByWeekend, setRemoteRegsByWeekend] = useState<
    Record<string, WeekendRegistration[]>
  >({});
  const [publicAppsByWeekend, setPublicAppsByWeekend] = useState<
    Record<string, WeekendRegistration[]>
  >({});
  const [remoteTasksByWeekend, setRemoteTasksByWeekend] = useState<
    Record<string, WeekendTaskItem[]>
  >({});
  const [remoteSalubongByWeekend, setRemoteSalubongByWeekend] = useState<
    Record<string, SalubongConfirmation[]>
  >({});

  // Local edits cache keyed by weekendId (used immediately for snappy optimistic UX & offline fallback)
  const removeCandidate = useCommunioStore((s) => s.removeCandidate);
  const deletedRegistrationTombstones = useCommunioStore(
    (s) => s.deletedRegistrationTombstones
  );
  const auditLogs = useCommunioStore((s) => s.auditLogs);
  const [localRegsByWeekend, setLocalRegsByWeekend] = useState<
    Record<string, WeekendRegistration[]>
  >({});
  const [deletedRegKeysByWeekend, setDeletedRegKeysByWeekend] = useState<
    Record<string, string[]>
  >({});
  const [localTasksByWeekend, setLocalTasksByWeekend] = useState<
    Record<string, WeekendTaskItem[]>
  >({});
  const [localSalubongByWeekend, setLocalSalubongByWeekend] = useState<
    Record<string, SalubongConfirmation[]>
  >({});

  const [syncNotice, setSyncNotice] = useState<string | null>(null);

  // Attach real-time Firestore listeners scoped to activeWeekend.id when signed in
  useEffect(() => {
    if (!firebaseUser || !firebaseUser.emailVerified || !activeWeekend?.id) return;
    const isBootstrappedZet = isBootstrappedMasterZetEmail(firebaseUser.email);
    const isWeekendCoordinatorOrZet =
      isBootstrappedZet ||
      portalUser?.role === 'pillar_weekend' ||
      portalUser?.role === 'zet_couple' ||
      portalUser?.role === 'zet_priest';
    const wkndId = activeWeekend.id;

    const unsubSubcollections = subscribeWeekendPillarSubcollections(
      wkndId,
      firebaseUser.uid,
      isBootstrappedZet,
      {
        isWeekendCoordinatorOrZet,
        onRegistrations: (items) => {
          setRemoteRegsByWeekend((prev) => ({ ...prev, [wkndId]: items }));
        },
        onTasks: (items) => {
          if (items.length > 0) {
            setRemoteTasksByWeekend((prev) => ({ ...prev, [wkndId]: items }));
          }
        },
        onSalubong: (items) => {
          if (items.length > 0) {
            setRemoteSalubongByWeekend((prev) => ({ ...prev, [wkndId]: items }));
          }
        },
        onError: (err, scope) => {
          if (scope === 'registrations' && String(err.code || '').includes('permission-denied')) {
            setSyncNotice(
              'Live Firestore registrations require a verified Pillar 1 or ZET Firebase account.'
            );
          }
        },
      }
    );

    // Subscribe to public /apply submissions stored in /publicWeekendApplications
    const unsubPublicApps =
      canEdit && isWeekendCoordinatorOrZet
        ? subscribePublicWeekendApplications(
            wkndId,
            (apps) => {
              setPublicAppsByWeekend((prev) => ({ ...prev, [wkndId]: apps }));
            },
            (err) => {
              const code = String(err.code || '').toLowerCase();
              if (code.includes('permission-denied')) {
                setSyncNotice(
                  'Live /apply registrations require a verified Pillar 1 or ZET Firebase account (Role Switcher previews do not bypass Firestore rules).'
                );
              }
            }
          )
        : () => {};

    return () => {
      unsubSubcollections();
      unsubPublicApps();
    };
  }, [firebaseUser, portalUser?.role, activeWeekend.id, canEdit]);

  // Resolved active lists for the selected Weekend (merges Firestore /apply intake + Pillar 1 subcollection + store without duplicates)
  const registrations = useMemo(() => {
    const id = activeWeekend.id;
    const base = localRegsByWeekend[id]
      ? localRegsByWeekend[id]
      : remoteRegsByWeekend[id] && remoteRegsByWeekend[id].length > 0
        ? remoteRegsByWeekend[id]
        : [];
    const publicApps = publicAppsByWeekend[id] ?? [];
    const fromStore = buildInitialRegistrationsForWeekend(id, candidates, candidatePrayerMatches);
    const deletedKeys = new Set(deletedRegKeysByWeekend[id] ?? []);
    const tombstoneKeySet = new Set(deletedRegistrationTombstones);

    const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    const merged: WeekendRegistration[] = [];
    const seenIds = new Set<string>();
    const seenNames = new Set<string>();

    const appendUnique = (list: WeekendRegistration[]) => {
      for (const r of list) {
        const nameKey = norm(`${r.husbandName} ${r.wifeName}`);
        if (deletedKeys.has(r.id) || (nameKey && deletedKeys.has(nameKey))) continue;
        if (
          tombstoneKeySet.size > 0 &&
          matchesTombstone(
            {
              id: r.id,
              weekendId: r.weekendId || id,
              applicantType: r.applicantType,
              husbandName: r.husbandName,
              wifeName: r.wifeName,
            },
            tombstoneKeySet
          )
        ) {
          continue;
        }
        if (seenIds.has(r.id) || (nameKey && seenNames.has(nameKey))) continue;
        seenIds.add(r.id);
        if (nameKey) seenNames.add(nameKey);
        merged.push(r);
      }
    };

    // Saved Pillar 1 coordinator registrations (/weekends/{id}/registrations) take precedence
    // over the raw /apply intake snapshot (/publicWeekendApplications) and local store entries.
    appendUnique(base);
    appendUnique(publicApps);
    appendUnique(fromStore);
    return merged;
  }, [
    activeWeekend.id,
    localRegsByWeekend,
    remoteRegsByWeekend,
    publicAppsByWeekend,
    deletedRegKeysByWeekend,
    deletedRegistrationTombstones,
    candidates,
    candidatePrayerMatches,
  ]);

  const tasks = useMemo(() => {
    const id = activeWeekend.id;
    if (localTasksByWeekend[id]) return localTasksByWeekend[id];
    if (remoteTasksByWeekend[id] && remoteTasksByWeekend[id].length > 0) {
      return remoteTasksByWeekend[id];
    }
    return buildInitialTasksForWeekend(activeWeekend, preWeekendTasks);
  }, [activeWeekend, localTasksByWeekend, remoteTasksByWeekend, preWeekendTasks]);

  const salubongConfirmations = useMemo(() => {
    const id = activeWeekend.id;
    const base: SalubongConfirmation[] = localSalubongByWeekend[id]
      ? localSalubongByWeekend[id]
      : remoteSalubongByWeekend[id] && remoteSalubongByWeekend[id].length > 0
      ? remoteSalubongByWeekend[id]
      : buildInitialSalubongForWeekend(id, sundayCommunityRsvps);

    // Merge 1-tap Salubong RSVPs from the universal Sustain the Next Weekend card
    const universalRsvps = salubongRsvps.filter((r) => r.weekendId === id);
    if (universalRsvps.length === 0) return base;

    const merged = [...base];
    for (const rsvp of universalRsvps) {
      const normalized = rsvp.displayName.toLowerCase().trim();
      const idx = merged.findIndex(
        (c) => c.id === rsvp.id || c.attendeeName.toLowerCase().trim() === normalized
      );
      if (idx >= 0) {
        merged[idx] = {
          ...merged[idx],
          confirmed: rsvp.attending,
          headcount: rsvp.headcount,
          updatedAt: rsvp.updatedAt,
        };
      } else if (rsvp.attending) {
        merged.push({
          id: rsvp.id,
          weekendId: id,
          attendeeName: rsvp.displayName,
          role: rsvp.isPrayerCouple ? 'prayer_couple' : 'community_member',
          headcount: rsvp.headcount,
          palancaReady: true,
          vigilCandleReady: true,
          confirmed: true,
          notes: 'Confirmed via 1-Tap Salubong RSVP',
          createdAt: rsvp.updatedAt,
          updatedAt: rsvp.updatedAt,
        });
      }
    }
    return merged;
  }, [
    activeWeekend.id,
    localSalubongByWeekend,
    remoteSalubongByWeekend,
    sundayCommunityRsvps,
    salubongRsvps,
  ]);

  const activeFormatMode = resolveWeekendFormatMode(activeWeekend);
  const isLiveIn = isLiveInFormatMode(activeFormatMode);
  const resolvedTeam = useMemo(
    () => resolveWeekendPresentingTeam(activeWeekend, weekendTeams),
    [activeWeekend, weekendTeams]
  );
  const operationalFinance = useMemo(
    () => getDefaultOperationalFinance(activeWeekend),
    [activeWeekend]
  );

  // Table search & filters
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | RegistrationPipelineStatus>('all');
  const [feeFilter, setFeeFilter] = useState<'all' | RegistrationFeeStatus>('all');

  // Modals state
  const [bannerDetailWeekendId, setBannerDetailWeekendId] = useState<string | null>(null);
  const [attendeeModal, setAttendeeModal] = useState<{
    open: boolean;
    mode: 'create' | 'edit';
    registration: WeekendRegistration | null;
  }>({ open: false, mode: 'create', registration: null });
  const [attendeesWidgetOpen, setAttendeesWidgetOpen] = useState(false);
  const [drillDownAttendee, setDrillDownAttendee] = useState<{
    mode: 'create' | 'edit';
    registration: WeekendRegistration | null;
  } | null>(null);
  const [taskModal, setTaskModal] = useState<{
    open: boolean;
    mode: 'create' | 'edit';
    task: WeekendTaskItem | null;
  }>({ open: false, mode: 'create', task: null });
  const [infoModalOpen, setInfoModalOpen] = useState(false);
  const [salubongModalOpen, setSalubongModalOpen] = useState(false);
  const [financeModalOpen, setFinanceModalOpen] = useState(false);
  const [viewingLetterOffer, setViewingLetterOffer] = useState<PrayerCoupleOffer | null>(null);
  const [offerCandidateDraft, setOfferCandidateDraft] = useState<Record<string, string>>({});

  // Escape-to-close for Love Letter Viewer modal
  useEffect(() => {
    if (!viewingLetterOffer) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setViewingLetterOffer(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [viewingLetterOffer]);

  const activeWeekendOffers = useMemo(
    () => prayerCoupleOffers.filter((o) => o.weekendId === activeWeekend.id),
    [prayerCoupleOffers, activeWeekend.id]
  );

  const canReadLoveLetters = canEdit || activeRole === 'presenting_team';
  const canViewFinancials =
    activeRole === 'pillar_weekend' ||
    activeRole === 'pillar_structure_finance' ||
    activeRole === 'pillar_structure' ||
    activeRole === 'zet_couple' ||
    activeRole === 'zet_priest';

  async function handleMatchPrayerCoupleOffer(offer: PrayerCoupleOffer, regId: string) {
    if (!canEdit || !regId) return;
    const reg = registrations.find((r) => r.id === regId);
    if (!reg) return;

    // RA 10173 Privacy Guardrail: share ONLY candidate first names / nicknames with Prayer Couple
    const firstNamesOnly = extractCandidateFirstNamesOnly(reg);

    matchPrayerCoupleOffer(offer.id, reg.id, firstNamesOnly);

    // Sync assigned Prayer Couple onto the attendee registration row too
    await handleSaveRegistration({
      ...reg,
      prayerCoupleName: offer.prayerCoupleName,
      updatedAt: new Date().toISOString(),
    });

    if (firebaseUser && firebaseUser.emailVerified) {
      await matchPrayerCoupleOfferInFirestore(offer.id, reg.id, reg).catch((err) =>
        console.warn('[Pillar 1] Prayer Couple match cloud sync:', err)
      );
    }

    flashNotice(
      `Matched ${offer.prayerCoupleName} to ${firstNamesOnly} (first names only shared).`
    );
  }

  const filteredRegistrations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return registrations.filter((reg) => {
      if (statusFilter !== 'all' && normalizeSignUpStatus(reg.status) !== statusFilter) return false;
      if (feeFilter !== 'all' && reg.registrationFeeStatus !== feeFilter) return false;
      if (!q) return true;
      const haystack = [
        reg.registeredBy,
        reg.husbandName,
        reg.wifeName,
        reg.cellphoneNumber,
        reg.messengerName,
        reg.prayerCoupleName,
        reg.remarks,
        reg.homeParish ?? '',
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [registrations, searchQuery, statusFilter, feeFilter]);

  const activeRegistrations = useMemo(
    () => registrations.filter((r) => r.status !== 'cancelled'),
    [registrations]
  );

  const confirmedCount = useMemo(
    () => activeRegistrations.filter((r) => r.status === 'confirmed').length,
    [activeRegistrations]
  );

  const pendingCount = useMemo(
    () =>
      activeRegistrations.filter(
        (r) => r.status === 'pending_reservation' || r.status === 'inquiry'
      ).length,
    [activeRegistrations]
  );

  const crossChecks = useMemo(
    () => computePrayerCoupleCrossChecks(registrations, salubongConfirmations),
    [registrations, salubongConfirmations]
  );

  const crossCheckByRegId = useMemo(
    () => new Map(crossChecks.map((row) => [row.registrationId, row])),
    [crossChecks]
  );

  const unconfirmedPrayerCouples = useMemo(
    () => crossChecks.filter((r) => r.status !== 'ready'),
    [crossChecks]
  );

  const feeSummary = useMemo(
    () => computeRegistrationFeeSummary(registrations, operationalFinance.perCoupleRate),
    [registrations, operationalFinance.perCoupleRate]
  );

  // One-Way Confidentiality Handoff: publish sanitized, zero-PII reservation fee &
  // sponsorship counters from Pillar 1 so Finance's 1/4 Weekend Financial Pulse stays live.
  useEffect(() => {
    if (!activeWeekend.id) return;
    upsertWeekendFeeHandoffSummary(
      computeWeekendFeeHandoffSummary(activeWeekend.id, registrations)
    );
  }, [activeWeekend.id, registrations, upsertWeekendFeeHandoffSummary]);

  const completedTasksCount = useMemo(
    () => tasks.filter((t) => t.completed).length,
    [tasks]
  );

  const confirmedSalubongCount = useMemo(
    () => salubongConfirmations.filter((c) => c.confirmed).length,
    [salubongConfirmations]
  );

  const confirmedSalubongPax = useMemo(
    () =>
      salubongConfirmations
        .filter((c) => c.confirmed)
        .reduce((sum, c) => sum + Math.max(1, c.headcount || 1), 0),
    [salubongConfirmations]
  );

  const totalOperationalBudget =
    operationalFinance.suppliesBudget +
    (operationalFinance.paraphernaliaBudget ?? 0) +
    (operationalFinance.marketingBudget ?? 0);

  const activeTitleName = formatWeekendTitleName(activeWeekend.startDate);
  const activeDaysUntil = getDaysUntilWeekend(activeWeekend.startDate);
  const sundayTakeReportStatus = activeWeekend.sundayTakeReportStatus ?? 'pending';

  const isZetApprover = activeRole === 'zet_couple' || activeRole === 'zet_priest';

  // Live Weekend Readiness Score (0–100%): sign-ups (40), tasks (30), venue (15), team/priest (15)
  const weekendReadinessScore = useMemo(() => {
    const signupPts = Math.min(40, Math.round((activeRegistrations.length / TARGET_COUPLES_CAPACITY) * 40));
    const taskPts =
      tasks.length > 0 ? Math.round((completedTasksCount / tasks.length) * 30) : 15;
    const venuePts = activeWeekend.venueName?.trim() ? 15 : 0;
    const teamPts =
      resolvedTeam.presentingPriest.trim() && resolvedTeam.presentingCouple1.trim() ? 15 : 5;
    return Math.min(100, signupPts + taskPts + venuePts + teamPts);
  }, [
    activeRegistrations.length,
    tasks.length,
    completedTasksCount,
    activeWeekend.venueName,
    resolvedTeam.presentingPriest,
    resolvedTeam.presentingCouple1,
  ]);

  // ZET-Gated Venue, Weekend Date & Presenting Team/Priest Controls
  const [weekendPortalOpen, setWeekendPortalOpen] = useState(false);
  const [zetEditorOpen, setZetEditorOpen] = useState(false);
  const [zetDraft, setZetDraft] = useState({
    venueName: activeWeekend.venueName,
    startDate: activeWeekend.startDate,
    endDate: activeWeekend.endDate,
    couple1: resolvedTeam.presentingCouple1,
    couple2: resolvedTeam.presentingCouple2,
    couple3: resolvedTeam.presentingCouple3,
    priest: resolvedTeam.presentingPriest,
  });
  const [pendingZetChanges, setPendingZetChanges] = useState<
    Record<
      string,
      {
        venueName: string;
        startDate: string;
        endDate: string;
        couple1: string;
        couple2: string;
        couple3: string;
        priest: string;
        requestedAt: string;
      }
    >
  >({});

  const zetDraftSourceKey = [
    activeWeekend.id,
    activeWeekend.venueName,
    activeWeekend.startDate,
    activeWeekend.endDate,
    resolvedTeam.presentingCouple1,
    resolvedTeam.presentingCouple2,
    resolvedTeam.presentingCouple3,
    resolvedTeam.presentingPriest,
  ].join('|');
  const [prevZetDraftSourceKey, setPrevZetDraftSourceKey] = useState(zetDraftSourceKey);
  if (zetDraftSourceKey !== prevZetDraftSourceKey) {
    setPrevZetDraftSourceKey(zetDraftSourceKey);
    setZetDraft({
      venueName: activeWeekend.venueName,
      startDate: activeWeekend.startDate,
      endDate: activeWeekend.endDate,
      couple1: resolvedTeam.presentingCouple1,
      couple2: resolvedTeam.presentingCouple2,
      couple3: resolvedTeam.presentingCouple3,
      priest: resolvedTeam.presentingPriest,
    });
  }

  const activePendingZetChange = pendingZetChanges[activeWeekend.id] ?? null;

  const venueDropdownOptions = useMemo(() => {
    const list = [...CURATED_WEEKEND_VENUES];
    if (activeWeekend.venueName && !list.includes(activeWeekend.venueName)) {
      list.unshift(activeWeekend.venueName);
    }
    return list;
  }, [activeWeekend.venueName]);

  function applyZetGovernedChanges(payload: {
    venueName: string;
    startDate: string;
    endDate: string;
    couple1: string;
    couple2: string;
    couple3: string;
    priest: string;
  }) {
    updateWeekendMinorDetails(activeWeekend.id, {
      venueName: payload.venueName.trim() || activeWeekend.venueName,
      startDate: payload.startDate || activeWeekend.startDate,
      endDate: payload.endDate || activeWeekend.endDate,
    });
    if (payload.couple1.trim()) {
      updateTeamAssignment(activeWeekend.id, 'set_1', payload.couple1.trim(), '');
    }
    if (payload.couple2.trim()) {
      updateTeamAssignment(activeWeekend.id, 'set_2', payload.couple2.trim(), '');
    }
    if (payload.couple3.trim()) {
      updateTeamAssignment(activeWeekend.id, 'set_3_mentor', payload.couple3.trim(), '');
    }
    if (payload.priest.trim()) {
      updateTeamAssignment(activeWeekend.id, 'presenting_priest', payload.priest.trim(), '');
    }
    setPendingZetChanges((prev) => {
      const next = { ...prev };
      delete next[activeWeekend.id];
      return next;
    });
    setZetEditorOpen(false);
    flashNotice('ZET approved & updated Venue, Weekend Date, and Presenting Team.');
  }

  function handleSubmitZetGatedChange() {
    if (isZetApprover) {
      applyZetGovernedChanges(zetDraft);
      return;
    }
    setPendingZetChanges((prev) => ({
      ...prev,
      [activeWeekend.id]: {
        ...zetDraft,
        requestedAt: new Date().toLocaleDateString('en-PH', {
          month: 'short',
          day: 'numeric',
          hour: 'numeric',
          minute: '2-digit',
        }),
      },
    }));
    setZetEditorOpen(false);
    flashNotice('Change request sent to ZET for approval.');
  }

  function flashNotice(message: string) {
    setSyncNotice(message);
    window.setTimeout(() => setSyncNotice((prev) => (prev === message ? null : prev)), 3200);
  }

  function toFirestoreRegistrationStatus(
    status: RegistrationPipelineStatus
  ): 'inquiry' | 'confirmed' | 'waitlisted' | 'cancelled' {
    if (status === 'confirmed') return 'confirmed';
    if (status === 'cancelled') return 'cancelled';
    if (status === 'rescheduled' || status === 'waitlisted' || status === 'unresponsive') {
      return 'waitlisted';
    }
    return 'inquiry';
  }

  // Persistence Handlers
  async function handleSaveRegistration(updated: WeekendRegistration) {
    const id = activeWeekend.id;
    const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    const updatedNameKey = norm(`${updated.husbandName} ${updated.wifeName}`);
    setDeletedRegKeysByWeekend((prev) => {
      if (!prev[id]?.length) return prev;
      return {
        ...prev,
        [id]: prev[id].filter((k) => k !== updated.id && k !== updatedNameKey),
      };
    });
    const nextList = registrations.some((r) => r.id === updated.id)
      ? registrations.map((r) => (r.id === updated.id ? updated : r))
      : [updated, ...registrations];
    setLocalRegsByWeekend((prev) => ({ ...prev, [id]: nextList }));
    upsertWeekendFeeHandoffSummary(computeWeekendFeeHandoffSummary(id, nextList));

    if (firebaseUser?.emailVerified) {
      try {
        await upsertWeekendRegistrationInFirestore(
          activeWeekend,
          { ...updated, status: toFirestoreRegistrationStatus(updated.status) },
          firebaseUser.uid
        );
        if (updated.id.startsWith('apply-')) {
          await markPublicWeekendApplicationStatusInFirestore(
            updated.id,
            'imported',
            updated.id
          ).catch(() => {});
        }
      } catch {
        // Optimistic local state preserved if offline or rules pending
      }
    }
    flashNotice('Attendee registration saved.');
  }

  const [syncingGoogleForms, setSyncingGoogleForms] = useState(false);
  const [connectingSheets, setConnectingSheets] = useState(false);
  const [pushingToSheet, setPushingToSheet] = useState(false);
  const [pushConfirmOpen, setPushConfirmOpen] = useState(false);
  const [sheetSyncBanner, setSheetSyncBanner] = useState<{
    tone: 'success' | 'info' | 'error';
    message: string;
    showSheetLink?: boolean;
  } | null>(null);

  const FORMS_RESPONSES_SHEET_URL =
    'https://docs.google.com/spreadsheets/d/1tC1xQafdNBzkeD7PRVjUK5OjXYob3QVsbBBuv4rfCM8/edit?gid=1035849993';

  async function ensureGoogleSheetsAuth(): Promise<{
    token: string | null;
    idToken: string | null;
  }> {
    let token = googleAccessToken;
    if (!token) {
      setConnectingSheets(true);
      const connected = await connectGoogleSheets();
      setConnectingSheets(false);
      if (!connected.ok || !connected.accessToken) {
        const msg = connected.error || 'Please connect Google Sheets first.';
        setSheetSyncBanner({ tone: 'error', message: msg });
        flashNotice(msg);
        return { token: null, idToken: null };
      }
      token = connected.accessToken;
    }
    const activeUser = auth.currentUser ?? firebaseUser;
    const idToken = activeUser ? await activeUser.getIdToken().catch(() => null) : null;
    return { token, idToken };
  }

  async function handleConnectSheetsClick() {
    if (connectingSheets) return;
    setConnectingSheets(true);
    const res = await connectGoogleSheets();
    setConnectingSheets(false);
    if (res.ok) {
      const msg = 'Google Sheets connected for this session. You can now Sync or Push to Sheet.';
      setSheetSyncBanner({ tone: 'success', message: msg });
      flashNotice(msg);
    } else if (res.error) {
      setSheetSyncBanner({ tone: 'error', message: res.error });
      flashNotice(res.error);
    }
  }

  async function handleSyncGoogleFormsRegistrations() {
    if (syncingGoogleForms) return;
    setSyncingGoogleForms(true);
    setSheetSyncBanner(null);
    try {
      const { token, idToken } = await ensureGoogleSheetsAuth();
      if (!token) {
        return;
      }

      const headers: Record<string, string> = {
        Authorization: `Bearer ${token}`,
      };
      if (idToken) headers['x-firebase-id-token'] = idToken;

      const res = await fetch('/api/sheets/registrations?source=google_forms', {
        method: 'GET',
        credentials: 'same-origin',
        headers,
      });
      const data = (await res.json()) as {
        ok?: boolean;
        configured?: boolean;
        needsReconnect?: boolean;
        error?: string;
        count?: number;
        rows?: Array<{
          id: string;
          submittedAt: string;
          consentGiven: boolean;
          registeredBy: string;
          inviterOrSource: string;
          preferredSchedule: string;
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
        }>;
      };
      if (!res.ok || !data.ok) {
        if (data.needsReconnect) clearGoogleAccessToken();
        const errMsg = data.error || 'Could not pull from Google Forms Sheet.';
        setSheetSyncBanner({ tone: 'error', message: errMsg });
        flashNotice(errMsg);
        return;
      }
      if (!data.configured) {
        const msg = 'Please click "Connect Google Sheets" to authorize Google Sheets access.';
        setSheetSyncBanner({ tone: 'error', message: msg });
        flashNotice(msg);
        return;
      }

      const activeYearMonth = activeWeekend.startDate.slice(0, 7);
      const allRows = data.rows ?? [];
      const matchingRows = allRows.filter((row) => row.scheduleYearMonth === activeYearMonth);

      const norm = (s: string) =>
        s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
      const existingKeys = new Set(
        registrations.flatMap((r) => [
          r.id,
          norm(`${r.husbandName} ${r.wifeName}`),
        ])
      );

      const tombstoneKeySet = new Set(
        useCommunioStore.getState().deletedRegistrationTombstones
      );

      const nowIso = new Date().toISOString();
      const toAdd: WeekendRegistration[] = [];

      for (const row of matchingRows) {
        const nameKey = norm(`${row.husbandName} ${row.wifeName}`);
        if (existingKeys.has(row.id) || (nameKey && existingKeys.has(nameKey))) {
          continue;
        }
        if (
          tombstoneKeySet.size > 0 &&
          matchesTombstone(
            {
              id: row.id,
              weekendId: activeWeekend.id,
              applicantType: row.applicantType,
              husbandName: row.husbandName,
              wifeName: row.wifeName,
            },
            tombstoneKeySet
          )
        ) {
          continue;
        }
        existingKeys.add(row.id);
        if (nameKey) existingKeys.add(nameKey);

        const remarksParts = [
          'Synced from Google Forms Registration Sheet',
          row.inviterOrSource ? `Invited/Discovered: ${row.inviterOrSource}` : '',
          row.city ? `City: ${row.city}` : '',
          row.affiliation ? `Affiliation: ${row.affiliation}` : '',
        ].filter(Boolean);

        toAdd.push({
          id: row.id,
          weekendId: activeWeekend.id,
          registeredBy: row.registeredBy || row.husbandName,
          applicantType: row.applicantType,
          husbandName: row.husbandName,
          husbandNickname: row.husbandNickname || undefined,
          wifeName: row.wifeName,
          wifeNickname: row.wifeNickname || undefined,
          anniversaryDate: row.anniversaryYear || undefined,
          homeParish: row.city || 'Diocese of Parañaque',
          cellphoneNumber: row.cellphoneNumber,
          hasWhatsApp: false,
          hasViber: /viber/i.test(row.messengerName),
          messengerName: row.messengerName,
          retainPhonePostWeekend: false,
          registrationFeeStatus: 'unpaid',
          amountPaid: 0,
          prayerCoupleName: '',
          status: 'inquiry',
          remarks: remarksParts.join(' · '),
          createdAt: row.submittedAt || nowIso,
          updatedAt: nowIso,
        });
      }

      const postCutoffRows = allRows.filter((row) => isAfterNov30_2026(row.submittedAt));
      if (postCutoffRows.length > 0) {
        const harvested = postCutoffRows.map((row) =>
          mapGoogleFormsRowToCandidate(
            row,
            resolveWeekendIdForSheetRow(row, weekends, activeWeekend)
          )
        );
        useCommunioStore.setState((prev) => {
          const merged = mergeLiveCandidatesIntoStore(prev.candidates, harvested, prev.weekends, {
            stripUpcomingSeeds: true,
            tombstoneKeys: prev.deletedRegistrationTombstones,
          });
          return { candidates: merged.candidates };
        });
      }

      if (toAdd.length === 0) {
        const msg = `Google Forms is up to date for ${activeTitleName} (${matchingRows.length} matched out of ${allRows.length} form responses; ${postCutoffRows.length} post-Nov 30, 2026 synced to Hub).`;
        setSheetSyncBanner({ tone: 'info', message: msg, showSheetLink: true });
        flashNotice(msg);
        return;
      }

      const id = activeWeekend.id;
      setLocalRegsByWeekend((prev) => ({
        ...prev,
        [id]: [...toAdd, ...registrations],
      }));

      if (firebaseUser?.emailVerified) {
        await Promise.allSettled(
          toAdd.map((item) =>
            upsertWeekendRegistrationInFirestore(activeWeekend, item, firebaseUser.uid)
          )
        );
      }

      const msg = `Synced ${toAdd.length} new Google Forms ${toAdd.length === 1 ? 'sign-up' : 'sign-ups'} for ${activeTitleName} Weekend!`;
      setSheetSyncBanner({ tone: 'success', message: msg, showSheetLink: true });
      flashNotice(msg);
    } catch {
      const msg = 'Could not reach Google Forms sync right now. Please try again.';
      setSheetSyncBanner({ tone: 'error', message: msg });
      flashNotice(msg);
    } finally {
      setSyncingGoogleForms(false);
    }
  }

  async function handleRequestPushRegistrationsToSheet() {
    if (registrations.length === 0) {
      flashNotice('There are no sign-ups for this Weekend to push yet.');
      return;
    }
    if (!googleAccessToken) {
      const connected = await ensureGoogleSheetsAuth();
      if (!connected.token) return;
    }
    setPushConfirmOpen(true);
  }

  async function handleConfirmPushRegistrationsToSheet() {
    if (pushingToSheet) return;
    setPushingToSheet(true);
    try {
      const { token, idToken } = await ensureGoogleSheetsAuth();
      if (!token) return;

      const weekendCode = formatWeekendName(activeWeekend.startDate);
      const items = registrations.map((r) => {
        const isCouple = r.applicantType === 'couple';
        const rowValues: string[] = isCouple
          ? [
              r.id,
              r.createdAt || new Date().toISOString(),
              'YES (RA 10173)',
              r.registeredBy || r.husbandName,
              r.remarks || 'WWME DOP Web Portal',
              activeWeekend.id,
              weekendCode,
              activeFormatMode,
              r.status,
              r.anniversaryDate || '',
              r.homeParish || '',
              r.husbandName,
              r.husbandNickname || '',
              '',
              '',
              '',
              '',
              r.cellphoneNumber || '',
              r.hasWhatsApp ? 'Yes' : 'No',
              r.hasViber ? 'Yes' : 'No',
              r.messengerName || '',
              r.wifeName || '',
              r.wifeNickname || '',
              '',
              '',
              '',
              '',
              '',
              r.hasWhatsApp ? 'Yes' : 'No',
              r.hasViber ? 'Yes' : 'No',
              '',
              r.paymentReference || r.registrationFeeStatus,
            ]
          : [
              r.id,
              r.createdAt || new Date().toISOString(),
              'YES (RA 10173)',
              r.registeredBy || r.husbandName,
              r.remarks || 'WWME DOP Web Portal',
              activeWeekend.id,
              weekendCode,
              activeFormatMode,
              r.applicantType,
              r.anniversaryDate || '',
              r.homeParish || '',
              r.husbandName,
              r.husbandNickname || '',
              '',
              '',
              '',
              '',
              r.cellphoneNumber || '',
              r.hasWhatsApp ? 'Yes' : 'No',
              r.hasViber ? 'Yes' : 'No',
              r.messengerName || '',
              r.paymentReference || r.registrationFeeStatus,
            ];

        const createdDate = new Date(r.createdAt || Date.now());
        const formsTimestamp = Number.isNaN(createdDate.getTime())
          ? r.createdAt || new Date().toISOString()
          : `${createdDate.getMonth() + 1}/${createdDate.getDate()}/${createdDate.getFullYear()} ${createdDate.getHours()}:${String(createdDate.getMinutes()).padStart(2, '0')}:${String(createdDate.getSeconds()).padStart(2, '0')}`;
        const scheduleLabel = `${activeTitleName} (${activeWeekend.startDate} to ${activeWeekend.endDate}) at ${activeWeekend.venueName}`;
        const formsRowValues: string[] = [
          formsTimestamp,
          'I/We give my/our consent',
          r.registeredBy || r.husbandName,
          r.remarks || 'WWME DOP Web Portal (/apply)',
          scheduleLabel,
          isCouple ? 'Couple (Church-Wed)' : r.applicantType === 'priest' ? 'Priest' : 'Religious',
          r.anniversaryDate || '',
          r.husbandName,
          r.husbandNickname || '',
          '',
          '',
          r.cellphoneNumber || '',
          r.messengerName || '',
          r.homeParish || 'Diocese of Parañaque',
          '',
          isCouple ? r.wifeName || '' : '',
          isCouple ? r.wifeNickname || '' : '',
          '',
          '',
          '',
          '',
          '',
        ];

        return {
          applicantType: isCouple ? ('couple' as const) : ('clergy_religious' as const),
          registrationId: r.id,
          weekendId: activeWeekend.id,
          changedBy: firebaseUser?.email || 'pillar_weekend',
          rowValues,
          husbandName: r.husbandName,
          wifeName: isCouple ? r.wifeName || '' : '',
          scheduleYearMonth: activeWeekend.startDate.slice(0, 7),
          formsRowValues,
          recordSummary: {
            registration_id: r.id,
            weekend_code: weekendCode,
            applicant: isCouple ? `${r.husbandName} & ${r.wifeName}` : r.husbandName,
          },
        };
      });

      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      };
      if (idToken) headers['x-firebase-id-token'] = idToken;

      const res = await fetch('/api/sheets/registrations', {
        method: 'POST',
        credentials: 'same-origin',
        headers,
        body: JSON.stringify({ items }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        synced?: boolean;
        syncedCount?: number;
        masterAccessDenied?: boolean;
        formsSyncedCount?: number;
        formsSkippedCount?: number;
        formsAccessDenied?: boolean;
        formsErrorDetail?: string;
        formsUpdatedRange?: string;
        needsReconnect?: boolean;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        if (data.needsReconnect) clearGoogleAccessToken();
        setPushConfirmOpen(false);
        const errMsg = data.error || 'Could not write registrations to Google Sheet.';
        setSheetSyncBanner({ tone: 'error', message: errMsg, showSheetLink: true });
        flashNotice(errMsg);
        return;
      }

      setPushConfirmOpen(false);
      if (data.needsReconnect) clearGoogleAccessToken();

      const summaryParts: string[] = [];
      let tone: 'success' | 'info' | 'error' = 'success';
      if (data.formsAccessDenied) {
        tone = 'error';
        summaryParts.push(
          `Registration Form Responses Sheet failed (${data.formsErrorDetail || 'Editor permission required'})`
        );
      } else if (data.formsSyncedCount && data.formsSyncedCount > 0) {
        const rangeSuffix = data.formsUpdatedRange ? ` (${data.formsUpdatedRange})` : '';
        summaryParts.push(
          `Appended ${data.formsSyncedCount} new ${data.formsSyncedCount === 1 ? 'row' : 'rows'} to Registration Form Responses Sheet${rangeSuffix}`
        );
      } else {
        tone = 'info';
        summaryParts.push(
          `Registration Form Responses Sheet already up to date (${data.formsSkippedCount ?? 0} already present)`
        );
      }

      if (data.masterAccessDenied) {
        summaryParts.push('Master Directory Sheet skipped (Editor permission required)');
      } else {
        const masterCount = data.syncedCount ?? items.length;
        summaryParts.push(
          `Synced ${masterCount} ${masterCount === 1 ? 'row' : 'rows'} to Master Directory`
        );
      }

      const finalMsg = summaryParts.join(' · ') + '.';
      setSheetSyncBanner({ tone, message: finalMsg, showSheetLink: true });
      flashNotice(finalMsg);
    } catch {
      const msg = 'Could not reach Google Sheets right now. Please try again.';
      setSheetSyncBanner({ tone: 'error', message: msg });
      flashNotice(msg);
    } finally {
      setPushingToSheet(false);
    }
  }

  async function handleDeleteRegistration(regId: string) {
    const id = activeWeekend.id;
    const target = registrations.find((r) => r.id === regId);
    const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    const targetNameKey = target ? norm(`${target.husbandName} ${target.wifeName}`) : '';

    const matchingPublicAppIds = (publicAppsByWeekend[id] ?? [])
      .filter(
        (r) =>
          r.id === regId ||
          (targetNameKey && norm(`${r.husbandName} ${r.wifeName}`) === targetNameKey)
      )
      .map((r) => r.id);

    // 1. Delete from Cloud Firestore FIRST (persists zero-PII tombstone + deletes source docs + logs zero-PII audit entry).
    //    Never silently swallow PERMISSION_DENIED or falsely confirm deletion.
    const result = await deleteRegistrationAcrossFirestoreAndAudit({
      weekendId: id,
      registrationId: regId,
      applicantType: target?.applicantType,
      husbandName: target?.husbandName || '',
      wifeName: target?.wifeName || '',
      source: regId.startsWith('apply-')
        ? 'firestore_public_apply'
        : regId.startsWith('gforms-')
          ? 'google_sheets'
          : undefined,
      additionalPublicAppIds: matchingPublicAppIds,
      reason: 'Removed from Pillar 1 Workspace',
      actorRole: portalUser?.role || activeRole,
      existingAuditLogs: auditLogs,
    });

    if (!result.ok) {
      flashNotice(
        result.error ||
          'Permission denied or unable to delete this registration from Cloud Firestore.'
      );
      return;
    }

    // 2. Suppress removed ID + normalized couple/priest name in real time across local caches
    setDeletedRegKeysByWeekend((prev) => {
      const existing = prev[id] ?? [];
      const next = [...existing, regId, ...(targetNameKey ? [targetNameKey] : [])];
      return { ...prev, [id]: Array.from(new Set(next)) };
    });

    const filterOut = (list: WeekendRegistration[]) =>
      list.filter((r) => {
        if (r.id === regId) return false;
        if (targetNameKey && norm(`${r.husbandName} ${r.wifeName}`) === targetNameKey) return false;
        return true;
      });
    setLocalRegsByWeekend((prev) => ({ ...prev, [id]: filterOut(registrations) }));
    setRemoteRegsByWeekend((prev) =>
      prev[id] ? { ...prev, [id]: filterOut(prev[id]) } : prev
    );
    setPublicAppsByWeekend((prev) =>
      prev[id] ? { ...prev, [id]: filterOut(prev[id]) } : prev
    );

    // 3. Remove matching candidate from Zustand store, persist tombstones, and log zero-PII DELETE audit entry
    removeCandidate(id, regId, targetNameKey || undefined, {
      reason: 'Removed from Pillar 1 Workspace',
      tombstoneKeys: result.tombstoneKeys,
    });

    const cameFromSheets =
      regId.startsWith('gforms-') ||
      Boolean(target?.remarks?.includes('Google Forms Registration Sheet'));
    flashNotice(
      cameFromSheets
        ? 'Attendee entry removed and suppressed from future syncs. Tip: this entry came from Google Sheets (Form responses 1) — you may also delete the raw test row in the spreadsheet if desired.'
        : 'Attendee entry removed from Cloud Firestore and recorded in the zero-PII audit trail.'
    );
  }

  async function handleSaveTask(updated: WeekendTaskItem) {
    const id = activeWeekend.id;
    const nextList = tasks.some((t) => t.id === updated.id)
      ? tasks.map((t) => (t.id === updated.id ? updated : t))
      : [...tasks, updated];
    setLocalTasksByWeekend((prev) => ({ ...prev, [id]: nextList }));

    if (firebaseUser?.emailVerified) {
      try {
        await upsertWeekendTaskInFirestore(activeWeekend, updated, firebaseUser.uid);
      } catch {
        // Keep optimistic local update
      }
    }
    flashNotice('Weekend task updated.');
  }

  async function handleToggleTask(task: WeekendTaskItem) {
    if (!canEdit) return;
    await handleSaveTask({
      ...task,
      completed: !task.completed,
      updatedAt: new Date().toISOString(),
    });
  }

  async function handleMoveTask(index: number, direction: -1 | 1) {
    if (!canEdit) return;
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= tasks.length) return;
    const reordered = [...tasks];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIdx, 0, moved);
    const normalized = reordered.map((item, idx) => ({
      ...item,
      sortOrder: idx + 1,
      updatedAt: new Date().toISOString(),
    }));
    setLocalTasksByWeekend((prev) => ({ ...prev, [activeWeekend.id]: normalized }));

    if (firebaseUser?.emailVerified) {
      await Promise.allSettled(
        [normalized[index], normalized[targetIdx]].map((t) =>
          upsertWeekendTaskInFirestore(activeWeekend, t, firebaseUser.uid)
        )
      );
    }
  }

  async function handleDeleteTask(taskId: string) {
    const id = activeWeekend.id;
    const nextList = tasks.filter((t) => t.id !== taskId);
    setLocalTasksByWeekend((prev) => ({ ...prev, [id]: nextList }));

    if (firebaseUser?.emailVerified) {
      try {
        await deleteWeekendTaskInFirestore(id, taskId);
      } catch {
        // Ignore if doc was local seed
      }
    }
    flashNotice('Task deleted.');
  }

  async function handleSaveWeekendInfo(draft: WeekendInfoDraft) {
    const updatedWeekend: WeekendBatch = {
      ...activeWeekend,
      formatMode: draft.formatMode,
      mode: formatModeToWeekendMode(draft.formatMode),
      startDate: draft.startDate,
      endDate: draft.endDate,
      venueName: draft.venueName,
      venueAddress: draft.venueAddress,
      presentingCouple1: draft.presentingCouple1,
      presentingCouple2: draft.presentingCouple2,
      presentingCouple3: draft.presentingCouple3,
      presentingPriest: draft.presentingPriest,
      adminCouple: draft.adminCouple,
      pillar2Synced: draft.pillar2Synced,
    };

    updateWeekendModeConfig(activeWeekend.id, { mode: formatModeToWeekendMode(draft.formatMode) });
    updateWeekendMinorDetails(activeWeekend.id, updatedWeekend);
    if (draft.presentingCouple1) {
      updateTeamAssignment(activeWeekend.id, 'set_1', draft.presentingCouple1, '');
    }
    if (draft.presentingCouple2) {
      updateTeamAssignment(activeWeekend.id, 'set_2', draft.presentingCouple2, '');
    }
    if (draft.presentingCouple3) {
      updateTeamAssignment(activeWeekend.id, 'set_3_mentor', draft.presentingCouple3, '');
    }
    if (draft.presentingPriest) {
      updateTeamAssignment(activeWeekend.id, 'presenting_priest', draft.presentingPriest, '');
    }
    if (draft.adminCouple) {
      updateTeamAssignment(activeWeekend.id, 'coordinators', draft.adminCouple, '');
    }

    if (firebaseUser?.emailVerified) {
      try {
        await saveWeekendInfoToFirestore(updatedWeekend, firebaseUser.uid);
      } catch {
        // Store state already updated
      }
    }
    flashNotice('Weekend info and team assignments saved.');
  }

  async function handleSaveSalubongPresenter(presenterName: string) {
    const updatedWeekend: WeekendBatch = {
      ...activeWeekend,
      salubongEnrichmentBy: presenterName,
    };
    updateWeekendMinorDetails(activeWeekend.id, { salubongEnrichmentBy: presenterName });
    if (firebaseUser?.emailVerified) {
      try {
        await saveWeekendInfoToFirestore(updatedWeekend, firebaseUser.uid);
      } catch {
        // Store state updated
      }
    }
    flashNotice('Salubong Enrichment Presenter saved.');
  }

  async function handleUpsertSalubong(item: SalubongConfirmation) {
    const id = activeWeekend.id;
    const nextList = salubongConfirmations.some((c) => c.id === item.id)
      ? salubongConfirmations.map((c) => (c.id === item.id ? item : c))
      : [item, ...salubongConfirmations];
    setLocalSalubongByWeekend((prev) => ({ ...prev, [id]: nextList }));

    if (firebaseUser?.emailVerified) {
      try {
        await upsertSalubongConfirmationInFirestore(activeWeekend, item, firebaseUser.uid);
      } catch {
        // Optimistic local state preserved
      }
    }
  }

  async function handleDeleteSalubong(rsvpId: string) {
    const id = activeWeekend.id;
    const nextList = salubongConfirmations.filter((c) => c.id !== rsvpId);
    setLocalSalubongByWeekend((prev) => ({ ...prev, [id]: nextList }));

    if (firebaseUser?.emailVerified) {
      try {
        await deleteSalubongConfirmationInFirestore(id, rsvpId);
      } catch {
        // Ignore if doc was local seed
      }
    }
  }

  async function handleSaveOperationalFinance(nextFinance: WeekendOperationalFinance) {
    const updatedWeekend: WeekendBatch = {
      ...activeWeekend,
      operationalFinance: nextFinance,
    };
    updateWeekendMinorDetails(activeWeekend.id, { operationalFinance: nextFinance });
    if (firebaseUser?.emailVerified) {
      try {
        await saveWeekendInfoToFirestore(updatedWeekend, firebaseUser.uid);
      } catch {
        // Store state updated
      }
    }
    flashNotice('Pre-Weekend operational finances saved.');
  }

  function handleExportAttendeesCSV() {
    downloadCSV(
      `${formatWeekendName(activeWeekend.startDate).replace(/[^A-Z0-9]+/g, '_')}_Attendees.csv`,
      [
        'Who Registered',
        'Husband / Priest / Religious',
        'Wife / Companion',
        'Cellphone',
        'WhatsApp',
        'Viber',
        'Facebook Messenger',
        'Fee Status',
        'Amount Paid',
        'Prayer Couple',
        ...(isLiveIn ? ['Room Assignment'] : []),
        'Status',
        'Remarks',
      ],
      registrations.map((r) => [
        r.registeredBy,
        r.husbandName,
        r.wifeName || '—',
        r.cellphoneNumber,
        r.hasWhatsApp ? 'Yes' : 'No',
        r.hasViber ? 'Yes' : 'No',
        r.messengerName,
        FEE_STATUS_META[r.registrationFeeStatus].label,
        String(r.amountPaid),
        r.prayerCoupleName,
        ...(isLiveIn ? [r.roomAssignment ?? ''] : []),
        PIPELINE_STATUS_META[r.status].label,
        r.remarks,
      ])
    );
  }

  if (!resolvedActiveWeekend) {
    return (
      <div className="space-y-6">
        <BentoHubDashboard forcedWorkspaceKind="pillar_1" hidePortraitBelowFold />
        <Card className="rounded-2xl border border-gray-200/80 bg-white p-6 text-center shadow-xs sm:p-8">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#CB333B]/10 text-[#CB333B]">
            <CalendarDays className="h-6 w-6" />
          </div>
          <h2 className="mt-3 font-heading text-lg font-semibold text-[#1A1C1E]">
            No upcoming Weekend scheduled yet
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-xs text-[#53565A]/80">
            Create your first Marriage Encounter Weekend batch to open couple and priest sign-ups, assign Presenting Teams, and coordinate pre-weekend preparations.
          </p>
          {canEdit && (
            <div className="mt-4">
              <Link
                href="/weekend/new"
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#CB333B] px-4 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#b02a31]"
              >
                <Plus className="h-4 w-4" />
                <span>Create Weekend</span>
              </Link>
            </div>
          )}
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* ===================================================================== */}
      {/* SECTION 1: Unified V2 Bento UI Layout (Pillar 1)                       */}
      {/* ===================================================================== */}
      <BentoHubDashboard forcedWorkspaceKind="pillar_1" hidePortraitBelowFold />

      <AdaptiveWidgetCard
            title={`preparing the weekend — ${activeTitleName}`}
            category="Pillar 1 · The Encounter"
            subtitle={`${confirmedCount} Confirmed · ${pendingCount} Pending · ${activeWeekend.venueName}`}
            icon={<CalendarDays className="h-5 w-5" />}
            iconContainerClass="bg-[#CB333B]/10 text-[#CB333B]"
            accent="gold"
            metrics={[
              {
                value:
                  activeWeekend.status === 'completed'
                    ? 'Completed'
                    : activeDaysUntil >= 0
                      ? `${activeDaysUntil}d`
                      : 'Live',
                label:
                  activeWeekend.status === 'completed'
                    ? ''
                    : activeDaysUntil >= 0
                      ? 'Countdown'
                      : 'Now',
                tone: 'red',
              },
              { value: activeRegistrations.length, label: 'Sign-Ups', tone: 'gold' },
              {
                value: `${weekendReadinessScore}%`,
                label: 'Ready',
                tone: weekendReadinessScore >= 75 ? 'emerald' : 'teal',
              },
            ]}
            open={weekendPortalOpen}
            onOpenChange={(open) => {
              setWeekendPortalOpen(open);
              if (!open) setDrillDownAttendee(null);
            }}
            modalMaxWidthClass="sm:max-w-3xl"
            backLabel="Back to Sign-Ups"
            onBackToList={() => setDrillDownAttendee(null)}
            detailTitle={
              drillDownAttendee
                ? drillDownAttendee.mode === 'create'
                  ? 'Add Sign-Up'
                  : drillDownAttendee.registration?.applicantType === 'priest'
                    ? drillDownAttendee.registration.husbandName
                    : drillDownAttendee.registration?.wifeName
                      ? `${drillDownAttendee.registration.husbandName} & ${drillDownAttendee.registration.wifeName}`
                      : drillDownAttendee.registration?.husbandName || 'Sign-Up Details'
                : undefined
            }
            detailSubtitle={
              drillDownAttendee
                ? drillDownAttendee.mode === 'create'
                  ? 'Record a couple, priest, or religious signing up for this Weekend.'
                  : 'Full sign-up details, status, fees, and Prayer Couple pairing'
                : undefined
            }
            detailView={
              drillDownAttendee ? (
                <AttendeeRegistrationFormBody
                  key={
                    drillDownAttendee.registration
                      ? `${drillDownAttendee.registration.id}-${drillDownAttendee.registration.updatedAt}`
                      : 'new-portal-signup'
                  }
                  mode={drillDownAttendee.mode}
                  weekendId={activeWeekend.id}
                  formatMode={activeFormatMode}
                  registration={drillDownAttendee.registration}
                  canEdit={canEdit}
                  onClose={() => setDrillDownAttendee(null)}
                  onSave={async (draft) => {
                    await handleSaveRegistration(draft);
                    setDrillDownAttendee(null);
                  }}
                  onDelete={async (id) => {
                    await handleDeleteRegistration(id);
                    setDrillDownAttendee(null);
                  }}
                />
              ) : undefined
            }
          >
            {({ isInModal }) => (
              <div className="p-4 sm:p-5 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#CB333B]">
                      Pillar 1 · The Encounter
                    </p>
                    <h2 className="mt-0.5 font-heading text-xl font-medium tracking-tight text-[#53565A] lowercase sm:text-2xl">
                      preparing the weekend
                    </h2>
                    <p className="mt-1 text-xs font-montserrat-light text-[#53565A]/80">
                      Follow every couple, priest, and religious signing up for {activeTitleName} Weekend,
                      monitor readiness, and coordinate venue, dates, and presenting team with ZET.
                    </p>
                  </div>
                  <ReadOnlyBadge module="weekends" />
                </div>

                {/* 3 Key Glanceable Stats Row (Countdown · Sign-Ups · Readiness Score) */}
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-xl border border-[#CB333B]/20 bg-[#FFF7F7] px-2.5 py-2">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-[#CB333B]/80">
                      Countdown
                    </p>
                    <p className="mt-0.5 font-heading text-sm sm:text-base font-bold text-[#CB333B] tabular-nums">
                      {activeWeekend.status === 'completed'
                        ? 'Done'
                        : activeDaysUntil >= 0
                          ? `${activeDaysUntil}d`
                          : 'Live'}
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#F0B323]/40 bg-[#FFFDF4] px-2.5 py-2">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-[#8C6400]">
                      Sign-Ups
                    </p>
                    <p className="mt-0.5 font-heading text-sm sm:text-base font-bold text-[#53565A] tabular-nums">
                      {activeRegistrations.length}
                      <span className="text-xs font-normal text-[#53565A]/65">
                        {' '}
                        ({confirmedCount} conf.)
                      </span>
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#00A3AD]/30 bg-[#F0FAFB] px-2.5 py-2">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-[#007a82]">
                      Readiness
                    </p>
                    <p className="mt-0.5 font-heading text-sm sm:text-base font-bold text-[#007a82] tabular-nums">
                      {weekendReadinessScore}%
                    </p>
                  </div>
                </div>

                {/* Weekend Switcher */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="pillar1-batch-switcher"
                    className="block text-[11px] font-semibold text-[#53565A]/75"
                  >
                    Active Weekend
                  </label>
                  <Select
                    id="pillar1-batch-switcher"
                    aria-label="Select Active Weekend"
                    value={activeWeekend.id}
                    onChange={(e) => setSelectedWeekendId(e.target.value)}
                    className="w-full py-0 text-xs font-semibold text-[#53565A]"
                  >
                    {upcomingWeekends.length > 0 && (
                      <optgroup label="Upcoming Weekends in Preparation">
                        {upcomingWeekends.map((w) => (
                          <option key={w.id} value={w.id}>
                            {formatWeekendName(w.startDate)} Weekend ({w.startDate})
                          </option>
                        ))}
                      </optgroup>
                    )}
                    {pastWeekends.length > 0 && (
                      <optgroup label="Past Completed Weekends">
                        {pastWeekends.map((w) => (
                          <option key={w.id} value={w.id}>
                            {formatWeekendName(w.startDate)} Weekend (Completed)
                          </option>
                        ))}
                      </optgroup>
                    )}
                  </Select>
                </div>

                {/* PRIMARY FOCUS: Full Sign-Ups List with Relevant Info & 5 Canonical Statuses */}
                <div className="rounded-xl border border-slate-200/80 bg-[#FAFAF8] p-3.5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#53565A]">
                      <Users className="h-3.5 w-3.5 text-[#CB333B]" />
                      Sign-Ups List — {activeTitleName} Weekend ({registrations.length})
                    </span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handleExportAttendeesCSV}
                      >
                        <Download className="h-3.5 w-3.5 text-[#53565A]" />
                        CSV
                      </Button>
                      {canEdit && (
                        <>
                          <ConnectGoogleSheetsButton
                            compact
                            connected={hasGoogleSheetsAccess}
                            busy={connectingSheets}
                            onClick={() => void handleConnectSheetsClick()}
                          />
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={syncingGoogleForms || connectingSheets}
                            onClick={() => void handleSyncGoogleFormsRegistrations()}
                          >
                            <RefreshCw
                              className={`h-3.5 w-3.5 text-[#007a82] ${syncingGoogleForms ? 'animate-spin' : ''}`}
                            />
                            {syncingGoogleForms ? 'Syncing...' : 'Sync Google Forms'}
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={pushingToSheet || connectingSheets || registrations.length === 0}
                            onClick={() => void handleRequestPushRegistrationsToSheet()}
                          >
                            <Upload className="h-3.5 w-3.5 text-emerald-700" />
                            Push to Sheet
                          </Button>
                          <Button
                            type="button"
                            variant="primary"
                            size="sm"
                            onClick={() => {
                              if (isInModal) {
                                setDrillDownAttendee({ mode: 'create', registration: null });
                              } else {
                                setAttendeeModal({ open: true, mode: 'create', registration: null });
                              }
                            }}
                          >
                            <Plus className="h-3.5 w-3.5 text-[#F0B323]" />
                            Add Sign-Up
                          </Button>
                        </>
                      )}
                    </div>
                  </div>

                  {sheetSyncBanner && (
                    <div
                      className={`flex items-start justify-between gap-2 rounded-xl border px-3 py-2 text-[11px] leading-relaxed ${
                        sheetSyncBanner.tone === 'success'
                          ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                          : sheetSyncBanner.tone === 'info'
                            ? 'border-amber-300 bg-amber-50 text-amber-900'
                            : 'border-red-200 bg-red-50 text-[#CB333B]'
                      }`}
                    >
                      <div className="space-y-1">
                        <p className="font-medium">{sheetSyncBanner.message}</p>
                        {sheetSyncBanner.showSheetLink && (
                          <a
                            href={FORMS_RESPONSES_SHEET_URL}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-semibold underline underline-offset-2"
                          >
                            Open 2026-2028 Registration Form Responses Sheet
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => setSheetSyncBanner(null)}
                        aria-label="Dismiss Google Sheets sync notice"
                        className="cursor-pointer rounded p-0.5 opacity-70 hover:opacity-100"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}

                  {/* Quick Search Input */}
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#53565A]/50" />
                    <Input
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search couple, priest, sponsor, or prayer couple..."
                      className="pl-8 text-xs bg-white"
                    />
                  </div>

                  {/* Quick Status Filter Chips for the 5 Canonical Statuses */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(
                      [
                        { id: 'all', label: 'All' },
                        { id: 'confirmed', label: 'Confirmed' },
                        { id: 'pending_reservation', label: 'Pending Reservation' },
                        { id: 'rescheduled', label: 'Rescheduled' },
                        { id: 'unresponsive', label: 'Unresponsive' },
                        { id: 'cancelled', label: 'Cancelled Slot' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setStatusFilter(opt.id)}
                        className={cn(
                          'cursor-pointer rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors',
                          statusFilter === opt.id
                            ? 'border-[#CB333B] bg-[#CB333B] text-white'
                            : 'border-slate-200 bg-white text-[#53565A] hover:border-[#CB333B]/45'
                        )}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>

                  <div className="rounded-xl border border-slate-200/80 bg-white p-2 space-y-1">
                    {filteredRegistrations.length === 0 ? (
                      <p className="py-3 text-center text-xs text-[#53565A]/65">
                        No sign-ups match this status for {activeTitleName} Weekend.
                      </p>
                    ) : (
                      <ol className="divide-y divide-slate-100">
                        {filteredRegistrations.map((reg, idx) => {
                          const isPriest =
                            reg.applicantType === 'priest' ||
                            (!reg.wifeName.trim() && /^fr\.?\s/i.test(reg.husbandName.trim()));
                          const label = isPriest
                            ? reg.husbandName
                            : `${reg.husbandNickname || reg.husbandName} ❤️ ${reg.wifeNickname || reg.wifeName}`;
                          const feeMeta = FEE_STATUS_META[reg.registrationFeeStatus];
                          const statusMeta =
                            PIPELINE_STATUS_META[normalizeSignUpStatus(reg.status)] ??
                            PIPELINE_STATUS_META.pending_reservation;

                          return (
                            <li key={reg.id}>
                              <button
                                type="button"
                                onClick={() => {
                                  if (isInModal) {
                                    setDrillDownAttendee({ mode: 'edit', registration: reg });
                                  } else {
                                    setAttendeeModal({ open: true, mode: 'edit', registration: reg });
                                  }
                                }}
                                className="flex min-h-[52px] w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors hover:bg-[#FFFDF7]"
                              >
                                <div className="min-w-0 flex-1 space-y-0.5">
                                  <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                                    <span className="font-mono text-[11px] text-[#53565A]/55 tabular-nums">
                                      {idx + 1}.
                                    </span>
                                    <span className="font-semibold text-[#53565A] break-words">
                                      {label}
                                    </span>
                                    {isPriest && (
                                      <span className="inline-flex items-center rounded-full bg-[#CB333B]/10 px-1.5 py-0.5 text-[10px] font-semibold text-[#CB333B]">
                                        Priest
                                      </span>
                                    )}
                                  </div>
                                  <p className="text-[11px] font-montserrat-light text-[#53565A]/75 break-words">
                                    {reg.homeParish || 'Parish TBD'}
                                    {reg.cellphoneNumber ? ` · ${reg.cellphoneNumber}` : ''}
                                    {reg.prayerCoupleName
                                      ? ` · Prayer Couple: ${reg.prayerCoupleName}`
                                      : ''}
                                  </p>
                                </div>
                                <div className="flex shrink-0 flex-col items-end gap-1">
                                  <span
                                    className={cn(
                                      'inline-flex items-center gap-1 text-[10px] font-semibold whitespace-nowrap',
                                      statusMeta.textClass
                                    )}
                                  >
                                    <span
                                      className={cn('h-1.5 w-1.5 rounded-full', statusMeta.dotClass)}
                                    />
                                    {statusMeta.label}
                                  </span>
                                  {canViewFinancials && (
                                    <div className="flex flex-wrap items-center justify-end gap-1">
                                      {reg.needsFinancialAssistance && (
                                        <span className="rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-900 whitespace-nowrap">
                                          Needs Sponsorship
                                        </span>
                                      )}
                                      <span
                                        className={cn(
                                          'rounded-full border px-2 py-0.5 text-[10px] font-semibold whitespace-nowrap',
                                          feeMeta.className
                                        )}
                                      >
                                        {feeMeta.label}
                                      </span>
                                    </div>
                                  )}
                                </div>
                              </button>
                            </li>
                          );
                        })}
                      </ol>
                    )}
                  </div>
                </div>

                {/* ZET-Gated Venue, Weekend Date & Presenting Team / Priest */}
                <div className="rounded-xl border border-slate-200/90 bg-white p-3.5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="flex items-center gap-1.5 text-xs font-semibold text-[#53565A]">
                        <Lock className="h-3.5 w-3.5 text-[#CB333B] shrink-0" />
                        <span>Venue, Weekend Date &amp; Presenting Team</span>
                        <span className="rounded-full bg-[#FFFDF4] border border-[#F0B323]/60 px-2 py-0.5 text-[10px] font-semibold text-[#8C6400]">
                          ZET Approval Required
                        </span>
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#53565A]/75 break-words">
                        {activeWeekend.venueName} · {activeWeekend.startDate} to{' '}
                        {activeWeekend.endDate} · Priest: {resolvedTeam.presentingPriest || 'TBD'}
                      </p>
                    </div>
                    {canEdit && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setZetEditorOpen((v) => !v)}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        {zetEditorOpen
                          ? 'Hide'
                          : isZetApprover
                            ? 'Edit (ZET)'
                            : 'Request Change'}
                      </Button>
                    )}
                  </div>

                  {/* Pending ZET Approval Banner */}
                  {activePendingZetChange && (
                    <div className="rounded-xl border border-[#F0B323] bg-[#FFFDF4] p-3 text-xs space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold text-[#8C6400]">
                          ⏳ Awaiting ZET Approval (requested {activePendingZetChange.requestedAt})
                        </span>
                        {isZetApprover && (
                          <div className="flex items-center gap-1.5">
                            <Button
                              type="button"
                              size="sm"
                              variant="primary"
                              onClick={() => applyZetGovernedChanges(activePendingZetChange)}
                            >
                              Approve &amp; Apply
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              onClick={() => {
                                setPendingZetChanges((prev) => {
                                  const next = { ...prev };
                                  delete next[activeWeekend.id];
                                  return next;
                                });
                                flashNotice('ZET declined the requested Weekend change.');
                              }}
                            >
                              Decline
                            </Button>
                          </div>
                        )}
                      </div>
                      <p className="text-[11px] text-[#53565A]/85 break-words">
                        Proposed Venue: <strong>{activePendingZetChange.venueName}</strong> · Dates:{' '}
                        <strong>
                          {activePendingZetChange.startDate} – {activePendingZetChange.endDate}
                        </strong>{' '}
                        · Priest: <strong>{activePendingZetChange.priest || 'TBD'}</strong>
                      </p>
                    </div>
                  )}

                  {zetEditorOpen && canEdit && (
                    <div className="space-y-3 border-t border-slate-100 pt-3">
                      <label className="block space-y-1 text-xs font-semibold text-[#53565A]">
                        <span>Retreat Venue (Dropdown)</span>
                        <Select
                          value={zetDraft.venueName}
                          onChange={(e) =>
                            setZetDraft((prev) => ({ ...prev, venueName: e.target.value }))
                          }
                          className="text-xs"
                        >
                          {venueDropdownOptions.map((venue) => (
                            <option key={venue} value={venue}>
                              {venue}
                            </option>
                          ))}
                        </Select>
                      </label>

                      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                        <label className="block space-y-1 text-xs font-semibold text-[#53565A]">
                          <span>Weekend Start Date</span>
                          <Input
                            type="date"
                            value={zetDraft.startDate}
                            onChange={(e) =>
                              setZetDraft((prev) => ({ ...prev, startDate: e.target.value }))
                            }
                            className="text-xs tabular-nums"
                          />
                        </label>
                        <label className="block space-y-1 text-xs font-semibold text-[#53565A]">
                          <span>Weekend End Date</span>
                          <Input
                            type="date"
                            value={zetDraft.endDate}
                            onChange={(e) =>
                              setZetDraft((prev) => ({ ...prev, endDate: e.target.value }))
                            }
                            className="text-xs tabular-nums"
                          />
                        </label>
                      </div>

                      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                        <label className="block space-y-1 text-xs font-semibold text-[#53565A]">
                          <span>Presenting Priest</span>
                          <Input
                            value={zetDraft.priest}
                            onChange={(e) =>
                              setZetDraft((prev) => ({ ...prev, priest: e.target.value }))
                            }
                            placeholder="e.g., Fr. Noel Reyes"
                            className="text-xs"
                          />
                        </label>
                        <label className="block space-y-1 text-xs font-semibold text-[#53565A]">
                          <span>Presenting Couple 1</span>
                          <Input
                            value={zetDraft.couple1}
                            onChange={(e) =>
                              setZetDraft((prev) => ({ ...prev, couple1: e.target.value }))
                            }
                            placeholder="Couple 1"
                            className="text-xs"
                          />
                        </label>
                        <label className="block space-y-1 text-xs font-semibold text-[#53565A]">
                          <span>Presenting Couple 2</span>
                          <Input
                            value={zetDraft.couple2}
                            onChange={(e) =>
                              setZetDraft((prev) => ({ ...prev, couple2: e.target.value }))
                            }
                            placeholder="Couple 2"
                            className="text-xs"
                          />
                        </label>
                        <label className="block space-y-1 text-xs font-semibold text-[#53565A]">
                          <span>Presenting Couple 3</span>
                          <Input
                            value={zetDraft.couple3}
                            onChange={(e) =>
                              setZetDraft((prev) => ({ ...prev, couple3: e.target.value }))
                            }
                            placeholder="Couple 3"
                            className="text-xs"
                          />
                        </label>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <p className="text-[11px] text-[#53565A]/75">
                          {isZetApprover
                            ? 'Signed in as ZET — changes apply immediately.'
                            : 'Changes to Venue, Dates, and Presenting Team require ZET approval before taking effect.'}
                        </p>
                        <Button
                          type="button"
                          size="sm"
                          variant="primary"
                          onClick={handleSubmitZetGatedChange}
                        >
                          {isZetApprover ? 'Approve & Save Changes' : 'Send to ZET for Approval'}
                        </Button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Companion Links */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/weekend/${activeWeekend.id}/staging`}
                      className="inline-flex min-h-[44px] sm:min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-[#53565A] hover:border-[#53565A]/40 transition-colors whitespace-nowrap"
                    >
                      <Compass className="h-3.5 w-3.5 text-[#F0B323]" />
                      60-Day Staging
                    </Link>
                    <Link
                      href={`/weekends/${activeWeekend.id}/pre-weekend`}
                      className="inline-flex min-h-[44px] sm:min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-[#53565A] hover:border-[#CB333B]/40 transition-colors whitespace-nowrap"
                    >
                      <Sparkles className="h-3.5 w-3.5 text-[#CB333B]" />
                      7-Track Prep
                    </Link>
                  </div>
                  {syncNotice && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {syncNotice}
                    </span>
                  )}
                </div>
              </div>
            )}
          </AdaptiveWidgetCard>

      <WeekendDetailModal
        weekendId={bannerDetailWeekendId}
        canEdit={canEdit}
        onClose={() => setBannerDetailWeekendId(null)}
      />

      <PillarFlaggedEffortsStrip pillar="pillar_weekend" weekendId={activeWeekend.id} />

      {/* ===================================================================== */}
      {/* SECTION 3: Weekend Task List & Weekend Info (2-Column, Full Edit)      */}
      {/* ===================================================================== */}
      <section
        aria-label="Weekend Task List and Weekend Info"
        className="p1-below-grid grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-12 items-start"
      >
        {/* Left: Weekend Task List */}
        <div className="lg:col-span-7 min-w-0">
          <AdaptiveWidgetCard
            title="Weekend Task List"
            category="Pillar 1 · Pre-Weekend Checklist"
            subtitle={`${completedTasksCount} of ${tasks.length} pre-Weekend tasks completed`}
            icon={<ClipboardCheck className="h-5 w-5" />}
            iconContainerClass="bg-[#CB333B]/10 text-[#CB333B]"
            accent="teal"
            metrics={[
              {
                value: `${completedTasksCount}/${tasks.length}`,
                label: 'Tasks Done',
                tone: completedTasksCount === tasks.length && tasks.length > 0 ? 'emerald' : 'teal',
              },
            ]}
            inlineClassName="overflow-hidden"
          >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-3.5 sm:px-5">
            <div>
              <h2 className="font-heading text-base font-semibold text-[#53565A] flex items-center gap-2">
                <ClipboardCheck className="h-4 w-4 text-[#CB333B]" />
                Weekend Task List
              </h2>
              <p className="mt-0.5 text-xs text-[#53565A]/75 tabular-nums">
                {completedTasksCount} of {tasks.length} pre-Weekend tasks completed
              </p>
            </div>
            {canEdit && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setTaskModal({ open: true, mode: 'create', task: null })}
              >
                <Plus className="h-3.5 w-3.5" />
                Add Task
              </Button>
            )}
          </div>

          {tasks.length === 0 ? (
            <div className="p-6 text-center space-y-2.5">
              <p className="text-xs text-[#53565A]/75">
                No pre-Weekend checklist items logged yet for {activeTitleName}.
              </p>
              {canEdit && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setTaskModal({ open: true, mode: 'create', task: null })}
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add First Task
                </Button>
              )}
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {tasks.map((task, idx) => (
                <div
                  key={task.id}
                  className={cn(
                    'flex items-start gap-3 px-4 py-3 sm:px-5 transition-colors',
                    task.completed ? 'bg-slate-50/70' : 'hover:bg-[#FFFDF7]'
                  )}
                >
                  <button
                    type="button"
                    disabled={!canEdit}
                    onClick={() => handleToggleTask(task)}
                    aria-label={
                      task.completed ? `Reopen ${task.title}` : `Complete ${task.title}`
                    }
                    className="mt-0.5 shrink-0 cursor-pointer text-[#CB333B] disabled:cursor-default"
                  >
                    {task.completed ? (
                      <CheckCircle2 className="h-4.5 w-4.5 text-emerald-600" />
                    ) : (
                      <Circle className="h-4.5 w-4.5 text-slate-400 hover:text-[#CB333B]" />
                    )}
                  </button>

                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => setTaskModal({ open: true, mode: 'edit', task })}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setTaskModal({ open: true, mode: 'edit', task });
                      }
                    }}
                    className="min-w-0 flex-1 cursor-pointer space-y-1"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-[#53565A]">
                        {task.milestoneTag}
                      </span>
                      {task.dueDate && (
                        <span className="font-mono text-[11px] text-[#53565A]/70 tabular-nums">
                          Due {task.dueDate}
                        </span>
                      )}
                    </div>
                    <p
                      className={cn(
                        'text-xs sm:text-sm font-semibold leading-snug',
                        task.completed ? 'text-[#53565A]/55 line-through' : 'text-[#53565A]'
                      )}
                    >
                      {task.title}
                    </p>
                    {task.assignee && (
                      <p className="text-[11px] text-[#53565A]/75">
                        Assigned to: <span className="font-medium text-[#53565A]">{task.assignee}</span>
                      </p>
                    )}
                  </div>

                  {canEdit && (
                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => handleMoveTask(idx, -1)}
                        aria-label="Move task up"
                        className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-[#53565A] disabled:opacity-30"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === tasks.length - 1}
                        onClick={() => handleMoveTask(idx, 1)}
                        aria-label="Move task down"
                        className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-[#53565A] disabled:opacity-30"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setTaskModal({ open: true, mode: 'edit', task })}
                        aria-label="Edit task"
                        className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-[#CB333B]"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
          </AdaptiveWidgetCard>
        </div>

        {/* Right: Weekend Info Card (Border-Signaled Pop-Up Widget) */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => setInfoModalOpen(true)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setInfoModalOpen(true);
            }
          }}
          className="lg:col-span-5 cursor-pointer rounded-2xl border-2 border-[#00A3AD]/65 lg:border lg:border-gray-100/80 bg-white shadow-sm transition-all duration-150 hover:border-[#00A3AD] hover:shadow-md active:scale-[0.99] overflow-hidden"
        >
          <div className="flex items-center justify-between gap-2 border-b border-slate-200 px-4 py-3.5 sm:px-5">
            <div>
              <h2 className="font-heading text-base font-semibold text-[#53565A] flex items-center gap-2">
                <CalendarDays className="h-4 w-4 text-[#00A3AD]" />
                Weekend Info &amp; Team
              </h2>
              <p className="mt-0.5 text-xs text-[#53565A]/75">
                {activeTitleName} Weekend • Click to edit format, venue &amp; team
              </p>
            </div>
            {canEdit && (
              <span className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-[#FAFAF8] px-2.5 py-1 text-xs font-semibold text-[#53565A]">
                <Pencil className="h-3 w-3 text-[#CB333B]" />
                Edit
              </span>
            )}
          </div>

          {/* Phone compact metric pills */}
          <div className="app-mobile-only-flex flex md:hidden flex-wrap items-center gap-1.5 px-4 py-3">
            <span className="inline-flex items-center rounded-full border border-[#00A3AD]/30 bg-[#F0FAFB] px-2.5 py-0.5 text-[11px] font-semibold text-[#007a82]">
              {activeFormatMode}
            </span>
            <span className="inline-flex items-center rounded-full border border-slate-200 bg-[#FAFAF8] px-2.5 py-0.5 text-[11px] font-medium text-[#53565A] truncate max-w-full">
              {activeWeekend.venueName}
            </span>
          </div>

          <div className="app-desktop-only-block hidden md:block p-4 sm:p-5 space-y-4 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-[#FAFAF8] px-3.5 py-2.5">
              <div>
                <p className="text-[11px] font-medium text-[#53565A]/70">Format Mode</p>
                <p className="font-semibold text-[#53565A]">{activeFormatMode}</p>
              </div>
              <span
                className={cn(
                  'inline-flex items-center gap-1 text-[11px] font-semibold',
                  isLiveIn ? 'text-emerald-700' : 'text-amber-700'
                )}
              >
                <Hotel className="h-3.5 w-3.5" />
                {isLiveIn ? 'Rooming Active' : 'No Overnight Rooming'}
              </span>
            </div>

            <div className="space-y-2">
              <div className="flex items-start justify-between gap-3">
                <span className="text-[#53565A]/70 shrink-0">Dates</span>
                <span className="font-mono font-semibold text-[#53565A] text-right tabular-nums">
                  {activeWeekend.startDate} to {activeWeekend.endDate}
                </span>
              </div>
              <div className="flex items-start justify-between gap-3">
                <span className="text-[#53565A]/70 shrink-0 flex items-center gap-1">
                  <MapPin className="h-3 w-3 text-[#CB333B]" />
                  Venue
                </span>
                <span className="font-semibold text-[#53565A] text-right">
                  {activeWeekend.venueName || 'Venue TBA'}
                </span>
              </div>
            </div>

            <div className="border-t border-slate-100 pt-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#53565A]/70">
                  Presenting Teams &amp; Admin
                </p>
                {resolvedTeam.pillar2Synced && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#007a82]">
                    <Link2 className="h-3 w-3" />
                    Synced with Pillar 2
                  </span>
                )}
              </div>

              <dl className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-[#53565A]/70">1st Setter</dt>
                  <dd className="font-semibold text-[#53565A]">
                    {resolvedTeam.presentingCouple1 || 'TBA'}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-[#53565A]/70">2nd Setter</dt>
                  <dd className="font-semibold text-[#53565A]">
                    {resolvedTeam.presentingCouple2 || 'TBA'}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-[#53565A]/70">3rd Setter</dt>
                  <dd className="font-semibold text-[#53565A]">
                    {resolvedTeam.presentingCouple3 || 'TBA'}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-[#53565A]/70">Presenting Priest</dt>
                  <dd className="font-semibold text-[#53565A]">
                    {resolvedTeam.presentingPriest || 'TBA'}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-1.5">
                  <dt className="text-[#53565A]/70">Weekend Admin</dt>
                  <dd className="font-semibold text-[#CB333B]">
                    {resolvedTeam.adminCouple || 'TBA'}
                  </dd>
                </div>
              </dl>
            </div>
          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* SECTION 4: Salubong & Pre-Weekend Operational Finances (2 Clickable)   */}
      {/* ===================================================================== */}
      <section
        aria-label="Salubong Coordination and Pre-Weekend Operational Finances"
        className="grid grid-cols-1 gap-5 md:grid-cols-2"
      >
        {/* Card A: Salubong Coordination (Compact Bordered Widget on Phone) */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => setSalubongModalOpen(true)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setSalubongModalOpen(true);
            }
          }}
          className="cursor-pointer rounded-2xl border-2 border-[#F0B323]/75 lg:border lg:border-gray-100/80 bg-white p-4 sm:p-5 space-y-3 sm:space-y-4 shadow-sm transition-all hover:border-[#F0B323] hover:shadow-md active:scale-[0.99]"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h2 className="font-heading text-base font-semibold text-[#53565A] flex items-center gap-2">
                <HeartHandshake className="h-4.5 w-4.5 shrink-0 text-[#CB333B]" />
                Salubong Coordination
              </h2>
              <p className="mt-0.5 text-xs text-[#53565A]/75">
                Enrichment presenter, confirmed RSVPs &amp; Prayer-Couple cross-check
              </p>
            </div>
            <span className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-[#FAFAF8] px-2.5 py-1 text-xs font-semibold text-[#53565A]">
              <Pencil className="h-3 w-3 text-[#CB333B]" />
              Manage
            </span>
          </div>

          {/* Phone compact metric pills */}
          <div className="app-mobile-only-flex flex md:hidden flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center rounded-full border border-[#00A3AD]/30 bg-[#F0FAFB] px-2.5 py-0.5 text-[11px] font-semibold text-[#007a82] tabular-nums">
              {confirmedSalubongCount} RSVPs ({confirmedSalubongPax} pax)
            </span>
            <span className="inline-flex items-center rounded-full border border-[#F0B323]/45 bg-[#FFFDF4] px-2.5 py-0.5 text-[11px] font-semibold text-[#8C6400]">
              {activeWeekend.salubongEnrichmentBy || 'Presenter TBD'}
            </span>
          </div>

          <div className="app-desktop-only-grid hidden md:grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
            <div className="rounded-xl border border-slate-200 bg-[#FAFAF8] p-3">
              <p className="text-[11px] text-[#53565A]/70">Enrichment Presenter</p>
              <p className="mt-1 font-semibold text-[#53565A] truncate">
                {activeWeekend.salubongEnrichmentBy || 'Not yet assigned'}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-[#FAFAF8] p-3">
              <p className="text-[11px] text-[#53565A]/70">Confirmed Attendees</p>
              <p className="mt-1 font-mono font-bold text-[#007a82] tabular-nums">
                {confirmedSalubongCount} RSVPs ({confirmedSalubongPax} pax)
              </p>
            </div>
          </div>

          {/* Prayer-Couple Cross-Check Flag */}
          <div
            className={cn(
              'app-desktop-only-block hidden md:block rounded-xl border px-3.5 py-3 text-xs',
              unconfirmedPrayerCouples.length === 0
                ? 'border-emerald-200 bg-emerald-50/50 text-emerald-900'
                : 'border-amber-200 bg-amber-50/60 text-amber-950'
            )}
          >
            {unconfirmedPrayerCouples.length === 0 ? (
              <p className="flex items-center gap-1.5 font-semibold">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                All assigned Prayer Couples confirmed for Salubong with Palanca &amp; Vigil Candles.
              </p>
            ) : (
              <div className="space-y-1">
                <p className="flex items-center gap-1.5 font-semibold">
                  <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
                  <span className="tabular-nums">{unconfirmedPrayerCouples.length}</span> Prayer
                  Couple {unconfirmedPrayerCouples.length === 1 ? 'check needs' : 'checks need'}{' '}
                  follow-up
                </p>
                <p className="text-[11px] opacity-85 truncate">
                  {unconfirmedPrayerCouples
                    .slice(0, 3)
                    .map((r) =>
                      r.prayerCoupleName
                        ? `${r.prayerCoupleName} (${r.salubongConfirmed ? 'Palanca/Candle' : 'Salubong RSVP'})`
                        : `${r.candidateLabel} (Unassigned)`
                    )
                    .join(' • ')}
                </p>
              </div>
            )}
          </div>

          {/* Synced Confirmed Volunteers from Pillar 3 (Community) */}
          {(() => {
            const confirmedHelpers = weekendVolunteerSignups.filter(
              (v) => v.weekendId === activeWeekend.id && v.confirmed
            );
            if (confirmedHelpers.length === 0) return null;
            return (
              <div className="app-desktop-only-block hidden md:block rounded-xl border border-[#00A3AD]/25 bg-[#00A3AD]/5 px-3.5 py-2.5 text-xs">
                <p className="font-semibold text-[#007a82]">
                  Community Volunteers Ready to Help ({confirmedHelpers.length})
                </p>
                <p className="mt-0.5 text-[11px] text-[#53565A]/80 truncate">
                  {confirmedHelpers
                    .slice(0, 3)
                    .map((v) => `${v.coupleName} (${v.area.replace(/_/g, ' ')})`)
                    .join(' · ')}
                </p>
              </div>
            );
          })()}
        </div>

        {/* Card B: Pre-Weekend Finances (Strictly Pillar 1 Admin, Pillar 4 Finance, and ZET) */}
        {canViewFinancials && (
        <div
          role="button"
          tabIndex={0}
          onClick={() => setFinanceModalOpen(true)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setFinanceModalOpen(true);
            }
          }}
          className="cursor-pointer rounded-2xl border-2 border-[#00A3AD]/65 lg:border lg:border-gray-100/80 bg-white p-4 sm:p-5 space-y-3 sm:space-y-4 shadow-sm transition-all hover:border-[#00A3AD] hover:shadow-md active:scale-[0.99]"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h2 className="font-heading text-base font-semibold text-[#53565A] flex items-center gap-2">
                <Wallet className="h-4.5 w-4.5 shrink-0 text-[#00A3AD]" />
                Pre-Weekend Finances
              </h2>
              <p className="mt-0.5 text-xs text-[#53565A]/75">
                Registration fees, retreat house deposit/balance &amp; supplies budget
              </p>
            </div>
            <span className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-[#FAFAF8] px-2.5 py-1 text-xs font-semibold text-[#53565A]">
              <Pencil className="h-3 w-3 text-[#CB333B]" />
              Edit
            </span>
          </div>

          {/* Phone compact metric pills */}
          <div className="app-mobile-only-flex flex md:hidden flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800 tabular-nums">
              {formatPHP(feeSummary.totalCollected)} Collected
            </span>
            <span className="inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 tabular-nums">
              Pending {formatPHP(feeSummary.pendingBalance)}
            </span>
          </div>

          <div className="app-desktop-only-grid hidden md:grid grid-cols-1 gap-2.5 sm:grid-cols-3 text-xs">
            <div className="rounded-xl border border-slate-200 bg-[#FAFAF8] p-3">
              <p className="text-[11px] text-[#53565A]/70">Fees Collected</p>
              <p className="mt-1 font-mono font-bold text-emerald-700 tabular-nums">
                {formatPHP(feeSummary.totalCollected)}
              </p>
              <p className="mt-0.5 font-mono text-[10px] text-[#53565A]/70 tabular-nums">
                Pending {formatPHP(feeSummary.pendingBalance)}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-[#FAFAF8] p-3">
              <p className="text-[11px] text-[#53565A]/70">Venue Balance</p>
              <p className="mt-1 font-mono font-bold text-[#CB333B] tabular-nums">
                {formatPHP(operationalFinance.venueBalanceDue)}
              </p>
              <p className="mt-0.5 font-mono text-[10px] text-[#53565A]/70 tabular-nums">
                Dep. {formatPHP(operationalFinance.venueDepositPaid)}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-[#FAFAF8] p-3">
              <p className="text-[11px] text-[#53565A]/70">Ops Budget</p>
              <p className="mt-1 font-mono font-bold text-[#53565A] tabular-nums">
                {formatPHP(totalOperationalBudget)}
              </p>
              <p className="mt-0.5 font-mono text-[10px] text-[#53565A]/70 tabular-nums">
                Rate {formatPHP(operationalFinance.perCoupleRate)}/cpl
              </p>
            </div>
          </div>

          {/* Strict Confidentiality Guardrail — Non-Monetary Status Only */}
          <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs">
            <span className="flex items-center gap-1.5 font-medium text-[#53565A]">
              <Lock className="h-3.5 w-3.5 text-[#53565A]/75 shrink-0" />
              Sunday Take Report:
            </span>
            <span
              className={cn(
                'font-semibold',
                sundayTakeReportStatus === 'submitted_to_finance'
                  ? 'text-emerald-700'
                  : 'text-amber-700'
              )}
            >
              {sundayTakeReportStatus === 'submitted_to_finance'
                ? 'Submitted to Finance'
                : 'Pending'}
            </span>
          </div>
        </div>
        )}
      </section>

      {/* ===================================================================== */}
      {/* SECTION 4B: 1:1 Prayer Couple Offers & Sunday Love Letters            */}
      {/* ===================================================================== */}
      <AdaptiveWidgetCard
        title="1:1 prayer couple offers & sunday love letters"
        category="Pillar 1 · Spiritual Accompaniment"
        subtitle="Match community Prayer Couples (first names only) and collect Sunday Love Letters"
        icon={<Mail className="h-5 w-5" />}
        iconContainerClass="bg-[#CB333B]/10 text-[#CB333B]"
        accent="red"
        metrics={[
          { value: activeWeekendOffers.length, label: 'Offers', tone: 'red' },
          {
            value: activeWeekendOffers.filter(
              (o) => o.loveLetterMode === 'in_app' && Boolean(o.loveLetterText?.trim())
            ).length,
            label: 'Letters Ready',
            tone: 'emerald',
          },
        ]}
        modalMaxWidthClass="sm:max-w-3xl"
      >
        <div className="p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-heading text-base font-medium lowercase text-[#53565A] flex items-center gap-2">
              <Mail className="h-4.5 w-4.5 text-[#CB333B]" />
              1:1 prayer couple offers &amp; sunday love letters
            </h2>
            <p className="mt-0.5 text-xs text-[#53565A]/75">
              Match community Prayer Couples with attending candidates (RA 10173 guardrail: only
              first names/nicknames are shared) and collect Sunday Love Letters for printing before
              Friday night.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="rounded-full border border-slate-200 bg-[#FAFAF8] px-3 py-1 font-semibold text-[#53565A]">
              {activeWeekendOffers.length} offer{activeWeekendOffers.length === 1 ? '' : 's'}
            </span>
            <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 font-semibold text-emerald-800">
              {
                activeWeekendOffers.filter(
                  (o) =>
                    o.loveLetterMode === 'in_app' && Boolean(o.loveLetterText?.trim())
                ).length
              }{' '}
              in-app letter{activeWeekendOffers.filter((o) => o.loveLetterMode === 'in_app' && Boolean(o.loveLetterText?.trim())).length === 1 ? '' : 's'} ready
            </span>
          </div>
        </div>

        {activeWeekendOffers.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 bg-[#FAFAF8] px-4 py-6 text-center text-xs text-[#53565A]/75">
            No 1:1 Prayer Couple offers recorded for this Weekend yet. Members can offer right from
            the <strong>Sustain the Next Weekend</strong> card at the top of any home screen.
          </div>
        ) : (
          <div className="space-y-2.5">
            {activeWeekendOffers.map((offer) => {
              const selectedRegId =
                offerCandidateDraft[offer.id] ?? offer.matchedCandidateId ?? '';
              const hasInAppLetter =
                offer.loveLetterMode === 'in_app' && Boolean(offer.loveLetterText?.trim());
              const isHandwritten = offer.loveLetterMode === 'handwritten';

              return (
                <div
                  key={offer.id}
                  className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-[#FAFAF8] p-3.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-sm text-[#53565A]">
                        {offer.prayerCoupleName}
                      </span>
                      {offer.canAttendSalubong && (
                        <span className="rounded-full border border-[#00A3AD]/30 bg-[#00A3AD]/10 px-2 py-0.5 text-[10px] font-semibold text-[#007a82]">
                          Salubong Going ✓
                        </span>
                      )}
                      {offer.postWeekendCallDone && (
                        <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">
                          Welcome Call Done ✓
                        </span>
                      )}
                    </div>

                    {offer.matchedCandidateFirstNames ? (
                      <p className="text-xs text-[#53565A]/85">
                        Matched to:{' '}
                        <strong className="text-[#CB333B]">
                          {offer.matchedCandidateFirstNames}
                        </strong>{' '}
                        <span className="text-[11px] text-[#53565A]/65">
                          (first names only visible to Prayer Couple)
                        </span>
                      </p>
                    ) : (
                      <p className="text-xs text-amber-800 font-medium">
                        Offered &amp; ready — awaiting Pillar 1 candidate match
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-2 pt-0.5 text-[11px]">
                      {hasInAppLetter ? (
                        <span className="font-semibold text-emerald-700">
                          ✓ In-app Sunday Love Letter submitted
                        </span>
                      ) : isHandwritten ? (
                        <span className="font-semibold text-[#007a82]">
                          ✓ Bringing handwritten / printed letter to venue
                        </span>
                      ) : offer.matchedCandidateId ? (
                        <span className="text-amber-700">
                          Awaiting Sunday Love Letter (due before Friday night)
                        </span>
                      ) : null}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {canReadLoveLetters && hasInAppLetter && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => setViewingLetterOffer(offer)}
                        className="border-[#CB333B]/35 text-[#CB333B] hover:bg-red-50"
                      >
                        <Mail className="h-3.5 w-3.5" />
                        Read / Print Letter
                      </Button>
                    )}

                    {canEdit && registrations.length > 0 && (
                      <div className="flex w-full sm:w-auto flex-wrap items-center gap-1.5">
                        <Select
                          aria-label={`Select candidate for ${offer.prayerCoupleName}`}
                          value={selectedRegId}
                          onChange={(e) =>
                            setOfferCandidateDraft((prev) => ({
                              ...prev,
                              [offer.id]: e.target.value,
                            }))
                          }
                          className="h-9 min-w-0 flex-1 sm:min-w-[175px] text-xs"
                        >
                          <option value="">Choose candidate...</option>
                          {registrations.map((reg) => (
                            <option key={reg.id} value={reg.id}>
                              {extractCandidateFirstNamesOnly(reg)} ({reg.husbandName}
                              {reg.wifeName ? ` & ${reg.wifeName}` : ''})
                            </option>
                          ))}
                        </Select>
                        <Button
                          type="button"
                          size="sm"
                          disabled={!selectedRegId}
                          onClick={() => handleMatchPrayerCoupleOffer(offer, selectedRegId)}
                        >
                          {offer.matchedCandidateId ? 'Update Match' : 'Match'}
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
        </div>
      </AdaptiveWidgetCard>

      {/* ===================================================================== */}
      {/* PAST WEEKENDS ARCHIVE (GRID / LIST VIEW TOGGLE)                       */}
      {/* ===================================================================== */}
      <PastWeekendsDirectory
        canEdit={canEdit}
        onSelectWeekend={(id) => setBannerDetailWeekendId(id)}
      />

      {/* ===================================================================== */}
      {/* CROSS-PILLAR INTERCONNECTION (READ-ONLY)                               */}
      {/* ===================================================================== */}
      <CrossPillarHandoffs currentPillar="weekend" />

      {/* ===================================================================== */}
      {/* MODALS (Standardized top-right X, Esc & backdrop dismissible)          */}
      {/* ===================================================================== */}
      <AttendeeRegistrationModal
        open={attendeeModal.open}
        mode={attendeeModal.mode}
        weekendId={activeWeekend.id}
        formatMode={activeFormatMode}
        registration={attendeeModal.registration}
        canEdit={canEdit}
        onClose={() => setAttendeeModal((prev) => ({ ...prev, open: false }))}
        onSave={handleSaveRegistration}
        onDelete={handleDeleteRegistration}
      />

      <WeekendTaskModal
        open={taskModal.open}
        mode={taskModal.mode}
        weekendId={activeWeekend.id}
        weekendStartDate={activeWeekend.startDate}
        task={taskModal.task}
        nextSortOrder={tasks.length + 1}
        canEdit={canEdit}
        onClose={() => setTaskModal((prev) => ({ ...prev, open: false }))}
        onSave={handleSaveTask}
        onDelete={handleDeleteTask}
      />

      <WeekendInfoEditModal
        open={infoModalOpen}
        weekend={activeWeekend}
        resolvedTeam={resolvedTeam}
        canEdit={canEdit}
        onClose={() => setInfoModalOpen(false)}
        onSave={handleSaveWeekendInfo}
      />

      <SalubongCoordinationModal
        open={salubongModalOpen}
        weekendId={activeWeekend.id}
        weekendLabel={activeTitleName}
        salubongEnrichmentBy={activeWeekend.salubongEnrichmentBy ?? ''}
        confirmations={salubongConfirmations}
        registrations={registrations}
        canEdit={canEdit}
        onClose={() => setSalubongModalOpen(false)}
        onSavePresenter={handleSaveSalubongPresenter}
        onUpsertConfirmation={handleUpsertSalubong}
        onDeleteConfirmation={handleDeleteSalubong}
      />

      <OperationalFinanceModal
        open={financeModalOpen}
        weekendId={activeWeekend.id}
        weekendLabel={activeTitleName}
        finance={operationalFinance}
        registrations={registrations}
        sundayTakeReportStatus={sundayTakeReportStatus}
        canEdit={canEdit}
        onClose={() => setFinanceModalOpen(false)}
        onSave={handleSaveOperationalFinance}
      />

      {/* Sunday Love Letter Viewer Modal (Pillar 1 / Presenting Team / ZET) */}
      {viewingLetterOffer && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="love-letter-viewer-title"
          onClick={() => setViewingLetterOffer(null)}
        >
          <div
            className="flex max-h-[88vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-slate-200 bg-[#FFFDF8] px-5 py-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-[#CB333B]">
                  Sunday Love Letter · Confidential Palanca
                </p>
                <h3
                  id="love-letter-viewer-title"
                  className="mt-0.5 font-heading text-lg font-medium lowercase text-[#53565A]"
                >
                  for {viewingLetterOffer.matchedCandidateFirstNames ?? 'candidate couple'}
                </h3>
                <p className="text-xs text-[#53565A]/75">
                  From Prayer Couple: <strong>{viewingLetterOffer.prayerCoupleName}</strong>
                </p>
              </div>
              <button
                type="button"
                aria-label="Close Love Letter"
                onClick={() => setViewingLetterOffer(null)}
                className="rounded-lg p-1.5 text-[#53565A]/70 transition-colors hover:bg-slate-100 hover:text-[#53565A]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-5">
              <div className="rounded-2xl border border-[#F0B323]/40 bg-[#FFFDF4] p-5 text-sm leading-relaxed text-[#53565A] whitespace-pre-wrap">
                {viewingLetterOffer.loveLetterText}
              </div>
              {viewingLetterOffer.loveLetterSubmittedAt && (
                <p className="mt-3 text-[11px] text-[#53565A]/65">
                  Submitted {new Date(viewingLetterOffer.loveLetterSubmittedAt).toLocaleString()}
                </p>
              )}
            </div>

            <div className="flex items-center justify-between gap-2 border-t border-slate-200 bg-[#FAFAF8] px-5 py-3">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => window.print()}
              >
                <Printer className="h-3.5 w-3.5" />
                Print for Sunday Palanca
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setViewingLetterOffer(null)}
              >
                Close
              </Button>
            </div>
          </div>
        </div>
      )}

      <GoogleSheetsWriteConfirmModal
        open={pushConfirmOpen}
        title="Push Weekend Sign-Ups to Google Sheets?"
        spreadsheetLabel="WWME DOP Master Directory"
        tabsLabel="Form responses 1 (A:V)"
        summaryLines={[
          `Writes ${registrations.length} sign-up ${registrations.length === 1 ? 'record' : 'records'} for ${activeTitleName} Weekend (including Web Portal /apply submissions).`,
          'Appends any new rows to WWME DOP Master Directory (Form responses 1) in exact 22-column order.',
          'Matching records for the same Weekend schedule are deduplicated automatically.',
        ]}
        previewItems={registrations.map((r) =>
          r.applicantType === 'couple'
            ? `${r.husbandName}${r.wifeName ? ` & ${r.wifeName}` : ''}`
            : r.husbandName
        )}
        busy={pushingToSheet}
        onConfirm={() => void handleConfirmPushRegistrationsToSheet()}
        onCancel={() => setPushConfirmOpen(false)}
      />
    </div>
  );
}
