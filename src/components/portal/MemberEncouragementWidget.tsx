'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Award,
  BookOpen,
  CalendarCheck2,
  CalendarPlus,
  Check,
  CheckCircle2,
  ChevronRight,
  Circle,
  ClipboardCheck,
  Compass,
  Heart,
  HeartHandshake,
  MapPin,
  Pencil,
  Plus,
  Sparkles,
  UserPlus,
  Users,
  Utensils,
} from 'lucide-react';
import { AdaptiveWidgetCard } from '@/components/AdaptiveWidgetCard';
import { useCommunioStore } from '@/store/useCommunioStore';
import { formatWeekendName } from '@/lib/utils';
import { formatCoupleName } from '@/lib/formatters';
import { getManilaTodayDateKey } from '@/lib/liturgicalCalendar';
import {
  formatReadableDate,
  formatTeamRoleLabel,
  type ResolvedMemberPortalContext,
} from '@/lib/member-portal-tier';
import type {
  CandidateCouple,
  CommunityProfile,
  TeamRoleType,
  WeekendBatch,
} from '@/types/communio';

interface MemberEncouragementWidgetProps {
  context: ResolvedMemberPortalContext;
  profile: CommunityProfile | null | undefined;
  /** When true, renders directly inside the Desktop/Tablet Landscape Left 2x2 Bento Panel without AdaptiveWidgetCard modal wrapper. */
  bentoPanelMode?: boolean;
}

type BookingRoleChoice =
  | 'set_1'
  | 'set_2'
  | 'set_3_mentor'
  | 'coordinators'
  | 'presenting_priest';

const COUPLE_ROLE_OPTIONS: { value: BookingRoleChoice; label: string }[] = [
  { value: 'set_1', label: '1st Set (Presenting Couple)' },
  { value: 'set_2', label: '2nd Set (Presenting Couple)' },
  { value: 'set_3_mentor', label: '3rd Set / Mentor' },
  { value: 'coordinators', label: 'Coordinating Couple' },
];

export function MemberEncouragementWidget({
  context,
  profile,
  bentoPanelMode = false,
}: MemberEncouragementWidgetProps) {
  const weekends = useCommunioStore((s) => s.weekends);
  const weekendTeams = useCommunioStore((s) => s.weekendTeams);
  const candidates = useCommunioStore((s) => s.candidates);
  const loveCircles = useCommunioStore((s) => s.loveCircles);
  const presenterAvailabilities = useCommunioStore((s) => s.presenterAvailabilities);
  const assignedWeekendIdForTeam = useCommunioStore((s) => s.assignedWeekendIdForTeam);
  const setAssignedWeekendIdForTeam = useCommunioStore((s) => s.setAssignedWeekendIdForTeam);
  const updateTeamAssignment = useCommunioStore((s) => s.updateTeamAssignment);
  const submitPresenterAvailability = useCommunioStore((s) => s.submitPresenterAvailability);
  const updateWeekendMinorDetails = useCommunioStore((s) => s.updateWeekendMinorDetails);
  const updateCandidateMinorDetails = useCommunioStore((s) => s.updateCandidateMinorDetails);
  const addCandidate = useCommunioStore((s) => s.addCandidate);

  const todayKey = getManilaTodayDateKey();

  const upcomingWeekends = useMemo<WeekendBatch[]>(() => {
    return [...weekends]
      .filter((w) => w.status !== 'completed' && w.endDate >= todayKey)
      .sort((a, b) => a.startDate.localeCompare(b.startDate));
  }, [weekends, todayKey]);

  const effectiveAssignedWeekend = useMemo<WeekendBatch | null>(() => {
    if (context.presentingTeam.nextBooked?.weekend) {
      return context.presentingTeam.nextBooked.weekend;
    }
    const byAssignedId = weekends.find((w) => w.id === assignedWeekendIdForTeam);
    if (byAssignedId) return byAssignedId;
    return upcomingWeekends[0] ?? weekends[0] ?? null;
  }, [
    context.presentingTeam.nextBooked,
    weekends,
    assignedWeekendIdForTeam,
    upcomingWeekends,
  ]);

  // Tier A interactive state
  const [tierATab, setTierATab] = useState<'book' | 'assigned'>(
    context.presentingTeam.nextBooked ? 'assigned' : 'book'
  );
  const [selectedBookWeekendId, setSelectedBookWeekendId] = useState<string>(
    upcomingWeekends[0]?.id ?? ''
  );
  const [selectedRole, setSelectedRole] = useState<BookingRoleChoice>(
    context.isClergy ? 'presenting_priest' : 'set_1'
  );
  const [availabilityNotes, setAvailabilityNotes] = useState('');
  const [bookingFeedback, setBookingFeedback] = useState<string | null>(null);
  const [showGeneralAvailability, setShowGeneralAvailability] = useState(false);

  // Assigned Weekend minor logistics editor state
  const [editingLogistics, setEditingLogistics] = useState(false);
  const [logisticsTheme, setLogisticsTheme] = useState('');
  const [logisticsVenueName, setLogisticsVenueName] = useState('');
  const [logisticsVenueAddress, setLogisticsVenueAddress] = useState('');
  const [logisticsSavedMsg, setLogisticsSavedMsg] = useState<string | null>(null);

  // Participating Couples single-modal drill-down state (strictly zero financial data)
  const [selectedCoupleId, setSelectedCoupleId] = useState<string | null>(null);
  const [coupleForm, setCoupleForm] = useState({
    husbandNickname: '',
    wifeNickname: '',
    roomNumber: '',
    dietaryRestrictions: '',
    medicalMobilityNotes: '',
    homeParish: '',
  });
  const [coupleSavedMsg, setCoupleSavedMsg] = useState<string | null>(null);

  // Add Participating Couple inline form inside Assigned Weekend
  const [showAddCouple, setShowAddCouple] = useState(false);
  const [newCouple, setNewCouple] = useState({
    husbandName: '',
    husbandNickname: '',
    wifeName: '',
    wifeNickname: '',
    homeParish: '',
    roomNumber: '',
    dietaryRestrictions: '',
    medicalMobilityNotes: '',
  });

  // Tier C: Join Love Circle acknowledgement
  const [joinedCircleId, setJoinedCircleId] = useState<string | null>(null);

  const activeBookWeekendId =
    selectedBookWeekendId && upcomingWeekends.some((w) => w.id === selectedBookWeekendId)
      ? selectedBookWeekendId
      : upcomingWeekends[0]?.id ?? '';

  const activeBookWeekend = upcomingWeekends.find((w) => w.id === activeBookWeekendId) ?? null;

  // Check if selected role is a Rookie Weekend for this presenter (first time giving that set)
  const isRookieForSelectedRole = useMemo(() => {
    if (selectedRole === 'coordinators') return false;
    if (selectedRole === 'presenting_priest') {
      return !context.presentingTeam.lastServed;
    }
    const targetSet =
      selectedRole === 'set_3_mentor'
        ? 'set_3'
        : selectedRole === 'set_2'
        ? 'set_2'
        : 'set_1';
    const hasGivenSetBefore = weekendTeams.some(
      (t) =>
        t.roleType === selectedRole &&
        t.coupleOrPriestName.toLowerCase().includes(context.displayName.toLowerCase()) &&
        weekends.some((w) => w.id === t.weekendId && w.status === 'completed')
    );
    const hasQualifiedSet = context.presentingTeam.qualifiedSets.includes(targetSet);
    return !hasGivenSetBefore && (!hasQualifiedSet || !context.presentingTeam.lastServed);
  }, [
    selectedRole,
    context.presentingTeam.lastServed,
    context.presentingTeam.qualifiedSets,
    context.displayName,
    weekendTeams,
    weekends,
  ]);

  const participatingCouples = useMemo<CandidateCouple[]>(() => {
    if (!effectiveAssignedWeekend) return [];
    return candidates.filter((c) => c.weekendId === effectiveAssignedWeekend.id);
  }, [candidates, effectiveAssignedWeekend]);

  const selectedCouple = useMemo(
    () => participatingCouples.find((c) => c.id === selectedCoupleId) ?? null,
    [participatingCouples, selectedCoupleId]
  );

  const myRecentAvailabilities = useMemo(() => {
    const key = context.displayName.toLowerCase();
    return (presenterAvailabilities ?? [])
      .filter((a) => a.presenterName.toLowerCase().includes(key))
      .slice(0, 3);
  }, [presenterAvailabilities, context.displayName]);

  // Handlers
  const handleBookUpcomingWeekend = () => {
    if (!activeBookWeekend) return;
    const effectiveRole: TeamRoleType = context.isClergy
      ? 'presenting_priest'
      : selectedRole;
    const phone =
      profile?.husbandPhone ||
      profile?.wifePhone ||
      profile?.clergyPhone ||
      '';

    updateTeamAssignment(
      activeBookWeekend.id,
      effectiveRole,
      context.displayName,
      phone
    );
    setAssignedWeekendIdForTeam(activeBookWeekend.id);
    submitPresenterAvailability({
      weekendId: activeBookWeekend.id,
      profileId: profile?.id ?? 'member-self',
      presenterName: context.displayName,
      rolePreferred:
        effectiveRole === 'presenting_priest'
          ? 'presenting_priest'
          : effectiveRole === 'coordinators'
          ? 'admin_couple'
          : 'presenting_couple',
      preferredTalkSet:
        effectiveRole === 'set_1'
          ? 'set_1'
          : effectiveRole === 'set_2'
          ? 'set_2'
          : effectiveRole === 'set_3_mentor'
          ? 'set_3'
          : 'any',
      notes: availabilityNotes.trim() || undefined,
    });
    setBookingFeedback(
      `Booked for ${formatWeekendName(activeBookWeekend.startDate)} as ${formatTeamRoleLabel(
        effectiveRole
      )}. Pillar 1 & Pillar 2 have been notified.`
    );
    setAvailabilityNotes('');
  };

  const handleSubmitGeneralAvailability = () => {
    if (!activeBookWeekend) return;
    submitPresenterAvailability({
      weekendId: activeBookWeekend.id,
      profileId: profile?.id ?? 'member-self',
      presenterName: context.displayName,
      rolePreferred: context.isClergy ? 'presenting_priest' : 'presenting_couple',
      preferredTalkSet: 'any',
      notes:
        availabilityNotes.trim() ||
        'Open to serving wherever needed for upcoming WWME DOP Weekends.',
    });
    setBookingFeedback(
      'Thank you! Your general availability has been shared with Pillar 2 Teams & ZET.'
    );
    setAvailabilityNotes('');
    setShowGeneralAvailability(false);
  };

  const handleOpenLogisticsEditor = () => {
    if (!effectiveAssignedWeekend) return;
    setLogisticsTheme(effectiveAssignedWeekend.theme || '');
    setLogisticsVenueName(effectiveAssignedWeekend.venueName || '');
    setLogisticsVenueAddress(effectiveAssignedWeekend.venueAddress || '');
    setLogisticsSavedMsg(null);
    setEditingLogistics(true);
  };

  const handleSaveLogistics = () => {
    if (!effectiveAssignedWeekend) return;
    updateWeekendMinorDetails(effectiveAssignedWeekend.id, {
      theme: logisticsTheme.trim() || effectiveAssignedWeekend.theme,
      venueName: logisticsVenueName.trim() || effectiveAssignedWeekend.venueName,
      venueAddress: logisticsVenueAddress.trim(),
    });
    setEditingLogistics(false);
    setLogisticsSavedMsg('Minor Weekend logistics updated.');
  };

  const handleOpenCoupleDetail = (couple: CandidateCouple) => {
    setSelectedCoupleId(couple.id);
    setCoupleForm({
      husbandNickname: couple.husbandNickname || '',
      wifeNickname: couple.wifeNickname || '',
      roomNumber: couple.roomNumber || '',
      dietaryRestrictions: couple.dietaryRestrictions || '',
      medicalMobilityNotes: couple.medicalMobilityNotes || '',
      homeParish: couple.homeParish || '',
    });
    setCoupleSavedMsg(null);
  };

  const handleSaveCoupleDetail = () => {
    if (!selectedCouple) return;
    updateCandidateMinorDetails(selectedCouple.id, {
      husbandNickname: coupleForm.husbandNickname.trim(),
      wifeNickname: coupleForm.wifeNickname.trim(),
      roomNumber: coupleForm.roomNumber.trim(),
      dietaryRestrictions: coupleForm.dietaryRestrictions.trim(),
      medicalMobilityNotes: coupleForm.medicalMobilityNotes.trim(),
      homeParish: coupleForm.homeParish.trim(),
    });
    setCoupleSavedMsg('Participant hospitality details saved.');
  };

  const handleAddParticipatingCouple = (e: React.FormEvent) => {
    e.preventDefault();
    if (!effectiveAssignedWeekend) return;
    if (!newCouple.husbandName.trim() && !newCouple.wifeName.trim()) return;
    addCandidate({
      weekendId: effectiveAssignedWeekend.id,
      applicantType: 'couple',
      husbandName: newCouple.husbandName.trim() || 'Husband',
      husbandNickname:
        newCouple.husbandNickname.trim() || newCouple.husbandName.trim().split(' ')[0] || '',
      wifeName: newCouple.wifeName.trim() || 'Wife',
      wifeNickname:
        newCouple.wifeNickname.trim() || newCouple.wifeName.trim().split(' ')[0] || '',
      contactNumber: '',
      homeParish: newCouple.homeParish.trim() || 'Diocese of Parañaque',
      weddingAnniversary: '',
      dietaryRestrictions: newCouple.dietaryRestrictions.trim(),
      medicalMobilityNotes: newCouple.medicalMobilityNotes.trim(),
      roomNumber: newCouple.roomNumber.trim(),
      regFeeStatus: 'pending',
      amountPaid: 0,
      palancaReceived: false,
      pipelineStage: 'confirmed',
      sponsorCouple: context.displayName,
      loveLetterCount: 0,
      checkedIn: false,
      nametagIssued: false,
      roomKeyIssued: false,
    });
    setNewCouple({
      husbandName: '',
      husbandNickname: '',
      wifeName: '',
      wifeNickname: '',
      homeParish: '',
      roomNumber: '',
      dietaryRestrictions: '',
      medicalMobilityNotes: '',
    });
    setShowAddCouple(false);
  };

  // =========================================================================
  // TIER A: PRESENTING TEAM
  // =========================================================================
  if (context.tier === 'presenting_team') {
    const pt = context.presentingTeam;
    const assignedTitle = effectiveAssignedWeekend
      ? formatWeekendName(effectiveAssignedWeekend.startDate)
      : 'Upcoming Weekend';

    // Single-modal drill-down view when a Participating Couple is selected
    const coupleDetailView = selectedCouple ? (
      <div className="space-y-4">
        <div className="rounded-2xl border border-gray-200 bg-[#FAFAF8] p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#00A3AD]">
            Participating Couple · Hospitality &amp; Rooming
          </p>
          <h3 className="mt-1 font-heading text-lg font-medium text-[#1A1C1E] break-words">
            {formatCoupleName(selectedCouple.husbandName, selectedCouple.wifeName)}
          </h3>
          <p className="text-xs font-montserrat-light text-[#53565A]/80">
            {selectedCouple.homeParish || 'Diocese of Parañaque'} · {assignedTitle}
          </p>

          {/* Check-in, Nametag, Room Key quick toggles (NO payment/fee/sponsorship badges) */}
          <div className="mt-3 flex flex-wrap gap-2">
            {(
              [
                {
                  key: 'checkedIn' as const,
                  label: 'Checked In',
                  active: selectedCouple.checkedIn,
                },
                {
                  key: 'nametagIssued' as const,
                  label: 'Nametag Issued',
                  active: selectedCouple.nametagIssued,
                },
                {
                  key: 'roomKeyIssued' as const,
                  label: 'Room Key Issued',
                  active: selectedCouple.roomKeyIssued,
                },
              ] as const
            ).map((toggle) => (
              <button
                key={toggle.key}
                type="button"
                onClick={() =>
                  updateCandidateMinorDetails(selectedCouple.id, {
                    [toggle.key]: !toggle.active,
                  })
                }
                className={`inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                  toggle.active
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                    : 'border-gray-200 bg-white text-[#53565A] hover:border-[#00A3AD]'
                }`}
              >
                {toggle.active ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                ) : (
                  <Circle className="h-4 w-4 text-gray-400" />
                )}
                <span>{toggle.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="space-y-1 text-xs font-semibold text-[#53565A]">
            <span>Husband Nickname</span>
            <input
              type="text"
              value={coupleForm.husbandNickname}
              onChange={(e) =>
                setCoupleForm((p) => ({ ...p, husbandNickname: e.target.value }))
              }
              className="min-h-[44px] w-full rounded-xl border border-gray-200 bg-white px-3 text-sm font-normal text-[#53565A] focus:border-[#CB333B] focus:outline-none"
            />
          </label>
          <label className="space-y-1 text-xs font-semibold text-[#53565A]">
            <span>Wife Nickname</span>
            <input
              type="text"
              value={coupleForm.wifeNickname}
              onChange={(e) =>
                setCoupleForm((p) => ({ ...p, wifeNickname: e.target.value }))
              }
              className="min-h-[44px] w-full rounded-xl border border-gray-200 bg-white px-3 text-sm font-normal text-[#53565A] focus:border-[#CB333B] focus:outline-none"
            />
          </label>
          <label className="space-y-1 text-xs font-semibold text-[#53565A]">
            <span>Room Number</span>
            <input
              type="text"
              value={coupleForm.roomNumber}
              onChange={(e) =>
                setCoupleForm((p) => ({ ...p, roomNumber: e.target.value }))
              }
              placeholder="e.g., Rm 204"
              className="min-h-[44px] w-full rounded-xl border border-gray-200 bg-white px-3 text-sm font-normal text-[#53565A] focus:border-[#CB333B] focus:outline-none"
            />
          </label>
          <label className="space-y-1 text-xs font-semibold text-[#53565A]">
            <span>Home Parish</span>
            <input
              type="text"
              value={coupleForm.homeParish}
              onChange={(e) =>
                setCoupleForm((p) => ({ ...p, homeParish: e.target.value }))
              }
              className="min-h-[44px] w-full rounded-xl border border-gray-200 bg-white px-3 text-sm font-normal text-[#53565A] focus:border-[#CB333B] focus:outline-none"
            />
          </label>
          <label className="space-y-1 text-xs font-semibold text-[#53565A] sm:col-span-2">
            <span>Dietary Notes</span>
            <input
              type="text"
              value={coupleForm.dietaryRestrictions}
              onChange={(e) =>
                setCoupleForm((p) => ({ ...p, dietaryRestrictions: e.target.value }))
              }
              placeholder="Allergies, low-sodium, vegetarian, etc."
              className="min-h-[44px] w-full rounded-xl border border-gray-200 bg-white px-3 text-sm font-normal text-[#53565A] focus:border-[#CB333B] focus:outline-none"
            />
          </label>
          <label className="space-y-1 text-xs font-semibold text-[#53565A] sm:col-span-2">
            <span>Mobility &amp; Pastoral Notes</span>
            <input
              type="text"
              value={coupleForm.medicalMobilityNotes}
              onChange={(e) =>
                setCoupleForm((p) => ({ ...p, medicalMobilityNotes: e.target.value }))
              }
              placeholder="Ground-floor room preference, wheelchair access, etc."
              className="min-h-[44px] w-full rounded-xl border border-gray-200 bg-white px-3 text-sm font-normal text-[#53565A] focus:border-[#CB333B] focus:outline-none"
            />
          </label>
        </div>

        {coupleSavedMsg && (
          <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800">
            {coupleSavedMsg}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <button
            type="button"
            onClick={() => setSelectedCoupleId(null)}
            className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-4 text-xs font-semibold text-[#53565A] hover:bg-gray-50"
          >
            ← Back to List
          </button>
          <button
            type="button"
            onClick={handleSaveCoupleDetail}
            className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl bg-[#CB333B] px-5 text-xs font-semibold text-white hover:bg-[#a82830]"
          >
            <Check className="h-4 w-4" />
            Save Hospitality Notes
          </button>
        </div>
      </div>
    ) : null;

    const workspaceBody = (
      <div className="space-y-4">
        {/* Encouragement Statement + Booked Status Pill */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#CB333B]">
              <Sparkles className="h-3.5 w-3.5 shrink-0" />
              Presenting Team Ministry
            </span>
            {pt.bookedPill && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
                <CalendarCheck2 className="h-3.5 w-3.5 shrink-0" />
                {pt.bookedPill}
              </span>
            )}
          </div>
          <h2 className="font-heading text-lg font-medium lowercase text-[#1A1C1E] break-words">
            {pt.headline}
          </h2>
          <p className="text-sm font-normal leading-relaxed text-[#53565A] break-words">
            {pt.encouragementCopy}
          </p>

          {/* Automatic Priest Presenting Team Callout (Start Writing vs. Update Talks) */}
          {context.isClergy && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#00A3AD]/35 bg-[#F2FBFB] px-3.5 py-2.5">
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-[#007a82]">
                  {pt.hasWrittenTalks
                    ? 'AO2019 Priest Talks Ready · Keep Them Fresh'
                    : 'Begin Your Presenting Priest Talk Outlines'}
                </p>
                <p className="text-[11px] font-normal text-[#53565A]">
                  {pt.hasWrittenTalks
                    ? 'Review your talks before booking your next Diocese of Parañaque Weekend.'
                    : 'All Priests are Presenting Team members. Open AO2019 outlines to draft your first talks.'}
                </p>
              </div>
              <Link
                href="/library"
                className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-lg bg-[#00A3AD] px-3 text-xs font-semibold text-white transition-colors hover:bg-[#00868e]"
              >
                <BookOpen className="h-3.5 w-3.5 shrink-0" />
                <span>{pt.hasWrittenTalks ? 'Update Talks' : 'Start Writing Talks'}</span>
              </Link>
            </div>
          )}
        </div>

        {/* Workspace Switcher Tabs: Book / Volunteer vs. My Assigned Weekend */}
        <div
          role="tablist"
          aria-label="Presenting Team Actions"
          className="flex w-full items-center gap-1 rounded-xl bg-slate-100 p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tierATab === 'book'}
            onClick={() => {
              setTierATab('book');
              setSelectedCoupleId(null);
            }}
            className={`inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
              tierATab === 'book'
                ? 'bg-[#CB333B] text-white shadow-2xs'
                : 'text-[#53565A] hover:text-[#CB333B]'
            }`}
          >
            <CalendarPlus className="h-4 w-4 shrink-0" />
            <span className="truncate">Book / Volunteer</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tierATab === 'assigned'}
            onClick={() => setTierATab('assigned')}
            className={`inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
              tierATab === 'assigned'
                ? 'bg-[#00A3AD] text-white shadow-2xs'
                : 'text-[#53565A] hover:text-[#007a82]'
            }`}
          >
            <ClipboardCheck className="h-4 w-4 shrink-0" />
            <span className="truncate">My Assigned Weekend</span>
          </button>
        </div>

        {tierATab === 'book' ? (
          <div className="space-y-3.5">
            {upcomingWeekends.length === 0 ? (
              <p className="rounded-xl border border-dashed border-gray-200 bg-[#FAFAF8] p-4 text-xs text-[#53565A]/80">
                No upcoming scheduled Weekends yet. Check back with Pillar 1 or ZET.
              </p>
            ) : (
              <>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="space-y-1 text-xs font-semibold text-[#53565A]">
                    <span>Scheduled Weekend</span>
                    <select
                      value={activeBookWeekendId}
                      onChange={(e) => {
                        setSelectedBookWeekendId(e.target.value);
                        setBookingFeedback(null);
                      }}
                      className="min-h-[44px] w-full rounded-xl border border-gray-200 bg-[#FAFAF8] px-3 text-sm font-normal text-[#53565A] focus:border-[#CB333B] focus:bg-white focus:outline-none"
                    >
                      {upcomingWeekends.map((w) => (
                        <option key={w.id} value={w.id}>
                          {formatWeekendName(w.startDate)} · {formatReadableDate(w.startDate)}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="space-y-1 text-xs font-semibold text-[#53565A]">
                    <span>Role</span>
                    {context.isClergy ? (
                      <div className="flex min-h-[44px] items-center rounded-xl border border-[#00A3AD]/35 bg-[#00A3AD]/5 px-3 text-sm font-semibold text-[#007a82]">
                        Presenting Priest (Clergy Vocation)
                      </div>
                    ) : (
                      <select
                        value={selectedRole}
                        onChange={(e) => {
                          setSelectedRole(e.target.value as BookingRoleChoice);
                          setBookingFeedback(null);
                        }}
                        className="min-h-[44px] w-full rounded-xl border border-gray-200 bg-[#FAFAF8] px-3 text-sm font-normal text-[#53565A] focus:border-[#CB333B] focus:bg-white focus:outline-none"
                      >
                        {COUPLE_ROLE_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    )}
                  </label>
                </div>

                {/* Celebratory Rookie Weekend Banner */}
                {isRookieForSelectedRole && (
                  <div className="flex items-start gap-2.5 rounded-xl border border-[#F0B323]/60 bg-[#FFFDF2] p-3 text-xs text-[#53565A]">
                    <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#D49A14]" />
                    <div className="min-w-0">
                      <p className="font-semibold text-[#8C6400]">
                        Rookie Weekend Milestone!
                      </p>
                      <p className="mt-0.5 font-montserrat-light leading-relaxed">
                        This will be your first time sharing as{' '}
                        <strong className="font-semibold">
                          {formatTeamRoleLabel(
                            context.isClergy ? 'presenting_priest' : selectedRole
                          )}
                        </strong>
                        . Pillar 2 will joyfully celebrate and accompany your Rookie Weekend!
                      </p>
                    </div>
                  </div>
                )}

                <label className="block space-y-1 text-xs font-semibold text-[#53565A]">
                  <span>Optional Note for Pillar 2 / ZET</span>
                  <input
                    type="text"
                    value={availabilityNotes}
                    onChange={(e) => setAvailabilityNotes(e.target.value)}
                    placeholder="e.g., Ready for Friday arrival, flexible on talk set..."
                    className="min-h-[44px] w-full rounded-xl border border-gray-200 bg-white px-3 text-sm font-normal text-[#53565A] focus:border-[#CB333B] focus:outline-none"
                  />
                </label>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleBookUpcomingWeekend}
                    className="inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#CB333B] px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#a82830]"
                  >
                    <CalendarCheck2 className="h-4 w-4 shrink-0" />
                    <span>Book This Weekend</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowGeneralAvailability((v) => !v)}
                    className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-[#53565A] hover:border-[#00A3AD] hover:text-[#007a82]"
                  >
                    <HeartHandshake className="h-4 w-4 shrink-0 text-[#00A3AD]" />
                    <span>Give a Weekend</span>
                  </button>
                </div>

                {showGeneralAvailability && (
                  <div className="rounded-xl border border-[#00A3AD]/35 bg-[#F4FBFB] p-3 space-y-2">
                    <p className="text-xs font-semibold text-[#007a82]">
                      Submit General Availability (Give a Weekend)
                    </p>
                    <p className="text-xs font-montserrat-light text-[#53565A]">
                      Let Pillar 2 &amp; ZET know you&apos;re open to serving wherever a team
                      couple or priest is needed next.
                    </p>
                    <button
                      type="button"
                      onClick={handleSubmitGeneralAvailability}
                      className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl bg-[#00A3AD] px-4 text-xs font-semibold text-white hover:bg-[#00868e]"
                    >
                      <Check className="h-4 w-4" />
                      Send General Availability
                    </button>
                  </div>
                )}

                {bookingFeedback && (
                  <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800">
                    {bookingFeedback}
                  </p>
                )}

                {myRecentAvailabilities.length > 0 && (
                  <div className="rounded-xl border border-gray-100 bg-[#FAFAF8] p-3 space-y-1.5">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#53565A]/70">
                      Your Recent Availability Notes
                    </p>
                    {myRecentAvailabilities.map((a) => (
                      <p key={a.id} className="text-xs text-[#53565A] truncate">
                        • {a.rolePreferred.replace('_', ' ')} ·{' '}
                        {a.preferredTalkSet?.toUpperCase().replace('_', ' ') || 'Any Set'}
                      </p>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        ) : (
          /* TAB 2: MY ASSIGNED WEEKEND */
          <div className="space-y-4">
            {/* Formation Badges (Sets 1-3, AO 2019, Workshopper) */}
            <div className="rounded-xl border border-gray-200/85 bg-[#FAFAF8] p-3 space-y-2">
              <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#53565A]/75">
                <Award className="h-3.5 w-3.5 text-[#F0B323]" />
                Formation &amp; Commissioning Badges
              </p>
              <div className="flex flex-wrap gap-1.5">
                {context.isClergy ? (
                  <span className="rounded-full border border-[#00A3AD]/35 bg-[#00A3AD]/10 px-2.5 py-1 text-[11px] font-semibold text-[#007a82]">
                    Presenting Priest
                  </span>
                ) : (
                  (['set_1', 'set_2', 'set_3'] as const).map((setKey, i) => {
                    const hasSet = pt.qualifiedSets.includes(setKey);
                    return (
                      <span
                        key={setKey}
                        className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold ${
                          hasSet
                            ? 'border-[#CB333B]/30 bg-[#FFF5F5] text-[#CB333B]'
                            : 'border-gray-200 bg-white text-[#53565A]/55'
                        }`}
                      >
                        Set {i + 1} {hasSet ? '✓' : '· In Progress'}
                      </span>
                    );
                  })
                )}
                <span
                  className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold ${
                    pt.ao2019UpdatedSets.length > 0
                      ? 'border-[#F0B323]/60 bg-[#FFFDF2] text-[#8C6400]'
                      : 'border-gray-200 bg-white text-[#53565A]/65'
                  }`}
                >
                  AO 2019 {pt.ao2019UpdatedSets.length > 0 ? 'Updated' : 'Outlines'}
                </span>
                {pt.isWorkshopper && (
                  <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-800">
                    Workshopper
                  </span>
                )}
              </div>
            </div>

            {effectiveAssignedWeekend ? (
              <>
                {/* Assigned Weekend Card + Weekend Prep Link + Minor Logistics Editor */}
                <div className="rounded-xl border border-gray-200 bg-white p-3.5 space-y-2.5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#00A3AD]">
                        Assigned Weekend
                      </p>
                      <h3 className="font-heading text-base font-medium text-[#53565A] break-words">
                        {assignedTitle} Weekend
                      </h3>
                      <p className="text-xs font-montserrat-light text-[#53565A]/80">
                        {formatReadableDate(effectiveAssignedWeekend.startDate)} ·{' '}
                        {effectiveAssignedWeekend.venueName || 'Venue TBA'}
                      </p>
                      {effectiveAssignedWeekend.theme && (
                        <p className="mt-0.5 text-xs italic text-[#53565A]/75">
                          &ldquo;{effectiveAssignedWeekend.theme}&rdquo;
                        </p>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/weekend/${effectiveAssignedWeekend.id}/staging`}
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#00A3AD] px-3.5 text-xs font-semibold text-white hover:bg-[#00868e]"
                      >
                        <Compass className="h-3.5 w-3.5 shrink-0" />
                        <span>Weekend Prep</span>
                      </Link>
                      <button
                        type="button"
                        onClick={handleOpenLogisticsEditor}
                        className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3 text-xs font-semibold text-[#53565A] hover:border-[#CB333B]"
                      >
                        <Pencil className="h-3.5 w-3.5 shrink-0 text-[#CB333B]" />
                        <span>Logistics</span>
                      </button>
                    </div>
                  </div>

                  {logisticsSavedMsg && (
                    <p className="text-xs font-semibold text-emerald-700">
                      {logisticsSavedMsg}
                    </p>
                  )}

                  {editingLogistics && (
                    <div className="space-y-2.5 border-t border-gray-100 pt-3">
                      <input
                        type="text"
                        value={logisticsTheme}
                        onChange={(e) => setLogisticsTheme(e.target.value)}
                        placeholder="Weekend Theme"
                        aria-label="Weekend Theme"
                        className="min-h-[44px] w-full rounded-xl border border-gray-200 px-3 text-xs text-[#53565A]"
                      />
                      <input
                        type="text"
                        value={logisticsVenueName}
                        onChange={(e) => setLogisticsVenueName(e.target.value)}
                        placeholder="Venue Name"
                        aria-label="Venue Name"
                        className="min-h-[44px] w-full rounded-xl border border-gray-200 px-3 text-xs text-[#53565A]"
                      />
                      <input
                        type="text"
                        value={logisticsVenueAddress}
                        onChange={(e) => setLogisticsVenueAddress(e.target.value)}
                        placeholder="Venue Address"
                        aria-label="Venue Address"
                        className="min-h-[44px] w-full rounded-xl border border-gray-200 px-3 text-xs text-[#53565A]"
                      />
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingLogistics(false)}
                          className="min-h-[44px] cursor-pointer rounded-xl border border-gray-200 px-3 text-xs font-semibold text-[#53565A]"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={handleSaveLogistics}
                          className="min-h-[44px] cursor-pointer rounded-xl bg-[#CB333B] px-4 text-xs font-semibold text-white"
                        >
                          Save Logistics
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Participating Couples Roster (Strict Privacy: ZERO payment/fee/sponsorship badges) */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="flex items-center gap-1.5 text-xs font-semibold text-[#53565A]">
                      <Users className="h-4 w-4 text-[#CB333B]" />
                      Participating Couples ({participatingCouples.length})
                    </p>
                    <button
                      type="button"
                      onClick={() => setShowAddCouple((v) => !v)}
                      className="inline-flex min-h-[44px] cursor-pointer items-center gap-1 rounded-xl border border-gray-200 bg-white px-3 text-xs font-semibold text-[#53565A] hover:border-[#CB333B]"
                    >
                      <UserPlus className="h-3.5 w-3.5 text-[#CB333B]" />
                      <span>Add Couple</span>
                    </button>
                  </div>

                  {showAddCouple && (
                    <form
                      onSubmit={handleAddParticipatingCouple}
                      className="space-y-2 rounded-xl border border-gray-200 bg-[#FAFAF8] p-3"
                    >
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <input
                          type="text"
                          required
                          value={newCouple.husbandName}
                          onChange={(e) =>
                            setNewCouple((p) => ({ ...p, husbandName: e.target.value }))
                          }
                          placeholder="Husband Full Name"
                          className="min-h-[44px] rounded-lg border border-gray-200 bg-white px-3 text-xs"
                        />
                        <input
                          type="text"
                          required
                          value={newCouple.wifeName}
                          onChange={(e) =>
                            setNewCouple((p) => ({ ...p, wifeName: e.target.value }))
                          }
                          placeholder="Wife Full Name"
                          className="min-h-[44px] rounded-lg border border-gray-200 bg-white px-3 text-xs"
                        />
                        <input
                          type="text"
                          value={newCouple.roomNumber}
                          onChange={(e) =>
                            setNewCouple((p) => ({ ...p, roomNumber: e.target.value }))
                          }
                          placeholder="Room # (optional)"
                          className="min-h-[44px] rounded-lg border border-gray-200 bg-white px-3 text-xs"
                        />
                        <input
                          type="text"
                          value={newCouple.dietaryRestrictions}
                          onChange={(e) =>
                            setNewCouple((p) => ({
                              ...p,
                              dietaryRestrictions: e.target.value,
                            }))
                          }
                          placeholder="Dietary / Mobility notes"
                          className="min-h-[44px] rounded-lg border border-gray-200 bg-white px-3 text-xs"
                        />
                      </div>
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setShowAddCouple(false)}
                          className="min-h-[44px] cursor-pointer rounded-lg border border-gray-200 bg-white px-3 text-xs font-semibold text-[#53565A]"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          className="inline-flex min-h-[44px] cursor-pointer items-center gap-1 rounded-lg bg-[#CB333B] px-3.5 text-xs font-semibold text-white"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          Save Participant
                        </button>
                      </div>
                    </form>
                  )}

                  {participatingCouples.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-gray-200 bg-[#FAFAF8] p-3.5 text-xs text-[#53565A]/75">
                      No participating couples listed for {assignedTitle} yet.
                    </p>
                  ) : (
                    <div className="max-h-[260px] divide-y divide-gray-100 overflow-y-auto rounded-xl border border-gray-200 bg-white">
                      {participatingCouples.map((c) => {
                        const nicknamePair = formatCoupleName(c.husbandNickname, c.wifeNickname);
                        const fullPair = formatCoupleName(c.husbandName, c.wifeName);
                        return (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => handleOpenCoupleDetail(c)}
                            className="flex min-h-[52px] w-full min-w-0 cursor-pointer items-center justify-between gap-3 px-3.5 py-2.5 text-left transition-colors hover:bg-[#FAFAF8]"
                          >
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-xs font-semibold text-[#1A1C1E]">
                                {nicknamePair || fullPair}
                              </p>
                              <p className="truncate text-[11px] font-montserrat-light text-[#53565A]/75">
                                {c.roomNumber ? `Room ${c.roomNumber}` : 'Room TBA'}
                                {c.dietaryRestrictions
                                  ? ` · ${c.dietaryRestrictions}`
                                  : ''}
                                {c.checkedIn ? ' · Checked In' : ''}
                              </p>
                            </div>
                            <div className="flex shrink-0 items-center gap-1.5">
                              {c.dietaryRestrictions && (
                                <Utensils
                                  className="h-3.5 w-3.5 text-[#D49A14]"
                                  aria-label="Dietary note"
                                />
                              )}
                              <ChevronRight className="h-4 w-4 text-[#53565A]/45" />
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </>
            ) : null}
          </div>
        )}
      </div>
    );

    if (bentoPanelMode) {
      return (
        <div className="min-w-0">
          {selectedCouple && coupleDetailView ? coupleDetailView : workspaceBody}
        </div>
      );
    }

    return (
      <AdaptiveWidgetCard
        title={pt.headline}
        category="Presenting Team"
        subtitle={pt.encouragementCopy}
        icon={<HeartHandshake className="h-5 w-5" />}
        iconContainerClass="bg-[#CB333B]/10 text-[#CB333B]"
        accent="red"
        metrics={[
          pt.bookedPill
            ? {
                value: pt.nextBooked?.shortDateLabel ?? 'Booked',
                label: pt.nextBooked?.roleLabel ?? 'Upcoming Weekend',
                tone: 'emerald',
              }
            : {
                value: pt.lastServed ? pt.lastServed.roleLabel : pt.defaultRoleLabel,
                label: pt.lastServed ? 'Last Given' : pt.isClergy && !pt.hasWrittenTalks ? 'Write Talks' : 'Ready to Book',
                tone: 'red',
              },
        ]}
        modalMaxWidthClass="sm:max-w-2xl"
        inlineClassName="min-w-0 rounded-2xl bg-transparent p-0"
        detailView={
          selectedCouple && coupleDetailView ? (
            coupleDetailView
          ) : undefined
        }
        detailTitle={
          selectedCouple
            ? formatCoupleName(
                selectedCouple.husbandNickname || selectedCouple.husbandName,
                selectedCouple.wifeNickname || selectedCouple.wifeName
              )
            : undefined
        }
        backLabel="Back to List"
        onBackToList={() => setSelectedCoupleId(null)}
        onOpenChange={(open) => {
          if (!open) setSelectedCoupleId(null);
        }}
      >
        <div className="min-w-0 p-1 sm:p-2">{workspaceBody}</div>
      </AdaptiveWidgetCard>
    );
  }

  // =========================================================================
  // TIER B: ENCOUNTERED COUPLE — DISCERNED (PRE-TEAM IN FORMATION)
  // =========================================================================
  if (context.tier === 'discerned_pre_team') {
    const pre = context.preTeam;

    const preTeamBody = (
      <div className="space-y-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#00A3AD]">
              <Sparkles className="h-3.5 w-3.5 shrink-0" />
              Pre-Team Formation Journey
            </span>
            <span className="rounded-full border border-[#00A3AD]/35 bg-[#00A3AD]/10 px-3 py-1 text-xs font-semibold text-[#007a82]">
              Current Step: {pre.currentStepLabel}
            </span>
          </div>
          <h2 className="font-heading text-lg font-medium lowercase text-[#53565A] break-words">
            pre-team formation
          </h2>
          <p className="text-sm font-montserrat-light leading-relaxed text-[#53565A] break-words">
            {pre.encouragementCopy}
          </p>
        </div>

        {/* 5-Milestone Horizontal / Wrapping Stepper: Marriage · 10/10 · KO1 · KO2 · Deeper Weekend */}
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
          {pre.milestones.map((m) => (
            <div
              key={m.key}
              className={`rounded-xl border p-2.5 text-left ${
                m.completed
                  ? 'border-emerald-200 bg-emerald-50/70'
                  : 'border-gray-200 bg-[#FAFAF8]'
              }`}
            >
              <div className="flex items-center gap-1.5">
                {m.completed ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                ) : (
                  <Circle className="h-4 w-4 shrink-0 text-[#53565A]/40" />
                )}
                <span className="truncate text-xs font-semibold text-[#53565A]">
                  {m.label}
                </span>
              </div>
              {m.detail && (
                <p className="mt-1 text-[11px] font-montserrat-light leading-snug text-[#53565A]/80 break-words">
                  {m.detail}
                </p>
              )}
            </div>
          ))}
        </div>

        {/* Assigned Workshopper & Talk-Writing Readiness */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-gray-200 bg-[#FAFAF8] p-3.5 space-y-1">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#53565A]/70">
              Assigned Workshopper
            </p>
            <p className="text-sm font-semibold text-[#53565A] break-words">
              {pre.assignedWorkshopper || 'To be paired by Pillar 2'}
            </p>
            <p className="text-xs font-montserrat-light text-[#53565A]/80">
              {pre.readinessSummary}
            </p>
          </div>

          <div className="rounded-xl border border-gray-200 bg-[#FAFAF8] p-3.5 space-y-1">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#53565A]/70">
              Talk-Writing Readiness
            </p>
            <p className="text-sm font-semibold text-[#53565A] break-words">
              {pre.talkSetLabel || 'Preparing for Deeper Weekend'}
            </p>
            <p className="text-xs font-montserrat-light text-[#53565A]/80 tabular-nums">
              {pre.talksCompletedCount > 0
                ? `${pre.talksCompletedCount} talks drafted & reviewed`
                : 'AO 2019 outlines unlock after Deeper Weekend'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <Link
            href="/library"
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#00A3AD] px-4 text-xs font-semibold text-white hover:bg-[#00868e]"
          >
            <BookOpen className="h-4 w-4 shrink-0" />
            <span>Outlines &amp; Library</span>
          </Link>
          <Link
            href="/community"
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-4 text-xs font-semibold text-[#53565A] hover:border-[#CB333B]"
          >
            <Heart className="h-4 w-4 shrink-0 text-[#CB333B]" />
            <span>Love Circle Community</span>
          </Link>
        </div>
      </div>
    );

    if (bentoPanelMode) {
      return <div className="min-w-0">{preTeamBody}</div>;
    }

    return (
      <AdaptiveWidgetCard
        title="pre-team formation"
        category="Discerned Pre-Team"
        subtitle={pre.encouragementCopy}
        icon={<Compass className="h-5 w-5" />}
        iconContainerClass="bg-[#00A3AD]/10 text-[#007a82]"
        accent="teal"
        metrics={[
          {
            value: pre.currentStepLabel,
            label: 'Current Step',
            tone: 'teal',
          },
        ]}
        modalMaxWidthClass="sm:max-w-2xl"
        inlineClassName="min-w-0 rounded-2xl bg-transparent p-0"
      >
        <div className="min-w-0 p-1 sm:p-2">{preTeamBody}</div>
      </AdaptiveWidgetCard>
    );
  }

  // =========================================================================
  // TIER C: ENCOUNTERED COUPLE — NOT DISCERNED (ENCOUNTERED MEMBER)
  // =========================================================================
  const enc = context.encountered;
  const activeCircle =
    enc.loveCircle ??
    (joinedCircleId ? loveCircles.find((lc) => lc.id === joinedCircleId) ?? null : null);

  const encounteredBody = (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#CB333B]">
            <Heart className="h-3.5 w-3.5 shrink-0" />
            Love Circle &amp; 90-Day Journey
          </span>
          {activeCircle && (
            <span className="rounded-full border border-[#F0B323]/60 bg-[#FFFDF2] px-3 py-1 text-xs font-semibold text-[#8C6400]">
              {activeCircle.name}
            </span>
          )}
        </div>
        <h2 className="font-heading text-lg font-medium lowercase text-[#53565A] break-words">
          continuing your journey
        </h2>
        <p className="text-sm font-montserrat-light leading-relaxed text-[#53565A] break-words">
          {enc.encouragementCopy}
        </p>
      </div>

      {activeCircle ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-gray-200 bg-[#FAFAF8] p-3.5 space-y-1">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#53565A]/70">
              Your Love Circle
            </p>
            <p className="text-sm font-semibold text-[#53565A] break-words">
              {activeCircle.name}
            </p>
            <p className="flex items-center gap-1 text-xs font-montserrat-light text-[#53565A]/80">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-[#00A3AD]" />
              <span className="break-words">{activeCircle.parishCluster}</span>
            </p>
            <p className="text-xs text-[#53565A]/80">
              Host Couple:{' '}
              <strong className="font-semibold text-[#1A1C1E]">
                {formatCoupleName(activeCircle.leaderCouple)}
              </strong>
            </p>
          </div>

          <div className="rounded-xl border border-gray-200 bg-[#FAFAF8] p-3.5 space-y-1">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#53565A]/70">
              Current LCDJ Topic &amp; Next Gathering
            </p>
            <p className="text-sm font-semibold text-[#53565A] break-words">
              {activeCircle.currentLcdjTopic || 'Living in Love Dialogue'}
            </p>
            <p className="text-xs font-montserrat-light text-[#53565A]/80">
              {activeCircle.nextGatheringDate
                ? formatReadableDate(activeCircle.nextGatheringDate)
                : activeCircle.meetingCadence}
            </p>
          </div>
        </div>
      ) : (
        <div className="space-y-2.5 rounded-xl border border-gray-200 bg-[#FAFAF8] p-3.5">
          <p className="text-xs font-semibold text-[#53565A]">
            Join a Love Circle Near Your Parish
          </p>
          <div className="space-y-2">
            {loveCircles.slice(0, 3).map((lc) => (
              <div
                key={lc.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-gray-200 bg-white px-3 py-2"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-[#53565A]">{lc.name}</p>
                  <p className="truncate text-[11px] font-montserrat-light text-[#53565A]/75">
                    {lc.parishCluster} · {lc.meetingCadence}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setJoinedCircleId(lc.id)}
                  className="inline-flex min-h-[44px] cursor-pointer items-center rounded-lg bg-[#00A3AD] px-3 text-xs font-semibold text-white hover:bg-[#00868e]"
                >
                  Connect
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2 pt-1">
        <Link
          href="/community"
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#CB333B] px-4 text-xs font-semibold text-white hover:bg-[#a82830]"
        >
          <Heart className="h-4 w-4 shrink-0" />
          <span>Open Love Circles</span>
        </Link>
        <Link
          href="/dialogue"
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-4 text-xs font-semibold text-[#53565A] hover:border-[#00A3AD]"
        >
          <Sparkles className="h-4 w-4 shrink-0 text-[#00A3AD]" />
          <span>90-Day Dialogue Journey</span>
        </Link>
      </div>
    </div>
  );

  if (bentoPanelMode) {
    return <div className="min-w-0">{encounteredBody}</div>;
  }

  return (
    <AdaptiveWidgetCard
      title="love circle & 90-day journey"
      category="Encountered Member"
      subtitle={enc.encouragementCopy}
      icon={<Heart className="h-5 w-5" />}
      iconContainerClass="bg-[#CB333B]/10 text-[#CB333B]"
      accent="gold"
      metrics={[
        {
          value: activeCircle ? activeCircle.name : 'Join a Circle',
          label: activeCircle ? 'Your Love Circle' : 'Community Continuity',
          tone: 'gold',
        },
      ]}
      modalMaxWidthClass="sm:max-w-2xl"
      inlineClassName="min-w-0 rounded-2xl bg-transparent p-0"
    >
      <div className="min-w-0 p-1 sm:p-2">{encounteredBody}</div>
    </AdaptiveWidgetCard>
  );
}
