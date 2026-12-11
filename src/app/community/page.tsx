'use client';

import { useEffect, useMemo, useState, type FormEvent } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Award,
  BookOpen,
  CalendarDays,
  CalendarHeart,
  Check,
  CheckCircle2,
  Clock,
  Eye,
  Flame,
  HandHeart,
  Heart,
  HeartHandshake,
  Lock,
  Mail,
  MapPin,
  Plus,
  Send,
  Sparkles,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { Card,
  Button,
  Input,
  Select,
  Textarea,
} from '@/components/ui/primitives';
import { RoleDashboardHero } from '@/components/RoleDashboardHero';
import { AdaptiveWidgetCard } from '@/components/AdaptiveWidgetCard';
import { PillarFlaggedEffortsStrip } from '@/components/sustain/PillarFlaggedEffortsStrip';
import { CrossPillarHandoffs } from '@/components/CrossPillarHandoffs';
import { CommunityProfileApprovalsQueue } from '@/components/roster/CommunityProfileApprovalsQueue';
import { GraduateWelcomeModal } from '@/components/community/GraduateWelcomeModal';
import { LoveCircleModal } from '@/components/community/LoveCircleModal';
import { VigilAndSalubongModal } from '@/components/community/VigilAndSalubongModal';
import { CommunityEventModal } from '@/components/community/CommunityEventModal';
import { PastoralCareModal } from '@/components/community/PastoralCareModal';
import { useFirebaseAuth } from '@/components/providers/FirebaseProvider';
import { usePermissions } from '@/hooks/usePermissions';
import { useCommunioStore } from '@/store/useCommunioStore';
import { isBootstrappedMasterZetEmail } from '@/lib/firebase';
import {
  BRIDGE_STATUS_LABELS,
  PASTORAL_CARE_CATEGORY_META,
  VOLUNTEER_AREA_META,
  buildInitialGraduatesForCommunity,
  buildInitialPastoralCareNotes,
  buildInitialVolunteerSignups,
  deletePastoralCareNoteInFirestore,
  deleteWeekendGraduateInFirestore,
  deleteWeekendVolunteerInFirestore,
  formatMemberPastoralName,
  getCircleMembersNeedingWarmHello,
  isHostCoupleForCircle,
  subscribeCommunityPillarCollections,
  upsertCommunityEventFullInFirestore,
  upsertLoveCircleFullInFirestore,
  upsertPastoralCareNoteInFirestore,
  upsertWeekendGraduateInFirestore,
  upsertWeekendVolunteerInFirestore,
} from '@/lib/community-pillar-sync';
import { buildHydratedVigilGrid } from '@/lib/sustain-weekend-sync';
import { cn, formatWeekendName, getNextUpcomingWeekend } from '@/lib/utils';
import type {
  CommunityEvent,
  CommunityProfile,
  GraduateBridgeStatus,
  LoveCircle,
  PastoralCareNote,
  WeekendGraduateRecord,
  WeekendVolunteerArea,
  WeekendVolunteerSignup,
} from '@/types/communio';

const VOLUNTEER_AREAS: WeekendVolunteerArea[] = [
  'hospitality',
  'hosting',
  'transportation',
  'parish_sharing',
  'prayer_vigil',
];

const GATHERING_TYPE_LABEL: Record<string, string> = {
  world_marriage_day: 'World Marriage Day · 2nd Sun of Feb',
  world_priest_day: 'World Priest Day · 3rd Sun of Sep',
  anniversary: 'Chapter Anniversary',
  family_day: 'Family Day / Camp',
  enrichment_session: 'Community Enrichment',
};

interface MilestoneCelebrant {
  profile: CommunityProfile;
  years: number;
  tier: 'Silver (25th)' | 'Ruby (40th)' | 'Golden (50th)';
  anniversaryLabel: string;
  dateStr: string;
}

function getNextAnnualDate(monthZeroBased: number, nthWeekday: { weekday: number; nth: number }, referenceMs: number): string {
  const ref = new Date(referenceMs);
  const year = ref.getFullYear();
  const buildForYear = (y: number) => {
    const first = new Date(y, monthZeroBased, 1);
    const offset = (nthWeekday.weekday - first.getDay() + 7) % 7;
    const day = 1 + offset + (nthWeekday.nth - 1) * 7;
    return new Date(y, monthZeroBased, day);
  };
  let target = buildForYear(year);
  if (target.getTime() < referenceMs) {
    target = buildForYear(year + 1);
  }
  const yyyy = target.getFullYear();
  const mm = String(target.getMonth() + 1).padStart(2, '0');
  const dd = String(target.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}T09:00:00`;
}

export default function PillarCommunityHomePage() {
  const { canEditPillar } = usePermissions();
  const canManage = canEditPillar('pillar_community');
  const { firebaseUser } = useFirebaseAuth();

  // Stable reference timestamp captured once on mount to keep render pure
  const [referenceMs] = useState(() => Date.now());
  const currentYear = new Date(referenceMs).getFullYear();

  // Store selectors
  const weekends = useCommunioStore((s) => s.weekends);
  const candidates = useCommunioStore((s) => s.candidates);
  const candidatePrayerMatches = useCommunioStore((s) => s.candidatePrayerMatches);
  const postWeekendBridging = useCommunioStore((s) => s.postWeekendBridging);
  const loveCircles = useCommunioStore((s) => s.loveCircles);
  const addLoveCircle = useCommunioStore((s) => s.addLoveCircle);
  const updateLoveCircle = useCommunioStore((s) => s.updateLoveCircle);
  const communityProfiles = useCommunioStore((s) => s.communityProfiles);
  const updateCommunityProfile = useCommunioStore((s) => s.updateCommunityProfile);
  const claimedProfileId = useCommunioStore((s) => s.claimedProfileId);
  const communityEvents = useCommunioStore((s) => s.communityEvents);
  const addCommunityEvent = useCommunioStore((s) => s.addCommunityEvent);
  const updateCommunityEvent = useCommunioStore((s) => s.updateCommunityEvent);
  const libraryDocuments = useCommunioStore((s) => s.libraryDocuments);
  const prayerVigilSlots = useCommunioStore((s) => s.prayerVigilSlots);
  const assignPrayerVigilSlot = useCommunioStore((s) => s.assignPrayerVigilSlot);
  const sundayCommunityRsvps = useCommunioStore((s) => s.sundayCommunityRsvps);
  const addSundayCommunityRsvp = useCommunioStore((s) => s.addSundayCommunityRsvp);
  const deleteSundayCommunityRsvp = useCommunioStore((s) => s.deleteSundayCommunityRsvp);
  const candidateReferrals = useCommunioStore((s) => s.candidateReferrals);
  const updateCandidateReferral = useCommunioStore((s) => s.updateCandidateReferral);
  const pastoralCareAlerts = useCommunioStore((s) => s.pastoralCareAlerts);
  const milestonePalancaNotes = useCommunioStore((s) => s.milestonePalancaNotes);
  const addMilestonePalancaNote = useCommunioStore((s) => s.addMilestonePalancaNote);

  // Pillar 3 collections from store
  const storeGraduates = useCommunioStore((s) => s.weekendGraduates);
  const upsertWeekendGraduate = useCommunioStore((s) => s.upsertWeekendGraduate);
  const deleteWeekendGraduate = useCommunioStore((s) => s.deleteWeekendGraduate);
  const storeVolunteers = useCommunioStore((s) => s.weekendVolunteerSignups);
  const upsertWeekendVolunteerSignup = useCommunioStore((s) => s.upsertWeekendVolunteerSignup);
  const deleteWeekendVolunteerSignup = useCommunioStore((s) => s.deleteWeekendVolunteerSignup);
  const storePastoralNotes = useCommunioStore((s) => s.pastoralCareNotes);
  const upsertPastoralCareNote = useCommunioStore((s) => s.upsertPastoralCareNote);
  const deletePastoralCareNote = useCommunioStore((s) => s.deletePastoralCareNote);

  // Live Firestore snapshots (when signed in with verified Firebase account)
  const [cloudGraduates, setCloudGraduates] = useState<WeekendGraduateRecord[] | null>(null);
  const [cloudVolunteers, setCloudVolunteers] = useState<WeekendVolunteerSignup[] | null>(null);
  const [cloudPastoralNotes, setCloudPastoralNotes] = useState<PastoralCareNote[] | null>(null);

  const canCloudWrite = Boolean(firebaseUser && firebaseUser.emailVerified);
  const isBootstrappedZet = isBootstrappedMasterZetEmail(firebaseUser?.email);

  useEffect(() => {
    if (!firebaseUser || !firebaseUser.emailVerified) return;
    const unsub = subscribeCommunityPillarCollections({
      actorUid: firebaseUser.uid,
      isBootstrappedZet,
      canAccessPastoralCare: canManage,
      onGraduates: (items) => {
        if (items.length > 0) setCloudGraduates(items);
      },
      onVolunteers: (items) => {
        if (items.length > 0) setCloudVolunteers(items);
      },
      onPastoralCareNotes: (items) => {
        if (items.length > 0) setCloudPastoralNotes(items);
      },
    });
    return () => unsub();
  }, [firebaseUser, isBootstrappedZet, canManage]);

  const myProfile = useMemo(() => {
    if (claimedProfileId) {
      const found = communityProfiles.find((p) => p.id === claimedProfileId);
      if (found) return found;
    }
    if (firebaseUser?.email) {
      const lower = firebaseUser.email.toLowerCase();
      const byEmail = communityProfiles.find(
        (p) =>
          p.husbandEmail?.toLowerCase() === lower ||
          p.wifeEmail?.toLowerCase() === lower ||
          p.clergyEmail?.toLowerCase() === lower ||
          p.survivingSpouseEmail?.toLowerCase() === lower
      );
      if (byEmail) return byEmail;
    }
    return null;
  }, [claimedProfileId, communityProfiles, firebaseUser]);

  const currentMemberName =
    myProfile?.displayName || firebaseUser?.displayName || 'Community Member';

  const upcomingWeekend = useMemo(
    () => getNextUpcomingWeekend(weekends) ?? weekends[0] ?? null,
    [weekends]
  );

  // Derived data sets with clean fallbacks so the Community Home is always rich & alive
  const graduates = useMemo<WeekendGraduateRecord[]>(() => {
    if (cloudGraduates && cloudGraduates.length > 0) return cloudGraduates;
    if (storeGraduates.length > 0) return storeGraduates;
    return buildInitialGraduatesForCommunity({
      postWeekendBridging,
      candidates,
      candidatePrayerMatches,
      weekends,
    });
  }, [
    cloudGraduates,
    storeGraduates,
    postWeekendBridging,
    candidates,
    candidatePrayerMatches,
    weekends,
  ]);

  const volunteerSignups = useMemo<WeekendVolunteerSignup[]>(() => {
    if (cloudVolunteers && cloudVolunteers.length > 0) return cloudVolunteers;
    if (storeVolunteers.length > 0) return storeVolunteers;
    return upcomingWeekend ? buildInitialVolunteerSignups(upcomingWeekend.id) : [];
  }, [cloudVolunteers, storeVolunteers, upcomingWeekend]);

  const pastoralNotes = useMemo<PastoralCareNote[]>(() => {
    if (!canManage) return [];
    if (cloudPastoralNotes && cloudPastoralNotes.length > 0) return cloudPastoralNotes;
    if (storePastoralNotes.length > 0) return storePastoralNotes;
    return buildInitialPastoralCareNotes({
      pastoralCareAlerts,
      communityProfiles,
    });
  }, [
    canManage,
    cloudPastoralNotes,
    storePastoralNotes,
    pastoralCareAlerts,
    communityProfiles,
  ]);

  // Featured Community Gatherings (ensures WMD, World Priest Day, Chapter Anniversary, Enrichments & Family Day are always present)
  const displayedGatherings = useMemo<CommunityEvent[]>(() => {
    const relevant = communityEvents.filter(
      (ev) =>
        ev.eventType === 'enrichment_session' ||
        ev.eventType === 'family_day' ||
        ev.eventType === 'world_marriage_day' ||
        ev.eventType === 'world_priest_day' ||
        ev.eventType === 'anniversary'
    );

    const extras: CommunityEvent[] = [];
    if (!relevant.some((e) => e.eventType === 'world_marriage_day')) {
      extras.push({
        id: 'evt-wmd-default',
        title: 'World Marriage Day Diocesan Celebration',
        eventType: 'world_marriage_day',
        startDatetime: getNextAnnualDate(1, { weekday: 0, nth: 2 }, referenceMs),
        endDatetime: getNextAnnualDate(1, { weekday: 0, nth: 2 }, referenceMs),
        isAllDay: false,
        recurrence: 'none',
        targetAudience: 'community_wide',
        venueName: 'St. Andrew Cathedral Parish, Parañaque',
        description:
          'Honoring husband and wife as the foundation of the family with Renewal of Vows, Eucharistic celebration, and community fellowship (2nd Sunday of February).',
        rsvpProfileIds: [],
      });
    }
    if (!relevant.some((e) => e.eventType === 'world_priest_day')) {
      extras.push({
        id: 'evt-wpd-default',
        title: 'World Priest Day — Celebrating Our Beloved Priests',
        eventType: 'world_priest_day',
        startDatetime: getNextAnnualDate(8, { weekday: 0, nth: 3 }, referenceMs),
        endDatetime: getNextAnnualDate(8, { weekday: 0, nth: 3 }, referenceMs),
        isAllDay: false,
        recurrence: 'none',
        targetAudience: 'community_wide',
        venueName: 'Diocese of Parañaque Chancery & Parishes',
        description:
          'Lifting up our diocesan and presenting priests with gratitude, Palanca love letters, and joyful parish tributes (3rd Sunday of September).',
        rsvpProfileIds: [],
      });
    }
    if (!relevant.some((e) => e.eventType === 'anniversary')) {
      extras.push({
        id: 'evt-chapter-anniv-default',
        title: 'WWME Diocese of Parañaque Chapter Anniversary',
        eventType: 'anniversary',
        startDatetime: `${currentYear}-10-18T14:00:00`,
        endDatetime: `${currentYear}-10-18T19:00:00`,
        isAllDay: false,
        recurrence: 'none',
        targetAudience: 'community_wide',
        venueName: 'Presentation of the Child Jesus Parish, BF Homes',
        description:
          'Thanksgiving Mass, Love Circle testimonies, Jubilee honoring, and shared merienda celebrating our diocesan WWME family.',
        rsvpProfileIds: [],
      });
    }

    return [...relevant, ...extras].sort((a, b) =>
      a.startDatetime.localeCompare(b.startDatetime)
    );
  }, [communityEvents, referenceMs, currentYear]);

  // Milestone Jubilees (Silver 25th, Ruby 40th, Golden 50th — Wedding & Priestly Ordination)
  const milestoneCelebrants = useMemo<MilestoneCelebrant[]>(() => {
    const items: MilestoneCelebrant[] = [];
    for (const p of communityProfiles) {
      const dateStr =
        p.entityType === 'couple'
          ? p.churchWeddingDate || p.civilWeddingDate
          : p.ordinationOrProfessionDate;
      if (!dateStr) continue;
      const yearNum = Number.parseInt(dateStr.slice(0, 4), 10);
      if (Number.isNaN(yearNum)) continue;
      const years = currentYear - yearNum;
      let tier: MilestoneCelebrant['tier'] | null = null;
      if (years >= 49 && years <= 51) tier = 'Golden (50th)';
      else if (years >= 39 && years <= 41) tier = 'Ruby (40th)';
      else if (years >= 24 && years <= 26) tier = 'Silver (25th)';
      if (!tier) continue;
      items.push({
        profile: p,
        years,
        tier,
        anniversaryLabel:
          p.entityType === 'couple' ? 'Wedding Anniversary' : 'Ordination / Vows Jubilee',
        dateStr,
      });
    }
    // If seed profiles do not yet have exact 25/40/50 dates, include couples/priests closest to a 25+ milestone so Pillar 3 sees living examples
    if (items.length === 0) {
      for (const p of communityProfiles) {
        const dateStr =
          p.entityType === 'couple'
            ? p.churchWeddingDate || p.civilWeddingDate
            : p.ordinationOrProfessionDate;
        if (!dateStr) continue;
        const yearNum = Number.parseInt(dateStr.slice(0, 4), 10);
        if (Number.isNaN(yearNum)) continue;
        const years = currentYear - yearNum;
        if (years >= 20) {
          items.push({
            profile: p,
            years,
            tier: years >= 45 ? 'Golden (50th)' : years >= 35 ? 'Ruby (40th)' : 'Silver (25th)',
            anniversaryLabel:
              p.entityType === 'couple' ? 'Wedding Anniversary' : 'Ordination / Vows Jubilee',
            dateStr,
          });
        }
        if (items.length >= 4) break;
      }
    }
    return items.sort((a, b) => b.years - a.years);
  }, [communityProfiles, currentYear]);

  // Vigil & Salubong stats for next upcoming Weekend (24-hour grid synced with SustainWeekendCard)
  const activeVigilSlots = useMemo(() => {
    if (!upcomingWeekend) return prayerVigilSlots;
    const hydrated = buildHydratedVigilGrid(upcomingWeekend.id, prayerVigilSlots);
    return hydrated.map((h) => {
      const names = h.intercessors.map((i) => i.displayName).join(', ');
      return {
        id: h.slotId,
        weekendId: upcomingWeekend.id,
        slotHour: h.spec.slotHour,
        dayLabel: h.spec.dayLabel,
        timeSlot: h.spec.timeSlot,
        volunteerCouple: names || 'Open Slot — Pray with Us',
        displayName: names || undefined,
        parishOrCircle: h.intercessors[0]?.parishOrCircle || 'Diocese of Parañaque',
        intercessors: h.intercessors,
        confirmed: h.isCovered,
      };
    });
  }, [prayerVigilSlots, upcomingWeekend]);

  const openVigilCount = useMemo(
    () => activeVigilSlots.filter((s) => !s.confirmed).length,
    [activeVigilSlots]
  );

  const activeSalubongRsvps = useMemo(() => {
    if (!upcomingWeekend) return sundayCommunityRsvps;
    return sundayCommunityRsvps.filter((r) => r.weekendId === upcomingWeekend.id);
  }, [sundayCommunityRsvps, upcomingWeekend]);

  const activeVolunteers = useMemo(() => {
    if (!upcomingWeekend) return volunteerSignups;
    const forWeekend = volunteerSignups.filter((v) => v.weekendId === upcomingWeekend.id);
    return forWeekend.length > 0 ? forWeekend : volunteerSignups;
  }, [volunteerSignups, upcomingWeekend]);

  // Snapshot chip counts
  const graduatesNeedingWelcomeCount = useMemo(
    () => graduates.filter((g) => g.bridgeStatus !== 'in_love_circle').length,
    [graduates]
  );
  const totalCircleMembers = useMemo(
    () =>
      loveCircles.reduce((sum, lc) => {
        const linked = communityProfiles.filter(
          (p) => p.loveCircleId === lc.id || lc.memberProfileIds?.includes(p.id)
        ).length;
        return sum + Math.max(linked, lc.memberCount || 0);
      }, 0),
    [loveCircles, communityProfiles]
  );
  const activePastoralCareCount = useMemo(
    () => pastoralNotes.filter((n) => !n.isResolved).length,
    [pastoralNotes]
  );

  // UI state & modals
  const [gradFilter, setGradFilter] = useState<'all' | GraduateBridgeStatus>('all');
  const [gradModalState, setGradModalState] = useState<{
    open: boolean;
    graduate: WeekendGraduateRecord | null;
    isCreating: boolean;
  }>({ open: false, graduate: null, isCreating: false });

  const [circleModalState, setCircleModalState] = useState<{
    open: boolean;
    circle: LoveCircle | null;
    isCreating: boolean;
  }>({ open: false, circle: null, isCreating: false });

  const [vigilModalState, setVigilModalState] = useState<{
    open: boolean;
    initialTab: 'vigil' | 'salubong' | 'invite';
  }>({ open: false, initialTab: 'vigil' });

  const [eventModalState, setEventModalState] = useState<{
    open: boolean;
    event: CommunityEvent | null;
    isCreating: boolean;
  }>({ open: false, event: null, isCreating: false });

  const [careModalState, setCareModalState] = useState<{
    open: boolean;
    note: PastoralCareNote | null;
    isCreating: boolean;
  }>({ open: false, note: null, isCreating: false });

  // Volunteer quick-signup inline form state
  const [showVolunteerForm, setShowVolunteerForm] = useState(false);
  const [volName, setVolName] = useState('');
  const [volArea, setVolArea] = useState<WeekendVolunteerArea>('hospitality');
  const [volNotes, setVolNotes] = useState('');

  // Milestone Jubilee Palanca Modal state
  const [palancaTarget, setPalancaTarget] = useState<MilestoneCelebrant | null>(null);
  const [palancaText, setPalancaText] = useState('');
  const [statusBanner, setStatusBanner] = useState<string | null>(null);

  useEffect(() => {
    if (!palancaTarget) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPalancaTarget(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [palancaTarget]);

  const showToast = (msg: string) => {
    setStatusBanner(msg);
    window.setTimeout(() => {
      setStatusBanner((prev) => (prev === msg ? null : prev));
    }, 4500);
  };

  const scrollToSection = (sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const filteredGraduates = useMemo(() => {
    if (gradFilter === 'all') return graduates;
    return graduates.filter((g) => g.bridgeStatus === gradFilter);
  }, [graduates, gradFilter]);

  // Persistence handlers (Store + Firestore)
  const handleSaveGraduate = (record: WeekendGraduateRecord) => {
    upsertWeekendGraduate(record);
    if (record.profileId && record.loveCircleId) {
      updateCommunityProfile(record.profileId, { loveCircleId: record.loveCircleId });
    }
    if (canCloudWrite && firebaseUser) {
      void upsertWeekendGraduateInFirestore(record, firebaseUser.uid).catch((err) =>
        console.warn('[community] graduate sync:', err)
      );
    }
    showToast(`Updated welcoming journey for ${record.coupleDisplayName}.`);
  };

  const handleDeleteGraduate = (id: string) => {
    deleteWeekendGraduate(id);
    if (canCloudWrite) {
      void deleteWeekendGraduateInFirestore(id).catch((err) =>
        console.warn('[community] delete graduate:', err)
      );
    }
    showToast('Graduate entry removed.');
  };

  const handleSaveLoveCircle = (
    updated: LoveCircle,
    options: { isCreating: boolean; isHostOnly: boolean }
  ) => {
    if (options.isCreating) {
      addLoveCircle(updated);
    } else {
      updateLoveCircle(updated.id, updated);
    }
    if (canCloudWrite) {
      void upsertLoveCircleFullInFirestore(updated, {
        isHostOnly: options.isHostOnly,
      }).catch((err) => console.warn('[community] love circle sync:', err));
    }
    showToast(
      options.isCreating
        ? `Created Love Circle "${updated.name}".`
        : `Saved updates for "${updated.name}".`
    );
  };

  const handleUpdateMemberCircle = (profileId: string, nextCircleId: string | undefined) => {
    updateCommunityProfile(profileId, { loveCircleId: nextCircleId });
  };

  const handleSaveEvent = (event: CommunityEvent, isCreating: boolean) => {
    const existsInStore = communityEvents.some((e) => e.id === event.id);
    if (isCreating || !existsInStore) {
      addCommunityEvent({
        title: event.title,
        eventType: event.eventType,
        startDatetime: event.startDatetime,
        endDatetime: event.endDatetime,
        isAllDay: event.isAllDay ?? false,
        recurrence: event.recurrence ?? 'none',
        targetAudience: event.targetAudience ?? 'community_wide',
        venueName: event.venueName,
        description: event.description,
        rsvpProfileIds: event.rsvpProfileIds,
        libraryResourceId: event.libraryResourceId,
      });
    } else {
      updateCommunityEvent(event.id, {
        title: event.title,
        eventType: event.eventType,
        startDatetime: event.startDatetime,
        endDatetime: event.endDatetime,
        venueName: event.venueName,
        description: event.description,
        rsvpProfileIds: event.rsvpProfileIds,
        libraryResourceId: event.libraryResourceId,
      });
    }
    if (canCloudWrite && firebaseUser) {
      void upsertCommunityEventFullInFirestore(event, firebaseUser.uid).catch((err) =>
        console.warn('[community] event sync:', err)
      );
    }
    showToast(`Saved "${event.title}".`);
  };

  const handleToggleMyEventRsvp = (eventId: string, profileId: string) => {
    const target = displayedGatherings.find((e) => e.id === eventId);
    if (!target) return;
    const current = target.rsvpProfileIds ?? [];
    const next = current.includes(profileId)
      ? current.filter((id) => id !== profileId)
      : [...current, profileId];
    const updated: CommunityEvent = { ...target, rsvpProfileIds: next };
    handleSaveEvent(updated, !communityEvents.some((e) => e.id === eventId));
  };

  const handleAddVolunteer = (e: FormEvent) => {
    e.preventDefault();
    if (!upcomingWeekend) return;
    const coupleName = (volName.trim() || currentMemberName).trim();
    if (!coupleName) return;
    const nowIso = new Date().toISOString();
    const signup: WeekendVolunteerSignup = {
      id: `vol-${Date.now()}`,
      weekendId: upcomingWeekend.id,
      profileId: myProfile?.id ?? '',
      coupleName,
      area: volArea,
      notes: volNotes.trim(),
      confirmed: canManage,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    upsertWeekendVolunteerSignup(signup);
    if (canCloudWrite && firebaseUser) {
      void upsertWeekendVolunteerInFirestore(signup, firebaseUser.uid).catch((err) =>
        console.warn('[community] volunteer sync:', err)
      );
    }
    setVolName('');
    setVolNotes('');
    setShowVolunteerForm(false);
    showToast(
      canManage
        ? `${coupleName} confirmed to serve—now visible to Pillar 1!`
        : `Thank you, ${coupleName}! Your generous offer to help has been shared with Pillar 3.`
    );
  };

  const handleToggleVolunteerConfirmed = (vol: WeekendVolunteerSignup) => {
    if (!canManage) return;
    const updated: WeekendVolunteerSignup = {
      ...vol,
      confirmed: !vol.confirmed,
      updatedAt: new Date().toISOString(),
    };
    upsertWeekendVolunteerSignup(updated);
    if (canCloudWrite && firebaseUser) {
      void upsertWeekendVolunteerInFirestore(updated, firebaseUser.uid).catch((err) =>
        console.warn('[community] volunteer confirm sync:', err)
      );
    }
    showToast(
      updated.confirmed
        ? `${vol.coupleName} confirmed and shared with Pillar 1!`
        : `${vol.coupleName} moved back to awaiting confirmation.`
    );
  };

  const handleDeleteVolunteer = (id: string) => {
    if (!canManage) return;
    deleteWeekendVolunteerSignup(id);
    if (canCloudWrite) {
      void deleteWeekendVolunteerInFirestore(id).catch((err) =>
        console.warn('[community] delete volunteer:', err)
      );
    }
    showToast('Volunteer entry removed.');
  };

  const handleSavePastoralNote = (note: PastoralCareNote) => {
    if (!canManage) return;
    upsertPastoralCareNote(note);
    if (canCloudWrite && firebaseUser) {
      void upsertPastoralCareNoteInFirestore(note, firebaseUser.uid).catch((err) =>
        console.warn('[community] pastoral note sync:', err)
      );
    }
    showToast(`Saved pastoral care note for ${note.memberDisplayName}.`);
  };

  const handleDeletePastoralNote = (id: string) => {
    if (!canManage) return;
    deletePastoralCareNote(id);
    if (canCloudWrite) {
      void deletePastoralCareNoteInFirestore(id).catch((err) =>
        console.warn('[community] delete pastoral note:', err)
      );
    }
    showToast('Pastoral care note removed.');
  };

  const handleSendPalancaNote = (e: FormEvent) => {
    e.preventDefault();
    if (!palancaTarget || !palancaText.trim()) return;
    addMilestonePalancaNote({
      profileId: palancaTarget.profile.id,
      authorName: currentMemberName,
      message: palancaText.trim(),
    });
    setPalancaText('');
    showToast(
      `Warm Palanca blessing added for ${formatMemberPastoralName(palancaTarget.profile)}!`
    );
  };

  const activeCircleForModal = circleModalState.circle
    ? loveCircles.find((lc) => lc.id === circleModalState.circle?.id) ??
      circleModalState.circle
    : null;

  return (
    <div className="space-y-8 pb-10">
      {/* Gentle status toast */}
      {statusBanner && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-40 flex items-center gap-2 rounded-xl border border-emerald-200 bg-white px-4 py-3 text-xs font-semibold text-emerald-800 shadow-lg"
        >
          <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
          <span>{statusBanner}</span>
        </div>
      )}

      {/* ================================================================= */}
      {/* TOP HERO: Shared <RoleDashboardHero /> (Original Weekend + 10/10) */}
      {/* ================================================================= */}
      <RoleDashboardHero
        ariaLabel="Pillar 3 Community Home Hero"
        heroGridClassName="p1-hero-grid"
        sustainBorderedWidget
        leftSlot={
          <AdaptiveWidgetCard
            title="love circles & graduate welcome"
            category="Pillar 3 · Community Life"
            subtitle="First-year graduate bridging, Love Circles, and upcoming gatherings"
            icon={<Heart className="h-5 w-5" />}
            iconContainerClass="bg-[#CB333B]/10 text-[#CB333B]"
            accent="red"
            metrics={[
              { value: graduatesNeedingWelcomeCount, label: 'To Welcome', tone: 'gold' },
              { value: loveCircles.length, label: 'Love Circles', tone: 'teal' },
              { value: displayedGatherings.length, label: 'Gatherings', tone: 'red' },
            ]}
            modalMaxWidthClass="sm:max-w-2xl"
            inlineClassName="border-0 bg-transparent shadow-none"
          >
          <Card className="rounded-2xl border border-gray-200 bg-white p-5 space-y-4">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#CB333B]">
                  Pillar 3 · Community Home (Diocese of Parañaque)
                </p>
                {!canManage && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#53565A]/75">
                    <Eye className="h-3.5 w-3.5 text-[#00A3AD]" />
                    Community view · Host Couples may edit their own circle
                  </span>
                )}
              </div>
              <h1 className="font-heading text-xl font-medium tracking-tight text-[#53565A] lowercase sm:text-2xl">
                our community home
              </h1>
              <p className="text-xs leading-relaxed text-[#53565A]/80">
                Welcoming newly encountered couples and priests, nourishing parish Love Circles,
                lifting our Weekends in prayer and Salubong, and walking tenderly with every family.
              </p>
            </div>

            {/* 4-Chip Community Snapshot (Clickable jump cards) */}
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => scrollToSection('welcoming-graduates')}
                className="cursor-pointer rounded-xl border border-gray-200 bg-[#FAFAF8] p-3 text-left transition-colors hover:border-[#CB333B]/50 hover:bg-white"
              >
                <p className="text-[11px] font-semibold text-[#53565A]/80">
                  New Graduates to Welcome
                </p>
                <p className="mt-1 font-heading text-2xl font-bold text-[#CB333B] tabular-nums">
                  {graduatesNeedingWelcomeCount}
                </p>
                <p className="text-[11px] text-[#53565A]/65 truncate">
                  {graduates.length} in 1st-year bridging
                </p>
              </button>

              <button
                type="button"
                onClick={() => scrollToSection('love-circles')}
                className="cursor-pointer rounded-xl border border-gray-200 bg-[#FAFAF8] p-3 text-left transition-colors hover:border-[#00A3AD]/60 hover:bg-white"
              >
                <p className="text-[11px] font-semibold text-[#53565A]/80">
                  Active Love Circles
                </p>
                <p className="mt-1 font-heading text-2xl font-bold text-[#007a82] tabular-nums">
                  {loveCircles.length}
                </p>
                <p className="text-[11px] text-[#53565A]/65 truncate">
                  {totalCircleMembers} couples &amp; priests sharing
                </p>
              </button>

              <button
                type="button"
                onClick={() => scrollToSection('salubong-serving')}
                className="cursor-pointer rounded-xl border border-gray-200 bg-[#FAFAF8] p-3 text-left transition-colors hover:border-[#F0B323]/70 hover:bg-white"
              >
                <p className="text-[11px] font-semibold text-[#53565A]/80">
                  Salubong &amp; Prayer Vigil
                </p>
                <p className="mt-1 font-heading text-2xl font-bold text-[#9A7000] tabular-nums">
                  {openVigilCount} open
                </p>
                <p className="text-[11px] text-[#53565A]/65 truncate">
                  {activeSalubongRsvps.length} Salubong RSVPs
                </p>
              </button>

              <button
                type="button"
                onClick={() => scrollToSection('enrichments-care')}
                className="cursor-pointer rounded-xl border border-gray-200 bg-[#FAFAF8] p-3 text-left transition-colors hover:border-[#6B21A8]/50 hover:bg-white"
              >
                <p className="text-[11px] font-semibold text-[#53565A]/80">
                  Jubilees &amp; Pastoral Care
                </p>
                <p className="mt-1 font-heading text-2xl font-bold text-[#6B21A8] tabular-nums">
                  {milestoneCelebrants.length + activePastoralCareCount}
                </p>
                <p className="text-[11px] text-[#53565A]/65 truncate">
                  {milestoneCelebrants.length} jubilees
                  {canManage ? ` · ${activePastoralCareCount} care notes` : ''}
                </p>
              </button>
            </div>
          </Card>
          </AdaptiveWidgetCard>
        }
      />

      {/* Flagged Sustaining Efforts for Pillar 3 Community */}
      <PillarFlaggedEffortsStrip pillar="pillar_community" weekendId={upcomingWeekend?.id} />

      {/* Pending Profile Updates Queue (Visible only to Pillar 3 & ZET when items exist) */}
      <CommunityProfileApprovalsQueue />

      {/* ================================================================= */}
      {/* SECTION 1: Welcoming New Graduates (1st-Year Bridging)            */}
      {/* ================================================================= */}
      <AdaptiveWidgetCard
        id="welcoming-graduates"
        title="welcoming new graduates"
        category="Pillar 3 · First-Year Bridging"
        subtitle="Walking alongside recent graduates into their home Love Circle"
        icon={<HeartHandshake className="h-5 w-5" />}
        iconContainerClass="bg-[#CB333B]/10 text-[#CB333B]"
        accent="red"
        metrics={[
          { value: graduatesNeedingWelcomeCount, label: 'Bridging', tone: 'gold' },
          { value: graduates.length, label: 'Graduates', tone: 'teal' },
        ]}
        modalMaxWidthClass="sm:max-w-3xl"
        inlineClassName="border-0 bg-transparent shadow-none"
      >
      <Card
        aria-label="Welcoming New Graduates"
        className="rounded-2xl border border-gray-200 bg-white overflow-hidden"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 px-5 py-4">
          <div className="space-y-0.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#CB333B]">
              Section 1 · First-Year Bridging
            </p>
            <h2 className="font-heading text-lg font-medium lowercase text-[#53565A]">
              welcoming new graduates
            </h2>
            <p className="text-xs text-[#53565A]/75">
              Walking gently beside every recent couple, priest, and religious from Sunday Graduation
              to Weekend Reunion and into a neighborhood Love Circle.
            </p>
          </div>
          {canManage && (
            <Button
              type="button"
              size="sm"
              variant="primary"
              onClick={() =>
                setGradModalState({ open: true, graduate: null, isCreating: true })
              }
            >
              <Plus className="h-3.5 w-3.5" />
              Welcome a Graduate
            </Button>
          )}
        </div>

        {/* Status filter tabs */}
        <div className="flex flex-wrap items-center gap-2 border-b border-gray-100 bg-[#FAFAF8] px-5 py-2.5 text-xs">
          {(
            [
              { key: 'all', label: `All Graduates (${graduates.length})` },
              {
                key: 'sunday_graduate',
                label: `Sunday Graduate (${graduates.filter((g) => g.bridgeStatus === 'sunday_graduate').length})`,
              },
              {
                key: 'reunion_attended',
                label: `Attended Reunion / Bridge (${graduates.filter((g) => g.bridgeStatus === 'reunion_attended').length})`,
              },
              {
                key: 'in_love_circle',
                label: `Joined a Love Circle (${graduates.filter((g) => g.bridgeStatus === 'in_love_circle').length})`,
              },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setGradFilter(tab.key)}
              className={cn(
                'cursor-pointer rounded-lg px-3 py-1.5 font-semibold transition-colors',
                gradFilter === tab.key
                  ? 'bg-[#CB333B] text-white'
                  : 'text-[#53565A]/80 hover:bg-white hover:text-[#53565A]'
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Scannable Graduate List */}
        {filteredGraduates.length === 0 ? (
          <div className="p-8 text-center text-xs text-[#53565A]/75">
            No graduates in this stage right now. Click &ldquo;Welcome a Graduate&rdquo; to add a
            recent couple or priest.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-gray-100 bg-white text-[11px] font-semibold uppercase tracking-wider text-[#53565A]/70">
                  <th className="px-5 py-3">Couple / Priest / Religious</th>
                  <th className="px-3 py-3">Original Weekend</th>
                  <th className="px-3 py-3">1st-Year Journey</th>
                  <th className="px-3 py-3">Prayer Couple Follow-Up</th>
                  <th className="px-3 py-3">Home Love Circle</th>
                  <th className="px-5 py-3 text-right">Community Note</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredGraduates.map((grad) => {
                  const assignedCircle = loveCircles.find(
                    (lc) => lc.id === grad.loveCircleId
                  );
                  return (
                    <tr
                      key={grad.id}
                      role="button"
                      tabIndex={0}
                      onClick={() =>
                        setGradModalState({
                          open: true,
                          graduate: grad,
                          isCreating: false,
                        })
                      }
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setGradModalState({
                            open: true,
                            graduate: grad,
                            isCreating: false,
                          });
                        }
                      }}
                      className="cursor-pointer transition-colors hover:bg-[#FFFDF7] focus:bg-[#FFFDF7] focus:outline-none"
                    >
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-[#53565A]">
                          {grad.coupleDisplayName}
                        </p>
                        <p className="text-[11px] text-[#53565A]/70">
                          {grad.homeParish || 'Diocese of Parañaque'}
                        </p>
                      </td>
                      <td className="px-3 py-3.5 whitespace-nowrap text-[#53565A]/85">
                        {grad.weekendLabel}
                      </td>
                      <td className="px-3 py-3.5 whitespace-nowrap">
                        <span
                          className={cn(
                            'inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-semibold',
                            grad.bridgeStatus === 'in_love_circle'
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                              : grad.bridgeStatus === 'reunion_attended'
                                ? 'border-[#00A3AD]/30 bg-[#00A3AD]/10 text-[#007a82]'
                                : 'border-[#F0B323]/50 bg-[#FFFDF7] text-[#85620A]'
                          )}
                        >
                          {BRIDGE_STATUS_LABELS[grad.bridgeStatus]}
                        </span>
                      </td>
                      <td className="px-3 py-3.5">
                        <p className="font-medium text-[#53565A]">
                          {grad.prayerCoupleName || 'Prayer Couple to assign'}
                        </p>
                        <p
                          className={cn(
                            'text-[11px]',
                            grad.prayerCoupleFollowedUp
                              ? 'text-emerald-700 font-medium'
                              : 'text-amber-700'
                          )}
                        >
                          {grad.prayerCoupleFollowedUp
                            ? 'Called to welcome & invite'
                            : 'Gentle reminder to call'}
                        </p>
                      </td>
                      <td className="px-3 py-3.5 text-[#53565A]/85">
                        {assignedCircle ? (
                          <span className="font-medium text-[#007a82]">
                            {assignedCircle.name}
                          </span>
                        ) : (
                          <span className="text-[#53565A]/60">Ready to invite</span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        {grad.flaggedForTeamDiscernment ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#CB333B]">
                            <Sparkles className="h-3.5 w-3.5 text-[#F0B323]" />
                            Growing toward Team
                          </span>
                        ) : grad.welcomeNotes ? (
                          <span className="inline-block max-w-[180px] truncate text-[11px] text-[#53565A]/75">
                            {grad.welcomeNotes}
                          </span>
                        ) : (
                          <span className="text-[11px] font-semibold text-[#007a82]">
                            Open note →
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      </AdaptiveWidgetCard>

      {/* ================================================================= */}
      {/* SECTION 2: Our Love Circles & LCDJ (Bordered Widget <lg, Inline lg+) */}
      {/* ================================================================= */}
      <AdaptiveWidgetCard
        id="love-circles"
        title="Our Love Circles & LCDJ"
        category="Pillar 3 · Neighborhood & Parish Sharing Groups"
        subtitle="Schedule gatherings, log attendance, update LCDJ theme, or welcome a new couple"
        icon={<HeartHandshake className="h-5 w-5" />}
        iconContainerClass="bg-[#00A3AD]/12 text-[#007a82]"
        accent="teal"
        metrics={[{ value: loveCircles.length, label: 'Love Circles', tone: 'teal' }]}
        modalMaxWidthClass="sm:max-w-3xl"
        inlineClassName="border-0 bg-transparent shadow-none"
      >
      <section aria-label="Our Love Circles and LCDJ" className="space-y-4 p-4 lg:p-0">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-0.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#007a82]">
              Section 2 · Neighborhood &amp; Parish Sharing Groups
            </p>
            <h2 className="font-heading text-lg font-medium lowercase text-[#53565A]">
              our love circles &amp; lcdj
            </h2>
            <p className="text-xs text-[#53565A]/75">
              Click any Love Circle to schedule the next gathering, log attendance, update the
              active LCDJ theme, or welcome a new couple.
            </p>
          </div>
          {canManage && (
            <Button
              type="button"
              size="sm"
              variant="teal"
              onClick={() =>
                setCircleModalState({ open: true, circle: null, isCreating: true })
              }
            >
              <Plus className="h-3.5 w-3.5" />
              Start a Love Circle
            </Button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {loveCircles.map((circle) => {
            const linkedMembersCount = communityProfiles.filter(
              (p) => p.loveCircleId === circle.id || circle.memberProfileIds?.includes(p.id)
            ).length;
            const displayMemberCount = Math.max(linkedMembersCount, circle.memberCount || 0);
            const warmHelloList = getCircleMembersNeedingWarmHello(
              circle,
              communityProfiles,
              referenceMs
            );
            const amHost = isHostCoupleForCircle(circle, myProfile, firebaseUser?.uid);

            return (
              <div
                key={circle.id}
                role="button"
                tabIndex={0}
                onClick={() =>
                  setCircleModalState({ open: true, circle, isCreating: false })
                }
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setCircleModalState({ open: true, circle, isCreating: false });
                  }
                }}
                className="group flex cursor-pointer flex-col justify-between rounded-2xl border border-gray-200 bg-white p-5 transition-colors hover:border-[#00A3AD] focus:outline-none focus:ring-2 focus:ring-[#00A3AD]/40"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="font-heading text-sm font-semibold text-[#53565A] group-hover:text-[#007a82]">
                        {circle.name}
                      </h3>
                      <p className="mt-0.5 flex items-center gap-1 text-[11px] text-[#53565A]/75">
                        <MapPin className="h-3 w-3 shrink-0 text-[#CB333B]" />
                        <span className="truncate">
                          {circle.parishCluster}
                          {circle.vicariate ? ` · ${circle.vicariate}` : ''}
                        </span>
                      </p>
                    </div>
                    <span className="shrink-0 rounded-md border border-[#00A3AD]/25 bg-[#00A3AD]/10 px-2 py-0.5 font-mono text-[11px] font-semibold text-[#007a82] tabular-nums">
                      {displayMemberCount} members
                    </span>
                  </div>

                  <dl className="space-y-1.5 border-t border-gray-100 pt-2.5 text-xs">
                    <div className="flex items-baseline justify-between gap-2">
                      <dt className="text-[#53565A]/70">Host Couple</dt>
                      <dd className="font-semibold text-[#53565A] text-right truncate">
                        {circle.leaderCouple}
                      </dd>
                    </div>
                    <div className="flex items-baseline justify-between gap-2">
                      <dt className="text-[#53565A]/70">Monthly Gathering</dt>
                      <dd className="font-medium text-[#53565A] text-right">
                        {circle.meetingCadence}
                      </dd>
                    </div>
                    {circle.nextGatheringDate && (
                      <div className="flex items-baseline justify-between gap-2">
                        <dt className="text-[#53565A]/70">Next Date</dt>
                        <dd className="font-mono text-[11px] font-semibold text-[#007a82] tabular-nums">
                          {circle.nextGatheringDate}
                        </dd>
                      </div>
                    )}
                  </dl>

                  <div className="rounded-xl border border-gray-100 bg-[#FAFAF8] px-3 py-2 text-[11px]">
                    <p className="font-semibold uppercase tracking-wider text-[10px] text-[#53565A]/60">
                      Active LCDJ Theme
                    </p>
                    <p className="mt-0.5 font-medium text-[#53565A] line-clamp-2">
                      {circle.currentLcdjTopic || 'Sharing daily 10/10 dialogue reflections'}
                    </p>
                  </div>

                  {/* Gentle non-punitive check-in reminder (3+ months) */}
                  {warmHelloList.length > 0 && (
                    <div className="rounded-xl border border-[#F0B323]/50 bg-[#FFFDF7] px-3 py-2 text-[11px] text-[#7A5800]">
                      <span className="inline-flex items-center gap-1 font-semibold">
                        <Heart className="h-3 w-3 text-[#CB333B]" />
                        Send a warm hello:
                      </span>{' '}
                      {warmHelloList.length === 1
                        ? `${warmHelloList[0].profile.displayName} hasn't joined in ${warmHelloList[0].monthsAway}+ mos`
                        : `${warmHelloList.length} couples away 3+ months`}
                    </div>
                  )}
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-gray-100 pt-3 text-[11px]">
                  <span className="text-[#53565A]/70">
                    {amHost && !canManage
                      ? 'You host this circle · Click to update'
                      : 'Click to open circle & attendance'}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 text-[#00A3AD] transition-transform group-hover:translate-x-0.5" />
                </div>
              </div>
            );
          })}
        </div>
      </section>
      </AdaptiveWidgetCard>

      {/* ================================================================= */}
      {/* SECTION 3: Salubong, Prayer Vigil & Serving Together              */}
      {/* ================================================================= */}
      <section
        id="salubong-serving"
        aria-label="Salubong, Prayer Vigil, and Serving Together"
        className="space-y-4"
      >
        <div className="space-y-0.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#CB333B]">
            Section 3 · Surrounding Our Next Weekend in Love
          </p>
          <h2 className="font-heading text-lg font-medium lowercase text-[#53565A]">
            salubong, prayer vigil &amp; serving together
          </h2>
        </div>

        <div className="p1-below-grid grid grid-cols-1 gap-5 lg:grid-cols-12 items-start">
          {/* Card A: Salubong & 24-Hour Prayer Vigil */}
          <div className="lg:col-span-6 min-w-0">
          <AdaptiveWidgetCard
            title="salubong & 24-hour prayer vigil"
            category="Pillar 3 · Prayer & Welcome"
            subtitle="Surrounding our upcoming Weekend couples in continuous prayer"
            icon={<Flame className="h-5 w-5" />}
            iconContainerClass="bg-[#F0B323]/20 text-[#8C6400]"
            accent="gold"
            metrics={[
              { value: `${24 - openVigilCount}/24h`, label: 'Covered', tone: 'gold' },
              { value: openVigilCount, label: 'Open Hours', tone: openVigilCount > 0 ? 'red' : 'emerald' },
            ]}
            modalMaxWidthClass="sm:max-w-2xl"
            inlineClassName="border-0 bg-transparent shadow-none"
          >
          <Card className="rounded-2xl border border-gray-200 bg-white p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="flex items-center gap-2 font-heading text-base font-semibold text-[#53565A]">
                  <Flame className="h-4.5 w-4.5 text-[#F0B323]" />
                  Salubong &amp; 24-Hour Prayer Vigil
                </h3>
                <p className="mt-0.5 text-xs text-[#53565A]/75">
                  {upcomingWeekend
                    ? `For ${formatWeekendName(upcomingWeekend.startDate)} · ${upcomingWeekend.venueName}`
                    : 'Surrounding our upcoming Weekend couples in continuous prayer'}
                </p>
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setVigilModalState({ open: true, initialTab: 'vigil' })}
              >
                View Schedule
              </Button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div
                role="button"
                tabIndex={0}
                onClick={() => setVigilModalState({ open: true, initialTab: 'vigil' })}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setVigilModalState({ open: true, initialTab: 'vigil' });
                  }
                }}
                className="cursor-pointer rounded-xl border border-gray-200 bg-[#FAFAF8] p-3.5 transition-colors hover:border-[#F0B323]"
              >
                <p className="flex items-center gap-1 text-[11px] font-semibold text-[#53565A]/75">
                  <Clock className="h-3.5 w-3.5 text-[#9A7000]" />
                  24-Hour Vigil Coverage
                </p>
                <p className="mt-1 font-heading text-xl font-bold text-[#53565A] tabular-nums">
                  {activeVigilSlots.length - openVigilCount} / {activeVigilSlots.length}{' '}
                  <span className="text-xs font-medium text-[#53565A]/70">hours covered</span>
                </p>
                <p
                  className={cn(
                    'mt-0.5 text-[11px] font-semibold',
                    openVigilCount > 0 ? 'text-[#CB333B]' : 'text-emerald-700'
                  )}
                >
                  {openVigilCount > 0
                    ? `${openVigilCount} open prayer ${openVigilCount === 1 ? 'hour' : 'hours'} waiting`
                    : 'All prayer hours lovingly covered'}
                </p>
              </div>

              <div
                role="button"
                tabIndex={0}
                onClick={() => setVigilModalState({ open: true, initialTab: 'salubong' })}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setVigilModalState({ open: true, initialTab: 'salubong' });
                  }
                }}
                className="cursor-pointer rounded-xl border border-gray-200 bg-[#FAFAF8] p-3.5 transition-colors hover:border-[#CB333B]/60"
              >
                <p className="flex items-center gap-1 text-[11px] font-semibold text-[#53565A]/75">
                  <HeartHandshake className="h-3.5 w-3.5 text-[#CB333B]" />
                  Sunday Salubong RSVPs
                </p>
                <p className="mt-1 font-heading text-xl font-bold text-[#007a82] tabular-nums">
                  {activeSalubongRsvps.length}{' '}
                  <span className="text-xs font-medium text-[#53565A]/70">families</span>
                </p>
                <p className="mt-0.5 text-[11px] text-[#53565A]/70 tabular-nums">
                  {activeSalubongRsvps.reduce((s, r) => s + (r.headcount || 2), 0)} people
                  welcoming Sunday graduates
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <Button
                type="button"
                size="sm"
                variant="primary"
                disabled={!upcomingWeekend}
                onClick={() => setVigilModalState({ open: true, initialTab: 'invite' })}
              >
                <Send className="h-3.5 w-3.5 text-[#F0B323]" />
                Invite Community to Salubong &amp; Vigil
              </Button>
              <button
                type="button"
                onClick={() => setVigilModalState({ open: true, initialTab: 'salubong' })}
                className="cursor-pointer text-xs font-semibold text-[#007a82] hover:underline"
              >
                Manage RSVPs →
              </button>
            </div>
          </Card>
          </AdaptiveWidgetCard>
          </div>

          {/* Card B: Serving Together (Weekend Volunteers — Syncs to Pillar 1) */}
          <div className="lg:col-span-6 min-w-0">
          <AdaptiveWidgetCard
            title="serving together (weekend volunteers)"
            category="Pillar 3 · Joyful Helpers"
            subtitle="Confirmed helpers sync directly to Pillar 1"
            icon={<HandHeart className="h-5 w-5" />}
            iconContainerClass="bg-[#00A3AD]/12 text-[#007a82]"
            accent="teal"
            metrics={[
              { value: activeVolunteers.length, label: 'Volunteers', tone: 'teal' },
              {
                value: activeVolunteers.filter((v) => v.confirmed).length,
                label: 'Confirmed',
                tone: 'emerald',
              },
            ]}
            modalMaxWidthClass="sm:max-w-2xl"
            inlineClassName="border-0 bg-transparent shadow-none"
          >
          <div className="rounded-2xl border border-gray-200 bg-white p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h3 className="flex items-center gap-2 font-heading text-base font-semibold text-[#53565A]">
                  <HandHeart className="h-4.5 w-4.5 text-[#00A3AD]" />
                  Serving Together (Weekend Volunteers)
                </h3>
                <p className="mt-0.5 text-xs text-[#53565A]/75">
                  Simple, joyful ways to help—confirmed helpers sync directly to Pillar 1 (/weekend).
                </p>
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setShowVolunteerForm((prev) => !prev)}
              >
                <Plus className="h-3.5 w-3.5" />
                {showVolunteerForm ? 'Close Form' : 'Offer to Help'}
              </Button>
            </div>

            {showVolunteerForm && (
              <form
                onSubmit={handleAddVolunteer}
                className="rounded-xl border border-[#00A3AD]/30 bg-[#FAFAF8] p-3.5 space-y-2.5 text-xs"
              >
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <Input
                    value={volName}
                    onChange={(e) => setVolName(e.target.value)}
                    placeholder={`Your couple / priest name (${currentMemberName})`}
                  />
                  <Select
                    value={volArea}
                    onChange={(e) => setVolArea(e.target.value as WeekendVolunteerArea)}
                  >
                    {VOLUNTEER_AREAS.map((area) => (
                      <option key={area} value={area}>
                        {VOLUNTEER_AREA_META[area].label}
                      </option>
                    ))}
                  </Select>
                </div>
                <Input
                  value={volNotes}
                  onChange={(e) => setVolNotes(e.target.value)}
                  placeholder="How you'd love to help (e.g., coffee table care, 4-seat carpool, Mass invitation)..."
                />
                <div className="flex items-center justify-end gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => setShowVolunteerForm(false)}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" size="sm" variant="teal">
                    <Check className="h-3.5 w-3.5" />
                    Share Offer to Serve
                  </Button>
                </div>
              </form>
            )}

            {/* Volunteer List */}
            {activeVolunteers.length === 0 ? (
              <p className="rounded-xl border border-dashed border-gray-200 bg-[#FAFAF8] p-4 text-center text-xs text-[#53565A]/75">
                No volunteers listed yet for the upcoming Weekend. Invite Love Circles to lend a
                loving hand!
              </p>
            ) : (
              <div className="divide-y divide-gray-100 rounded-xl border border-gray-200">
                {activeVolunteers.map((vol) => (
                  <div
                    key={vol.id}
                    className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-xs"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-[#53565A]">
                          {vol.coupleName}
                        </span>
                        <span className="rounded border border-gray-200 bg-[#FAFAF8] px-1.5 py-0.5 text-[10px] font-semibold text-[#007a82]">
                          {VOLUNTEER_AREA_META[vol.area]?.label ?? vol.area}
                        </span>
                      </div>
                      {vol.notes && (
                        <p className="mt-0.5 text-[11px] text-[#53565A]/75 line-clamp-1">
                          {vol.notes}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {canManage ? (
                        <>
                          <button
                            type="button"
                            onClick={() => handleToggleVolunteerConfirmed(vol)}
                            className={cn(
                              'cursor-pointer rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors',
                              vol.confirmed
                                ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                                : 'border-amber-200 bg-amber-50 text-amber-900 hover:bg-amber-100'
                            )}
                          >
                            {vol.confirmed ? 'Confirmed for Pillar 1' : 'Confirm Helper'}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteVolunteer(vol.id)}
                            aria-label={`Remove ${vol.coupleName}`}
                            className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-gray-200 text-[#53565A]/60 hover:border-[#CB333B] hover:text-[#CB333B]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </>
                      ) : (
                        <span
                          className={cn(
                            'text-[11px] font-semibold',
                            vol.confirmed ? 'text-emerald-700' : 'text-amber-700'
                          )}
                        >
                          {vol.confirmed ? 'Confirmed' : 'Pending confirmation'}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
          </AdaptiveWidgetCard>
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* SECTION 4: Enrichments, Jubilees & Pastoral Care                  */}
      {/* ================================================================= */}
      <section
        id="enrichments-care"
        aria-label="Enrichments, Community Inviting, Jubilees, and Pastoral Care"
        className="space-y-6"
      >
        {/* 4A: Community Enrichments & Big Gatherings */}
        <AdaptiveWidgetCard
          title="community enrichments & big gatherings"
          category="Pillar 3 · Celebrations & Enrichments"
          subtitle="World Marriage Day, World Priest Day, Family Days, and RSVPs"
          icon={<CalendarDays className="h-5 w-5" />}
          iconContainerClass="bg-[#F0B323]/20 text-[#8C6400]"
          accent="gold"
          metrics={[{ value: displayedGatherings.length, label: 'Gatherings', tone: 'gold' }]}
          modalMaxWidthClass="sm:max-w-3xl"
          inlineClassName="border-0 bg-transparent shadow-none"
        >
        <div className="space-y-3.5 p-4 lg:p-0">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="space-y-0.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#9A7000]">
                Section 4 · Keeping Our Family Celebrated &amp; Cared For
              </p>
              <h2 className="font-heading text-lg font-medium lowercase text-[#53565A]">
                community enrichments &amp; big gatherings
              </h2>
              <p className="text-xs text-[#53565A]/75">
                World Marriage Day, World Priest Day, Chapter Anniversaries, Family Days, and
                diocesan enrichments—click any gathering to manage RSVPs or link Formation Library
                guides.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Link href="/library">
                <Button size="sm" variant="outline">
                  <BookOpen className="h-3.5 w-3.5 text-[#9A7000]" />
                  Enrichment Library
                </Button>
              </Link>
              {canManage && (
                <Button
                  type="button"
                  size="sm"
                  variant="primary"
                  onClick={() =>
                    setEventModalState({ open: true, event: null, isCreating: true })
                  }
                >
                  <Plus className="h-3.5 w-3.5" />
                  Plan a Gathering
                </Button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {displayedGatherings.map((ev) => {
              const rsvpCount = ev.rsvpProfileIds?.length ?? 0;
              const linkedDoc = ev.libraryResourceId
                ? libraryDocuments.find((d) => d.id === ev.libraryResourceId)
                : null;
              return (
                <div
                  key={ev.id}
                  role="button"
                  tabIndex={0}
                  onClick={() =>
                    setEventModalState({ open: true, event: ev, isCreating: false })
                  }
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setEventModalState({ open: true, event: ev, isCreating: false });
                    }
                  }}
                  className="group flex cursor-pointer flex-col justify-between rounded-2xl border border-gray-200 bg-white p-5 transition-colors hover:border-[#CB333B]/50 focus:outline-none focus:ring-2 focus:ring-[#CB333B]/30"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-[#CB333B]">
                        {GATHERING_TYPE_LABEL[ev.eventType] ?? 'Community Gathering'}
                      </span>
                      <span className="font-mono text-[11px] font-semibold text-[#53565A]/80 tabular-nums">
                        {ev.startDatetime.slice(0, 10)}
                      </span>
                    </div>
                    <h3 className="font-heading text-sm font-semibold text-[#53565A] group-hover:text-[#CB333B]">
                      {ev.title}
                    </h3>
                    <p className="flex items-center gap-1 text-[11px] text-[#53565A]/75">
                      <MapPin className="h-3 w-3 shrink-0 text-[#00A3AD]" />
                      <span className="truncate">{ev.venueName}</span>
                    </p>
                    {ev.description && (
                      <p className="text-xs leading-relaxed text-[#53565A]/80 line-clamp-2">
                        {ev.description}
                      </p>
                    )}
                    {linkedDoc && (
                      <p className="inline-flex items-center gap-1 text-[11px] font-medium text-[#9A7000]">
                        <BookOpen className="h-3 w-3" />
                        Linked guide: {linkedDoc.title}
                      </p>
                    )}
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-gray-100 pt-3 text-[11px]">
                    <span className="inline-flex items-center gap-1 font-semibold text-[#007a82] tabular-nums">
                      <Users className="h-3.5 w-3.5" />
                      {rsvpCount} {rsvpCount === 1 ? 'RSVP' : 'RSVPs'}
                    </span>
                    <span className="inline-flex items-center gap-1 font-semibold text-[#53565A]/80 group-hover:text-[#CB333B]">
                      Details &amp; RSVP
                      <ArrowRight className="h-3 w-3" />
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
        </AdaptiveWidgetCard>

        {/* 4B: Community Inviting & Referrals */}
        <AdaptiveWidgetCard
          title="community inviting & warm referrals"
          category="Pillar 3 · Sharing the Gift"
          subtitle="Warm referrals invited by our community before handoff to Pillar 1"
          icon={<UserPlus className="h-5 w-5" />}
          iconContainerClass="bg-[#CB333B]/10 text-[#CB333B]"
          accent="red"
          metrics={[{ value: candidateReferrals.length, label: 'Referrals', tone: 'red' }]}
          modalMaxWidthClass="sm:max-w-3xl"
          inlineClassName="border-0 bg-transparent shadow-none"
        >
        <Card className="rounded-2xl border border-gray-200 bg-white overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 px-5 py-4">
            <div className="space-y-0.5">
              <h3 className="flex items-center gap-2 font-heading text-base font-semibold text-[#53565A]">
                <UserPlus className="h-4.5 w-4.5 text-[#CB333B]" />
                Community Inviting &amp; Warm Referrals
              </h3>
              <p className="text-xs text-[#53565A]/75">
                Couples and priests warmly invited through &ldquo;Invite a Couple or Priest&rdquo;
                and parish drives—encourage a loving personal follow-up before passing ready guests
                to Pillar 1.
              </p>
            </div>
            <Link href="/weekend">
              <Button size="sm" variant="outline">
                Open Pillar 1 Weekend List
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </div>

          {candidateReferrals.length === 0 ? (
            <div className="p-6 text-center text-xs text-[#53565A]/75">
              No community referrals submitted yet. Encourage Love Circles to invite a couple or
              priest from their home dashboard!
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {candidateReferrals.map((ref) => {
                const prospectLabel =
                  ref.prospectType === 'clergy_religious'
                    ? ref.clergyName || 'Invited Priest / Religious'
                    : [ref.husbandName, ref.wifeName].filter(Boolean).join(' ❤️ ') ||
                      'Invited Couple';
                const statusLabel =
                  ref.status === 'registered'
                    ? 'Passed to Pillar 1'
                    : ref.status === 'contacted'
                      ? 'Warmly Contacted'
                      : 'New Invitation';
                return (
                  <div
                    key={ref.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 text-xs"
                  >
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-[#53565A]">
                          {prospectLabel}
                        </span>
                        <span
                          className={cn(
                            'rounded border px-2 py-0.5 text-[10px] font-semibold',
                            ref.status === 'registered'
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                              : ref.status === 'contacted'
                                ? 'border-[#00A3AD]/30 bg-[#00A3AD]/10 text-[#007a82]'
                                : 'border-[#F0B323]/50 bg-[#FFFDF7] text-[#85620A]'
                          )}
                        >
                          {statusLabel}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#53565A]/75">
                        Invited by{' '}
                        <strong className="font-medium text-[#53565A]">
                          {ref.referringName}
                        </strong>
                        {ref.notes ? ` — “${ref.notes}”` : ''}
                      </p>
                    </div>

                    {canManage && ref.status !== 'registered' && (
                      <div className="flex items-center gap-2 shrink-0">
                        {ref.status === 'submitted_to_pillar_1' && (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              updateCandidateReferral(ref.id, { status: 'contacted' });
                              showToast(`Marked warm follow-up for ${prospectLabel}.`);
                            }}
                          >
                            Mark Warmly Contacted
                          </Button>
                        )}
                        <Button
                          type="button"
                          size="sm"
                          variant="teal"
                          onClick={() => {
                            updateCandidateReferral(ref.id, { status: 'registered' });
                            showToast(`${prospectLabel} shared with Pillar 1 for the Weekend!`);
                          }}
                        >
                          Ready for Pillar 1
                        </Button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </Card>
        </AdaptiveWidgetCard>

        {/* 4C: Jubilees & Strictly Private Pastoral Care */}
        <div className="p1-below-grid grid grid-cols-1 gap-5 lg:grid-cols-12 items-start">
          {/* Milestone Jubilees */}
          <div className="lg:col-span-6 min-w-0">
          <AdaptiveWidgetCard
            title="milestone jubilees"
            category="Pillar 3 · Silver · Ruby · Golden"
            subtitle="25th, 40th, and 50th wedding & ordination anniversaries"
            icon={<Award className="h-5 w-5" />}
            iconContainerClass="bg-[#F0B323]/20 text-[#8C6400]"
            accent="gold"
            metrics={[{ value: milestoneCelebrants.length, label: 'Celebrants', tone: 'gold' }]}
            modalMaxWidthClass="sm:max-w-2xl"
            inlineClassName="border-0 bg-transparent shadow-none"
          >
          <Card className="rounded-2xl border border-gray-200 bg-white p-5 space-y-4">
            <div className="space-y-0.5">
              <h3 className="flex items-center gap-2 font-heading text-base font-semibold text-[#53565A]">
                <Award className="h-4.5 w-4.5 text-[#F0B323]" />
                Milestone Jubilees (Silver · Ruby · Golden)
              </h3>
              <p className="text-xs text-[#53565A]/75">
                Celebrating 25th, 40th, and 50th wedding and priestly ordination anniversaries with
                community Palanca love notes.
              </p>
            </div>

            {milestoneCelebrants.length === 0 ? (
              <p className="rounded-xl border border-dashed border-gray-200 bg-[#FAFAF8] p-4 text-center text-xs text-[#53565A]/75">
                No Silver, Ruby, or Golden anniversaries recorded for this year yet.
              </p>
            ) : (
              <div className="divide-y divide-gray-100 rounded-xl border border-gray-200">
                {milestoneCelebrants.map((item) => {
                  const notesCount = milestonePalancaNotes.filter(
                    (n) => n.profileId === item.profile.id
                  ).length;
                  return (
                    <div
                      key={item.profile.id}
                      className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-3 text-xs"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-[#53565A]">
                          {formatMemberPastoralName(item.profile)}
                        </p>
                        <p className="text-[11px] text-[#53565A]/75">
                          <span className="font-semibold text-[#85620A]">{item.tier}</span> ·{' '}
                          {item.years} yrs ({item.anniversaryLabel})
                        </p>
                      </div>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setPalancaTarget(item);
                          setPalancaText('');
                        }}
                      >
                        <Mail className="h-3.5 w-3.5 text-[#CB333B]" />
                        Palanca ({notesCount})
                      </Button>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
          </AdaptiveWidgetCard>
          </div>

          {/* Pastoral Care & Bereavement Support (Strictly Private to Pillar 3 & ZET) */}
          <div className="lg:col-span-6 min-w-0">
          <AdaptiveWidgetCard
            title="pastoral care & bereavement support"
            category="Pillar 3 · Confidential Sanctuary"
            subtitle="Tender accompaniment for sick members, widows, and widowers"
            icon={<Lock className="h-5 w-5" />}
            iconContainerClass="bg-purple-50 text-[#6B21A8]"
            accent="red"
            metrics={[
              canManage
                ? { value: activePastoralCareCount, label: 'Active Care', tone: 'red' }
                : { value: 'RA 10173', label: 'Protected', tone: 'teal' },
            ]}
            modalMaxWidthClass="sm:max-w-2xl"
            inlineClassName="border-0 bg-transparent shadow-none"
          >
          <Card className="rounded-2xl border border-gray-200 bg-white p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="space-y-0.5">
                <h3 className="flex items-center gap-2 font-heading text-base font-semibold text-[#53565A]">
                  <Lock className="h-4 w-4 text-[#6B21A8]" />
                  Pastoral Care &amp; Bereavement Support
                </h3>
                <p className="text-xs text-[#53565A]/75">
                  Tender, confidential accompaniment for sick members and our beloved widows &amp;
                  widowers.
                </p>
              </div>
              {canManage && (
                <Button
                  type="button"
                  size="sm"
                  variant="primary"
                  onClick={() =>
                    setCareModalState({ open: true, note: null, isCreating: true })
                  }
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Care Note
                </Button>
              )}
            </div>

            {!canManage ? (
              <div className="rounded-xl border border-[#D8B4FE]/60 bg-[#FAF5FF] p-4 text-xs text-[#581C87] space-y-1.5">
                <p className="font-semibold flex items-center gap-1.5">
                  <Lock className="h-3.5 w-3.5" />
                  Private Pastoral Care Sanctuary
                </p>
                <p className="leading-relaxed text-[#581C87]/85">
                  To protect the dignity and privacy of our families (RA 10173), illness and
                  bereavement care notes are visible only to Pillar 3 Community Coordinators and
                  the Zone Ecclesial Team (ZET). Please reach out to your Love Circle Host or Pillar
                  3 if a couple or priest needs prayers or a pastoral visit.
                </p>
              </div>
            ) : pastoralNotes.length === 0 ? (
              <p className="rounded-xl border border-dashed border-gray-200 bg-[#FAFAF8] p-4 text-center text-xs text-[#53565A]/75">
                No active pastoral care notes right now. Click &ldquo;Add Care Note&rdquo; to
                coordinate gentle visits or bereavement prayers.
              </p>
            ) : (
              <div className="space-y-2.5">
                {pastoralNotes.map((note) => {
                  const meta = PASTORAL_CARE_CATEGORY_META[note.category];
                  return (
                    <div
                      key={note.id}
                      role="button"
                      tabIndex={0}
                      onClick={() =>
                        setCareModalState({ open: true, note, isCreating: false })
                      }
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setCareModalState({ open: true, note, isCreating: false });
                        }
                      }}
                      className={cn(
                        'cursor-pointer rounded-xl border p-3.5 text-xs transition-colors hover:border-[#6B21A8]/50',
                        note.isResolved
                          ? 'border-gray-200 bg-[#FAFAF8] opacity-75'
                          : 'border-gray-200 bg-white'
                      )}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="font-semibold text-[#53565A]">
                          {note.memberDisplayName}
                        </p>
                        <span
                          className={cn(
                            'rounded border px-2 py-0.5 text-[10px] font-semibold',
                            meta.accentClass
                          )}
                        >
                          {meta.shortLabel}
                        </span>
                      </div>
                      <p className="mt-1.5 text-[11px] leading-relaxed text-[#53565A]/85 line-clamp-2">
                        {note.summary}
                      </p>
                      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#53565A]/70">
                        <span>Accompanied by: {note.caregiverAssigned || 'Pillar 3 & ZET'}</span>
                        <span className="font-semibold text-[#6B21A8]">
                          {note.isResolved ? 'Care arranged' : 'Update care →'}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
          </AdaptiveWidgetCard>
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* CROSS-PILLAR INTERCONNECTION (READ-ONLY)                           */}
      {/* ================================================================= */}
      <CrossPillarHandoffs currentPillar="community" />

      {/* ================================================================= */}
      {/* MODALS (Mounted with key props for clean state initialization)    */}
      {/* ================================================================= */}
      {gradModalState.open && (
        <GraduateWelcomeModal
          key={gradModalState.graduate?.id ?? 'new-graduate'}
          open={gradModalState.open}
          graduate={gradModalState.graduate}
          isCreating={gradModalState.isCreating}
          canEdit={canManage}
          weekends={weekends}
          loveCircles={loveCircles}
          communityProfiles={communityProfiles}
          onClose={() =>
            setGradModalState({ open: false, graduate: null, isCreating: false })
          }
          onSave={handleSaveGraduate}
          onDelete={canManage ? handleDeleteGraduate : undefined}
        />
      )}

      {circleModalState.open && (
        <LoveCircleModal
          key={activeCircleForModal?.id ?? 'new-circle'}
          open={circleModalState.open}
          circle={activeCircleForModal}
          isCreating={circleModalState.isCreating}
          canManageAll={canManage}
          isHostCouple={isHostCoupleForCircle(
            activeCircleForModal,
            myProfile,
            firebaseUser?.uid
          )}
          allCircles={loveCircles}
          communityProfiles={communityProfiles}
          referenceMs={referenceMs}
          onClose={() =>
            setCircleModalState({ open: false, circle: null, isCreating: false })
          }
          onSaveCircle={handleSaveLoveCircle}
          onUpdateMemberCircle={handleUpdateMemberCircle}
        />
      )}

      {vigilModalState.open && upcomingWeekend && (
        <VigilAndSalubongModal
          key={`${upcomingWeekend.id}-${vigilModalState.initialTab}`}
          open={vigilModalState.open}
          initialTab={vigilModalState.initialTab}
          weekend={upcomingWeekend}
          vigilSlots={activeVigilSlots}
          salubongRsvps={activeSalubongRsvps}
          canEdit={canManage}
          currentMemberName={currentMemberName}
          onClose={() => setVigilModalState({ open: false, initialTab: 'vigil' })}
          onAssignVigilSlot={(slotId, volunteerCouple, parishOrCircle) => {
            assignPrayerVigilSlot(slotId, volunteerCouple, parishOrCircle);
            showToast(`Thank you, ${volunteerCouple}, for holding this prayer vigil hour!`);
          }}
          onAddSalubongRsvp={(rsvp) => {
            addSundayCommunityRsvp(rsvp);
            showToast(`Added Salubong RSVP for ${rsvp.coupleOrMemberName}.`);
          }}
          onDeleteSalubongRsvp={(id) => {
            deleteSundayCommunityRsvp(id);
            showToast('Removed Salubong RSVP.');
          }}
          onSendCommunityInvitation={() => {
            showToast('Warm Salubong & Prayer Vigil invitation prepared for our community!');
          }}
        />
      )}

      {eventModalState.open && (
        <CommunityEventModal
          key={eventModalState.event?.id ?? 'new-event'}
          open={eventModalState.open}
          event={eventModalState.event}
          isCreating={eventModalState.isCreating}
          canManage={canManage}
          myProfileId={myProfile?.id ?? null}
          communityProfiles={communityProfiles}
          libraryDocuments={libraryDocuments}
          onClose={() =>
            setEventModalState({ open: false, event: null, isCreating: false })
          }
          onSaveEvent={handleSaveEvent}
          onToggleMyRsvp={handleToggleMyEventRsvp}
        />
      )}

      {careModalState.open && canManage && (
        <PastoralCareModal
          key={careModalState.note?.id ?? 'new-care'}
          open={careModalState.open}
          note={careModalState.note}
          isCreating={careModalState.isCreating}
          canManage={canManage}
          communityProfiles={communityProfiles}
          onClose={() =>
            setCareModalState({ open: false, note: null, isCreating: false })
          }
          onSave={handleSavePastoralNote}
          onDelete={handleDeletePastoralNote}
        />
      )}

      {/* Jubilee Palanca Blessing Modal */}
      {palancaTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="jubilee-palanca-title"
          onClick={() => setPalancaTarget(null)}
        >
          <div
            className="relative w-full max-w-lg max-h-[85vh] overflow-y-auto rounded-2xl border border-gray-200 bg-white shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-gray-100 bg-white px-6 py-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#85620A]">
                  {palancaTarget.tier} · {palancaTarget.anniversaryLabel}
                </p>
                <h2
                  id="jubilee-palanca-title"
                  className="mt-0.5 font-heading text-lg font-medium lowercase text-[#53565A]"
                >
                  palanca blessings for {formatMemberPastoralName(palancaTarget.profile).toLowerCase()}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setPalancaTarget(null)}
                aria-label="Close modal"
                className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-gray-200 bg-[#FAFAF8] text-[#53565A] transition-colors hover:border-[#CB333B] hover:text-[#CB333B]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4 p-6 text-xs text-[#53565A]">
              <form onSubmit={handleSendPalancaNote} className="space-y-2.5">
                <label
                  htmlFor="jubilee-palanca-input"
                  className="block text-[11px] font-semibold text-[#53565A]"
                >
                  Write a Congratulatory Palanca Note
                </label>
                <Textarea
                  id="jubilee-palanca-input"
                  rows={3}
                  required
                  value={palancaText}
                  onChange={(e) => setPalancaText(e.target.value)}
                  placeholder="Share a warm blessing, thanksgiving prayer, or memory celebrating their sacrament..."
                />
                <div className="flex justify-end">
                  <Button type="submit" size="sm" variant="primary">
                    <CalendarHeart className="h-3.5 w-3.5 text-[#F0B323]" />
                    Send Palanca Note
                  </Button>
                </div>
              </form>

              <div className="space-y-2 border-t border-gray-100 pt-3">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#53565A]/70">
                  Community Palanca Wall
                </p>
                {milestonePalancaNotes.filter(
                  (n) => n.profileId === palancaTarget.profile.id
                ).length === 0 ? (
                  <p className="rounded-xl border border-dashed border-gray-200 bg-[#FAFAF8] p-4 text-center text-[11px] text-[#53565A]/75">
                    Be the first to offer a joyful Palanca note for their jubilee!
                  </p>
                ) : (
                  <div className="space-y-2">
                    {milestonePalancaNotes
                      .filter((n) => n.profileId === palancaTarget.profile.id)
                      .map((note) => (
                        <div
                          key={note.id}
                          className="rounded-xl border border-[#F0B323]/30 bg-[#FFFDF7] p-3"
                        >
                          <p className="leading-relaxed text-[#53565A]">{note.message}</p>
                          <p className="mt-1.5 text-[11px] font-semibold text-[#85620A]">
                            — {note.authorName}
                          </p>
                        </div>
                      ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
