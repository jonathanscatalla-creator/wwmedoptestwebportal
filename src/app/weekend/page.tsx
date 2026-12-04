'use client';

import Link from 'next/link';
import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import {
  ArrowRight,
  BookOpen,
  Camera,
  CheckCircle2,
  Circle,
  ClipboardCheck,
  Clock,
  Compass,
  Download,
  Filter,
  GraduationCap,
  Heart,
  Hotel,
  Plus,
  Search,
  Send,
  Sparkles,
  Upload,
  Users,
  X,
} from 'lucide-react';
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Select,
} from '@/components/ui/primitives';
import { EntityTagButton } from '@/components/ui/EntityTagButton';
import {
  UniversalCardModal,
  useUrlModalState,
} from '@/components/ui/UniversalCardModal';
import { MASKED_VALUE, useEntityPermissions } from '@/hooks/useEntityPermissions';
import { useCommunioStore } from '@/store/useCommunioStore';
import { usePermissions } from '@/hooks/usePermissions';
import { PermissionGate, ReadOnlyBadge } from '@/components/auth/PermissionGate';
import { InviteCoupleReligiousButton } from '@/components/weekend/InviteCoupleReligiousButton';
import { AddToCalendarButton } from '@/components/calendar/AddToCalendarButton';
import {
  AddPastWeekendModal,
  AddPastWeekendTriggerButton,
} from '@/components/weekend/AddPastWeekendModal';
import { SundayProgramCard } from '@/components/weekend/SundayProgramCard';
import { WeekendSheetManager } from '@/components/weekend/WeekendSheetManager';
import { WeekendDetailModal } from '@/components/weekend/WeekendDetailModal';
import { RosterNameAutocomplete } from '@/components/weekend/RosterNameAutocomplete';
import { EventPhotoGallery } from '@/components/photos/EventPhotoGallery';
import { VirtualTechConsole } from '@/components/weekend/VirtualTechConsole';
import { PrayerVigilAndOfferingCard } from '@/components/weekend/PrayerVigilAndOfferingCard';
import { WEEKEND_MODE_META, resolveWeekendMode } from '@/lib/weekend-modes';
import {
  cn,
  downloadCSV,
  formatPHP,
  formatWeekendName,
  formatWeekendTitleName,
  fuzzyMatch,
  getDaysUntilWeekend,
} from '@/lib/utils';
import type {
  CandidatePipelineStage,
  RegFeeStatus,
  ScheduleStatus,
  TeamRoleType,
  WeekendMode,
} from '@/types/communio';

const TEAM_ROLE_LABELS: Record<TeamRoleType, { label: string; group: 'Presenting Team' | 'Auxiliary Service Team' }> = {
  set_1: { label: '1st Set Couple', group: 'Presenting Team' },
  set_2: { label: '2nd Set Couple', group: 'Presenting Team' },
  set_3_mentor: { label: '3rd Set Couple (Mentor)', group: 'Presenting Team' },
  presenting_priest: { label: 'Presenting Team Priest', group: 'Presenting Team' },
  coordinators: { label: 'Coordinating Couple (CC)', group: 'Auxiliary Service Team' },
  bell_ringer: { label: 'Bell Ringers', group: 'Auxiliary Service Team' },
  sacristan: { label: 'Supplies / Sacristan Couple', group: 'Auxiliary Service Team' },
  registration_team: { label: 'Registration Team', group: 'Auxiliary Service Team' },
};

const PIPELINE_STAGES: { key: CandidatePipelineStage; label: string }[] = [
  { key: 'inquired', label: '1. Inquired' },
  { key: 'invited_sponsor', label: '2. Sponsor Assigned' },
  { key: 'confirmed', label: '3. Confirmed' },
  { key: 'deposit_paid', label: '4. Deposit Paid' },
  { key: 'room_assigned', label: '5. Room Assigned' },
  { key: 'ready', label: '6. Ready for Weekend' },
];

export default function WeekendLifecyclePage() {
  const { canEdit: checkEdit } = usePermissions();
  const canEdit = checkEdit('weekends');

  const weekends = useCommunioStore((s) => s.weekends);
  const activeWeekendId = useCommunioStore((s) => s.activeWeekendId);
  const setActiveWeekendId = useCommunioStore((s) => s.setActiveWeekendId);
  const updateWeekendClassPhoto = useCommunioStore((s) => s.updateWeekendClassPhoto);
  const updateWeekendStatus = useCommunioStore((s) => s.updateWeekendStatus);
  const updateWeekendModeConfig = useCommunioStore((s) => s.updateWeekendModeConfig);
  const classPhotoInputRef = useRef<HTMLInputElement | null>(null);
  const candidates = useCommunioStore((s) => s.candidates);
  const addCandidate = useCommunioStore((s) => s.addCandidate);
  const updateCandidatePayment = useCommunioStore((s) => s.updateCandidatePayment);
  const toggleCandidatePalanca = useCommunioStore((s) => s.toggleCandidatePalanca);
  const updateCandidateRoom = useCommunioStore((s) => s.updateCandidateRoom);
  const updateCandidatePipelineStage = useCommunioStore((s) => s.updateCandidatePipelineStage);
  const updateCandidateMinorDetails = useCommunioStore((s) => s.updateCandidateMinorDetails);
  const candidatePrayerMatches = useCommunioStore((s) => s.candidatePrayerMatches);
  const upsertCandidatePrayerMatch = useCommunioStore((s) => s.upsertCandidatePrayerMatch);
  const toggleCandidateCheckIn = useCommunioStore((s) => s.toggleCandidateCheckIn);
  const graduateCandidateToDirectory = useCommunioStore((s) => s.graduateCandidateToDirectory);

  const weekendTeams = useCommunioStore((s) => s.weekendTeams);
  const updateTeamAssignment = useCommunioStore((s) => s.updateTeamAssignment);

  const scheduleItems = useCommunioStore((s) => s.scheduleItems);
  const updateScheduleStatus = useCommunioStore((s) => s.updateScheduleStatus);
  const shiftScheduleTimes = useCommunioStore((s) => s.shiftScheduleTimes);

  const prayerVigilSlots = useCommunioStore((s) => s.prayerVigilSlots);
  const assignPrayerVigilSlot = useCommunioStore((s) => s.assignPrayerVigilSlot);
  const dispatchVigilReminder = useCommunioStore((s) => s.dispatchVigilReminder);

  const liturgyChecklist = useCommunioStore((s) => s.liturgyChecklist);
  const toggleLiturgyChecklist = useCommunioStore((s) => s.toggleLiturgyChecklist);
  const preWeekendTasks = useCommunioStore((s) => s.preWeekendTasks);
  const updatePreWeekendTaskStatus = useCommunioStore((s) => s.updatePreWeekendTaskStatus);
  const [showAddPastWeekend, setShowAddPastWeekend] = useState(false);

  const salubongTasks = useCommunioStore((s) => s.salubongTasks);
  const toggleSalubongTask = useCommunioStore((s) => s.toggleSalubongTask);

  const loveCircles = useCommunioStore((s) => s.loveCircles);
  const communityProfiles = useCommunioStore((s) => s.communityProfiles);

  // Top-level 3-Phase Lifecycle State
  const [phase, setPhase] = useState<'pre' | 'onsite' | 'post'>('pre');
  const [preSubTab, setPreSubTab] = useState<'pipeline' | 'teams' | 'vigil'>('pipeline');
  const [onsiteSubTab, setOnsiteSubTab] = useState<'runsheet' | 'checkin' | 'liturgy'>('runsheet');

  const [dayFilter, setDayFilter] = useState<1 | 2 | 3>(2);
  const [feeFilter, setFeeFilter] = useState<'all' | RegFeeStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddCandidate, setShowAddCandidate] = useState(false);
  const [rippleNote, setRippleNote] = useState<string | null>(null);
  const [gradCircleMap, setGradCircleMap] = useState<Record<string, string>>({});

  // Past Weekends Finder (Fuzzy Search + Criteria Filters)
  const [weekendSearch, setWeekendSearch] = useState('');
  const [weekendStatusFilter, setWeekendStatusFilter] = useState<'all' | 'active' | 'completed' | 'planning'>('completed');
  const [weekendTeamFilter, setWeekendTeamFilter] = useState<string>('all');
  const [weekendPriestFilter, setWeekendPriestFilter] = useState<string>('all');
  const [weekendVenueFilter, setWeekendVenueFilter] = useState<string>('all');
  const [weekendModeFilter, setWeekendModeFilter] = useState<'all' | WeekendMode>('all');
  const [weekendYearFilter, setWeekendYearFilter] = useState<string>('all');
  const [visibleWeekendCount, setVisibleWeekendCount] = useState(6);
  const [detailWeekendId, setDetailWeekendId] = useUrlModalState('weekend');
  const [activeCandidateId, setActiveCandidateId] = useUrlModalState('candidate');
  const [editingCandidate, setEditingCandidate] = useState(false);
  const [candDraft, setCandDraft] = useState({
    contactNumber: '',
    dietaryRestrictions: '',
    medicalMobilityNotes: '',
    roomNumber: '',
    sponsorCouple: '',
    prayerCouple: '',
    pipelineStage: 'inquired' as CandidatePipelineStage,
  });
  const [tasksModalOpen, setTasksModalOpen] = useState(false);
  const candidatePerms = useEntityPermissions('candidate');

  useEffect(() => {
    setVisibleWeekendCount(6);
  }, [
    weekendSearch,
    weekendStatusFilter,
    weekendTeamFilter,
    weekendPriestFilter,
    weekendVenueFilter,
    weekendModeFilter,
    weekendYearFilter,
  ]);

  const presentingTeamOptions = useMemo(() => {
    const names = new Set<string>();
    weekendTeams
      .filter((t) => t.roleType === 'set_1' || t.roleType === 'set_2' || t.roleType === 'set_3_mentor')
      .forEach((t) => {
        if (t.coupleOrPriestName.trim()) names.add(t.coupleOrPriestName.trim());
      });
    return Array.from(names).sort();
  }, [weekendTeams]);

  const presentingPriestOptions = useMemo(() => {
    const names = new Set<string>();
    weekendTeams
      .filter((t) => t.roleType === 'presenting_priest')
      .forEach((t) => {
        if (t.coupleOrPriestName.trim()) names.add(t.coupleOrPriestName.trim());
      });
    return Array.from(names).sort();
  }, [weekendTeams]);

  const venueOptions = useMemo(() => {
    const venues = new Set<string>();
    weekends.forEach((w) => {
      if (w.venueName.trim()) venues.add(w.venueName.trim());
    });
    return Array.from(venues).sort();
  }, [weekends]);

  const yearOptions = useMemo(() => {
    const years = new Set<string>();
    weekends.forEach((w) => {
      const y = w.startDate.slice(0, 4);
      if (/^\d{4}$/.test(y)) years.add(y);
    });
    return Array.from(years).sort((a, b) => b.localeCompare(a));
  }, [weekends]);

  const hasActiveWeekendFilter =
    Boolean(weekendSearch.trim()) ||
    weekendStatusFilter !== 'completed' ||
    weekendTeamFilter !== 'all' ||
    weekendPriestFilter !== 'all' ||
    weekendVenueFilter !== 'all' ||
    weekendModeFilter !== 'all' ||
    weekendYearFilter !== 'all';

  const matchedWeekends = useMemo(() => {
    const FULL_MONTHS = [
      'January',
      'February',
      'March',
      'April',
      'May',
      'June',
      'July',
      'August',
      'September',
      'October',
      'November',
      'December',
    ];

    return weekends
      .map((w) => {
        const wMode = resolveWeekendMode(w);
        const wModeMeta = WEEKEND_MODE_META[wMode];
        const wTeams = weekendTeams.filter((t) => t.weekendId === w.id);
        const wPresentingCouples = wTeams.filter(
          (t) => t.roleType === 'set_1' || t.roleType === 'set_2' || t.roleType === 'set_3_mentor'
        );
        const wAuxiliaryTeams = wTeams.filter(
          (t) =>
            t.roleType !== 'set_1' &&
            t.roleType !== 'set_2' &&
            t.roleType !== 'set_3_mentor' &&
            t.roleType !== 'presenting_priest'
        );
        const wPriest = wTeams.find((t) => t.roleType === 'presenting_priest');
        const wCandidates = candidates.filter((c) => c.weekendId === w.id);
        const wProfiles = communityProfiles.filter(
          (p) => p.batchNumber !== undefined && p.batchNumber === w.batchNumber
        );
        const startYear = w.startDate.slice(0, 4);
        const monthIdx = Math.max(0, Math.min(11, Number(w.startDate.slice(5, 7)) - 1));
        const fullMonthYear = `${FULL_MONTHS[monthIdx]} ${startYear}`;

        if (weekendStatusFilter !== 'all' && w.status !== weekendStatusFilter) {
          return null;
        }
        if (
          weekendTeamFilter !== 'all' &&
          !wPresentingCouples.some((t) => t.coupleOrPriestName === weekendTeamFilter)
        ) {
          return null;
        }
        if (
          weekendPriestFilter !== 'all' &&
          wPriest?.coupleOrPriestName !== weekendPriestFilter
        ) {
          return null;
        }
        if (weekendVenueFilter !== 'all' && w.venueName.trim() !== weekendVenueFilter) {
          return null;
        }
        if (weekendModeFilter !== 'all' && wMode !== weekendModeFilter) {
          return null;
        }
        if (weekendYearFilter !== 'all' && startYear !== weekendYearFilter) {
          return null;
        }

        const q = weekendSearch.trim();
        const matchReasons: string[] = [];

        if (q) {
          const metaText = `${formatWeekendName(w.startDate)} ${formatWeekendTitleName(w.startDate)} ${fullMonthYear} ${w.venueName} ${w.venueAddress ?? ''} ${w.startDate} ${w.endDate} ${wModeMeta.label} ${wModeMeta.badgeLabel} ${w.theme ?? ''}`;
          const metaHit = fuzzyMatch(metaText, q);
          const venueHit = fuzzyMatch(`${w.venueName} ${w.venueAddress ?? ''}`, q);
          const modeHit = fuzzyMatch(`${wModeMeta.label} ${wModeMeta.badgeLabel}`, q);

          const matchedCandidates = wCandidates.filter((c) =>
            fuzzyMatch(
              `${c.husbandNickname} ${c.wifeNickname} ${c.husbandName} ${c.wifeName} ${c.sponsorCouple} ${c.homeParish}`,
              q
            )
          );
          const matchedProfiles = wProfiles.filter((p) =>
            fuzzyMatch(
              `${p.displayName} ${p.husbandFirstName ?? ''} ${p.husbandLastName ?? ''} ${p.wifeFirstName ?? ''} ${p.wifeLastName ?? ''} ${p.clergyFullName ?? ''} ${p.homeParish}`,
              q
            )
          );
          const matchedTeams = wPresentingCouples.filter((t) =>
            fuzzyMatch(t.coupleOrPriestName, q)
          );
          const matchedAux = wAuxiliaryTeams.filter((t) =>
            fuzzyMatch(t.coupleOrPriestName, q)
          );
          const priestHit = wPriest ? fuzzyMatch(wPriest.coupleOrPriestName, q) : false;

          if (
            !metaHit &&
            matchedCandidates.length === 0 &&
            matchedProfiles.length === 0 &&
            matchedTeams.length === 0 &&
            matchedAux.length === 0 &&
            !priestHit
          ) {
            return null;
          }

          if (priestHit && wPriest) {
            matchReasons.push(`Priest: ${wPriest.coupleOrPriestName}`);
          }
          matchedTeams.forEach((t) => {
            matchReasons.push(`Presenting Couple: ${t.coupleOrPriestName}`);
          });
          matchedAux.slice(0, 1).forEach((t) => {
            matchReasons.push(`Service Team: ${t.coupleOrPriestName}`);
          });
          matchedCandidates.slice(0, 2).forEach((c) => {
            matchReasons.push(`Participant: ${c.husbandNickname}❤️${c.wifeNickname}`);
          });
          matchedProfiles.slice(0, 2).forEach((p) => {
            matchReasons.push(`Participant: ${p.displayName}`);
          });
          if (venueHit) {
            matchReasons.push(`Venue: ${w.venueName}`);
          }
          if (modeHit) {
            matchReasons.push(`Mode: ${wModeMeta.badgeLabel}`);
          }
          if (matchReasons.length === 0 && metaHit) {
            matchReasons.push(`Weekend: ${formatWeekendName(w.startDate)}`);
          }
        }

        return {
          weekend: w,
          modeMeta: wModeMeta,
          priestName: wPriest?.coupleOrPriestName ?? 'TBA',
          presentingCouples: wPresentingCouples.map((t) => t.coupleOrPriestName),
          participantsCount: wCandidates.length + wProfiles.length,
          matchReasons,
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null)
      .sort((a, b) => b.weekend.startDate.localeCompare(a.weekend.startDate));
  }, [
    weekends,
    weekendTeams,
    candidates,
    communityProfiles,
    weekendSearch,
    weekendStatusFilter,
    weekendTeamFilter,
    weekendPriestFilter,
    weekendVenueFilter,
    weekendModeFilter,
    weekendYearFilter,
  ]);

  // Add Candidate Form State
  const [newCand, setNewCand] = useState({
    husbandName: '',
    husbandNickname: '',
    wifeName: '',
    wifeNickname: '',
    contactNumber: '',
    homeParish: "St. Andrew's Cathedral, Parañaque",
    weddingAnniversary: '2016-06-15',
    dietaryRestrictions: 'None',
    medicalMobilityNotes: 'None',
    roomNumber: '208',
    sponsorCouple: 'Jonathan❤️Eden Catalla',
    regFeeStatus: 'pending' as RegFeeStatus,
    amountPaid: 0,
  });

  // Vigil inline assignment state
  const [editingVigilId, setEditingVigilId] = useState<string | null>(null);
  const [vigilCoupleInput, setVigilCoupleInput] = useState('');
  const [vigilCircleInput, setVigilCircleInput] = useState('');

  const activeWeekend = weekends.find((w) => w.id === activeWeekendId) ?? weekends[0];
  const activeWeekendName = formatWeekendName(activeWeekend.startDate);
  const activeMode = resolveWeekendMode(activeWeekend);
  const modeMeta = WEEKEND_MODE_META[activeMode];
  const batchCandidates = candidates.filter((c) => c.weekendId === activeWeekend.id);
  const filteredCandidates = batchCandidates.filter((c) => {
    const matchesFee = feeFilter === 'all' || c.regFeeStatus === feeFilter;
    const q = searchQuery.toLowerCase().trim();
    const matchesSearch =
      !q ||
      `${c.husbandName} ${c.wifeName} ${c.husbandNickname} ${c.wifeNickname} ${c.homeParish} ${c.roomNumber} ${c.sponsorCouple}`
        .toLowerCase()
        .includes(q);
    return matchesFee && matchesSearch;
  });

  const batchSchedule = scheduleItems
    .filter((s) => s.weekendId === activeWeekend.id && s.dayNumber === dayFilter)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const batchVigil = prayerVigilSlots.filter((v) => v.weekendId === activeWeekend.id);
  const batchLiturgy = liturgyChecklist.filter((l) => l.weekendId === activeWeekend.id);
  const batchSalubong = salubongTasks.filter((s) => s.weekendId === activeWeekend.id);

  function handleExportNametagsCSV() {
    downloadCSV(
      `${activeWeekendName.replace(/[^A-Z0-9]+/g, '_')}_Nametags.csv`,
      ['Room', 'Husband Nickname', 'Wife Nickname', 'Full Names', 'Home Parish', 'Sponsoring Couple'],
      batchCandidates.map((c) => [
        c.roomNumber,
        c.husbandNickname,
        c.wifeNickname,
        `${c.husbandName}❤️${c.wifeName}`,
        c.homeParish,
        c.sponsorCouple,
      ])
    );
  }

  function handleExportRoomingCSV() {
    downloadCSV(
      `${activeWeekendName.replace(/[^A-Z0-9]+/g, '_')}_Hotel_Rooming_List.csv`,
      ['Room #', 'Couple Full Names', 'Dietary Restrictions', 'Medical / Mobility Notes', 'Check-In Status'],
      batchCandidates.map((c) => [
        c.roomNumber,
        `${c.husbandName}❤️${c.wifeName}`,
        c.dietaryRestrictions,
        c.medicalMobilityNotes,
        c.checkedIn ? 'CHECKED IN' : 'EXPECTED',
      ])
    );
  }

  function handleCreateCandidate(e: React.FormEvent) {
    e.preventDefault();
    if (!newCand.husbandName.trim() || !newCand.wifeName.trim()) return;
    addCandidate({
      weekendId: activeWeekend.id,
      ...newCand,
      husbandNickname: newCand.husbandNickname || newCand.husbandName.split(' ')[0],
      wifeNickname: newCand.wifeNickname || newCand.wifeName.split(' ')[0],
      palancaReceived: false,
      pipelineStage: 'invited_sponsor',
      loveLetterCount: 0,
      checkedIn: false,
      nametagIssued: false,
      roomKeyIssued: false,
    });
    setShowAddCandidate(false);
    setNewCand({
      husbandName: '',
      husbandNickname: '',
      wifeName: '',
      wifeNickname: '',
      contactNumber: '',
      homeParish: "St. Andrew's Cathedral, Parañaque",
      weddingAnniversary: '2016-06-15',
      dietaryRestrictions: 'None',
      medicalMobilityNotes: 'None',
      roomNumber: '209',
      sponsorCouple: 'Jonathan❤️Eden Catalla',
      regFeeStatus: 'pending',
      amountPaid: 0,
    });
  }

  function handleRippleShift(delta: number) {
    shiftScheduleTimes(activeWeekend.id, dayFilter, delta);
    setRippleNote(
      `Shifted all remaining Day ${dayFilter} sessions by +${delta} minutes with automatic ripple recalculation.`
    );
    setTimeout(() => setRippleNote(null), 4500);
  }

  const weekendTasks = useMemo(() => {
    const urgencyRank: Record<string, number> = {
      overdue: 0,
      critical: 1,
      warning: 2,
      on_track: 3,
    };
    return preWeekendTasks
      .filter((t) => t.weekendId === activeWeekend.id)
      .sort((a, b) => {
        const doneDiff = (a.status === 'completed' ? 1 : 0) - (b.status === 'completed' ? 1 : 0);
        if (doneDiff !== 0) return doneDiff;
        const urgDiff = (urgencyRank[a.urgency] ?? 3) - (urgencyRank[b.urgency] ?? 3);
        if (urgDiff !== 0) return urgDiff;
        return b.targetTMinusDays - a.targetTMinusDays;
      });
  }, [preWeekendTasks, activeWeekend.id]);

  const completedWeekendTasksCount = weekendTasks.filter((t) => t.status === 'completed').length;
  const openWeekendTasksCount = weekendTasks.length - completedWeekendTasksCount;
  const topPriorityTasks = weekendTasks.slice(0, 6);
  const activeDaysUntil = getDaysUntilWeekend(activeWeekend.startDate);
  const activeTitleName = formatWeekendTitleName(activeWeekend.startDate);

  return (
    <div className="space-y-5">
      {/* Structured 2-Tier Pillar 1 Header */}
      <Card className="rounded-2xl border border-gray-200/80 bg-white p-4 sm:p-5 shadow-2xs space-y-4">
        {/* Tier 1: Title, Status Badges, Weekend Switcher & Primary CTA */}
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-heading text-xl font-semibold tracking-tight text-[#53565A] sm:text-2xl">
                Pillar 1: {activeTitleName} Weekend
              </h1>
              <EntityTagButton
                variant={modeMeta.isVirtual ? 'teal' : 'red'}
                target={{
                  kind: 'weekend',
                  weekendId: activeWeekend.id,
                  weekendDate: activeWeekend.startDate,
                  batchNumber: activeWeekend.batchNumber,
                }}
              >
                {modeMeta.badgeLabel}
              </EntityTagButton>
              <ReadOnlyBadge module="weekends" />
              {activeWeekend.status !== 'completed' && (
                <EntityTagButton
                  variant="yellow"
                  icon={<Clock className="h-3 w-3 text-[#CB333B]" />}
                  target={{
                    kind: 'weekend',
                    weekendId: activeWeekend.id,
                    weekendDate: activeWeekend.startDate,
                    batchNumber: activeWeekend.batchNumber,
                  }}
                >
                  {activeDaysUntil} {activeDaysUntil === 1 ? 'day' : 'days'} to go
                </EntityTagButton>
              )}
            </div>
            <p className="text-xs text-[#53565A]/80 sm:text-sm">
              {modeMeta.isVirtual
                ? `Virtual Video Conference • ${activeWeekend.startDate} to ${activeWeekend.endDate}`
                : `${activeWeekend.venueName} • ${activeWeekend.startDate} to ${activeWeekend.endDate}`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Select
              aria-label="Select Weekend"
              value={activeWeekend.id}
              onChange={(e) => setActiveWeekendId(e.target.value)}
              className="h-10 w-full sm:w-auto min-w-[215px] py-0 text-xs font-semibold"
            >
              {[...weekends]
                .sort((a, b) => (b.startDate || '').localeCompare(a.startDate || ''))
                .map((w) => (
                  <option key={w.id} value={w.id}>
                    {formatWeekendName(w.startDate)} ({w.status.toUpperCase()})
                  </option>
                ))}
            </Select>
            <Link
              href={`/weekend/${activeWeekend.id}/staging`}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-[#53565A] px-4 text-xs font-semibold text-white shadow-xs hover:bg-slate-700 transition-colors whitespace-nowrap"
            >
              <Compass className="h-3.5 w-3.5 text-[#F0B323]" />
              60-Day Preparation
            </Link>
            <Link
              href={`/weekends/${activeWeekend.id}/pre-weekend`}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-[#CB333B] px-4 text-xs font-semibold text-white shadow-xs hover:bg-[#B02A31] transition-colors whitespace-nowrap"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#F0B323]" />
              Full 7-Track Prep
            </Link>
          </div>
        </div>

        {/* Tier 2: Aligned Controls Toolbar */}
        <div className="flex flex-col gap-2.5 border-t border-gray-100 pt-3.5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <PermissionGate module="weekends">
              <Select
                aria-label="Weekend Conducted Mode"
                value={activeMode}
                onChange={(e) =>
                  updateWeekendModeConfig(activeWeekend.id, {
                    mode: e.target.value as WeekendMode,
                  })
                }
                className="h-9 min-h-[36px] w-auto min-w-[195px] py-0 text-xs font-medium"
              >
                {(Object.keys(WEEKEND_MODE_META) as WeekendMode[]).map((m) => (
                  <option key={m} value={m}>
                    {WEEKEND_MODE_META[m].badgeLabel}
                  </option>
                ))}
              </Select>
              <Link
                href="/weekend-scheduler"
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#00A3AD] bg-[#00A3AD]/10 px-3.5 text-xs font-semibold text-[#006b73] hover:bg-[#00A3AD]/20 transition-colors whitespace-nowrap"
              >
                Weekend Scheduler
              </Link>
              <Link
                href="/weekend/new"
                className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#00A3AD] px-3.5 text-xs font-semibold text-white shadow-xs hover:bg-[#00868F] transition-colors whitespace-nowrap"
              >
                <Plus className="h-3.5 w-3.5" />
                New Weekend
              </Link>
              <AddPastWeekendTriggerButton onClick={() => setShowAddPastWeekend(true)} />
            </PermissionGate>
          </div>

          {activeWeekend.status !== 'completed' && (
            <div className="flex flex-wrap items-center gap-2">
              <AddToCalendarButton
                variant="compact"
                event={{
                  id: activeWeekend.id,
                  title: `${activeTitleName} Weekend`,
                  startDatetime: activeWeekend.startDate,
                  endDatetime: activeWeekend.endDate,
                  venueName: activeWeekend.venueName,
                  venueAddress: activeWeekend.venueAddress,
                  description: `${activeTitleName} Weekend (${modeMeta.label}) at ${activeWeekend.venueName}`,
                }}
              />
              <InviteCoupleReligiousButton weekend={activeWeekend} variant="primary" />
            </div>
          )}
        </div>
      </Card>

      <AddPastWeekendModal
        open={showAddPastWeekend}
        onClose={() => setShowAddPastWeekend(false)}
      />

      {/* TOP PRIORITY TASKS FOR UPCOMING WEEKEND (Immediately visible above the fold — click anywhere to pop up) */}
      <Card
        accentStrip="red"
        role="button"
        tabIndex={0}
        onClick={() => setTasksModalOpen(true)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setTasksModalOpen(true);
          }
        }}
        className="cursor-pointer transition-shadow hover:shadow-md"
      >
        <CardHeader className="py-3.5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <CardTitle className="flex items-center gap-2 text-base">
                <ClipboardCheck className="h-4 w-4 text-[#CB333B] shrink-0" />
                Top Tasks for {activeTitleName} Weekend
              </CardTitle>
              <CardDescription>
                {openWeekendTasksCount} open priority {openWeekendTasksCount === 1 ? 'task' : 'tasks'} • {completedWeekendTasksCount} of {weekendTasks.length} completed
              </CardDescription>
            </div>
            <div
              className="flex flex-wrap items-center gap-2 shrink-0"
              onClick={(e) => e.stopPropagation()}
            >
              <Button variant="outline" size="sm" onClick={handleExportNametagsCSV}>
                <Download className="h-3.5 w-3.5" />
                Nametag CSV
              </Button>
              {modeMeta.requiresLodging && (
                <Button variant="outline" size="sm" onClick={handleExportRoomingCSV}>
                  <Hotel className="h-3.5 w-3.5" />
                  Rooming List
                </Button>
              )}
              <Link
                href={`/weekends/${activeWeekend.id}/pre-weekend`}
                className="inline-flex h-8 items-center gap-1 rounded-full border border-[#CB333B]/30 bg-red-50/50 px-3 text-xs font-semibold text-[#CB333B] hover:bg-red-50 transition-colors whitespace-nowrap"
              >
                All {weekendTasks.length} Tasks <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-4">
          {topPriorityTasks.length === 0 ? (
            <div className="rounded-xl border border-dashed border-gray-200 bg-[#FAFAF8] p-5 text-center text-xs text-[#53565A]/75">
              No pre-weekend tasks logged for this Weekend yet. Open the{' '}
              <Link
                href={`/weekends/${activeWeekend.id}/pre-weekend`}
                onClick={(e) => e.stopPropagation()}
                className="font-semibold text-[#CB333B] hover:underline"
              >
                7-Track Pre-Weekend Preparation Board
              </Link>{' '}
              to add tasks.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
              {topPriorityTasks.map((task) => {
                const isDone = task.status === 'completed';
                const urgencyVariant =
                  isDone
                    ? 'emerald'
                    : task.urgency === 'overdue' || task.urgency === 'critical'
                      ? 'crimson'
                      : task.urgency === 'warning'
                        ? 'yellow'
                        : 'teal';
                const urgencyLabel = isDone
                  ? 'Completed'
                  : task.urgency === 'overdue'
                    ? 'Overdue'
                    : task.urgency === 'critical'
                      ? 'Critical'
                      : task.urgency === 'warning'
                        ? 'Due Soon'
                        : 'On Track';

                return (
                  <div
                    key={task.id}
                    role="button"
                    tabIndex={0}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (canEdit) {
                        updatePreWeekendTaskStatus(task.id, isDone ? 'pending' : 'completed');
                      } else {
                        setTasksModalOpen(true);
                      }
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        e.stopPropagation();
                        if (canEdit) {
                          updatePreWeekendTaskStatus(task.id, isDone ? 'pending' : 'completed');
                        } else {
                          setTasksModalOpen(true);
                        }
                      }
                    }}
                    className={cn(
                      'flex w-full cursor-pointer items-start gap-2.5 rounded-xl border p-3 text-left transition-colors',
                      isDone
                        ? 'border-emerald-200/70 bg-emerald-50/40'
                        : task.urgency === 'overdue' || task.urgency === 'critical'
                          ? 'border-[#CB333B]/30 bg-red-50/30 hover:bg-red-50/60'
                          : 'border-gray-100 bg-[#FAFAF8] hover:border-[#CB333B]/35 hover:bg-white'
                    )}
                  >
                    {isDone ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                    ) : (
                      <Circle className="mt-0.5 h-4 w-4 shrink-0 text-[#CB333B]/70" />
                    )}
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <p
                        className={cn(
                          'text-xs font-semibold sm:text-sm truncate',
                          isDone ? 'text-[#53565A]/60 line-through' : 'text-[#53565A]'
                        )}
                      >
                        {task.title}
                      </p>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <EntityTagButton
                          variant="slate"
                          target={{
                            kind: 'info',
                            title: task.title,
                            category: `Target T-${task.targetTMinusDays} Days`,
                            accentStrip: isDone ? 'teal' : 'red',
                            summary: task.description,
                            facts: [
                              { label: 'Status', value: urgencyLabel },
                              { label: 'Assigned', value: task.assignedCoupleName },
                            ],
                          }}
                        >
                          T-{task.targetTMinusDays}d
                        </EntityTagButton>
                        <EntityTagButton
                          variant={urgencyVariant}
                          target={{
                            kind: 'info',
                            title: `${task.title} — ${urgencyLabel}`,
                            category: `${activeTitleName} Task`,
                            accentStrip: isDone ? 'teal' : 'red',
                            summary: task.description,
                          }}
                        >
                          {urgencyLabel}
                        </EntityTagButton>
                        <EntityTagButton
                          variant="default"
                          showChevron
                          target={{
                            kind: 'profile',
                            displayName: task.assignedCoupleName,
                            fallbackSubtitle: task.nonPillarRole || task.title,
                          }}
                        >
                          {task.assignedCoupleName}
                        </EntityTagButton>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Full-Screen Pre-Weekend Tasks Pop-Up Modal */}
      {tasksModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-3 sm:p-5"
          role="dialog"
          aria-modal="true"
          aria-label={`Top Tasks for ${activeTitleName} Weekend`}
          onClick={() => setTasksModalOpen(false)}
        >
          <div
            className="relative flex max-h-[92dvh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-slate-200 bg-gradient-to-r from-[#FFFDF7] to-white px-5 py-4">
              <div className="min-w-0">
                <h2 className="font-heading text-lg sm:text-xl font-semibold text-[#53565A] flex items-center gap-2">
                  <ClipboardCheck className="h-5 w-5 text-[#CB333B] shrink-0" />
                  <span>Top Tasks for {activeTitleName} Weekend</span>
                </h2>
                <p className="mt-0.5 text-xs sm:text-sm text-[#53565A]/80">
                  {openWeekendTasksCount} open • {completedWeekendTasksCount} of {weekendTasks.length} completed
                  {canEdit ? ' • Tap any task to mark complete or reopen' : ' • Read-only view'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setTasksModalOpen(false)}
                aria-label="Close"
                className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 hover:text-[#CB333B]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-[#FAFAF8] p-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Button variant="outline" size="sm" onClick={handleExportNametagsCSV}>
                    <Download className="h-3.5 w-3.5" />
                    Nametag CSV
                  </Button>
                  {modeMeta.requiresLodging && (
                    <Button variant="outline" size="sm" onClick={handleExportRoomingCSV}>
                      <Hotel className="h-3.5 w-3.5" />
                      Rooming List
                    </Button>
                  )}
                </div>
                <Link
                  href={`/weekends/${activeWeekend.id}/pre-weekend`}
                  className="inline-flex h-9 items-center gap-1 rounded-full bg-[#CB333B] px-3.5 text-xs font-semibold text-white hover:bg-[#B02A31] transition-colors"
                >
                  Open Full 7-Track Board <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              {weekendTasks.length === 0 ? (
                <div className="rounded-xl border border-dashed border-gray-200 bg-[#FAFAF8] p-6 text-center text-sm text-[#53565A]/75">
                  No pre-weekend tasks logged for this Weekend yet.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {weekendTasks.map((task) => {
                    const isDone = task.status === 'completed';
                    const urgencyVariant = isDone
                      ? 'emerald'
                      : task.urgency === 'overdue' || task.urgency === 'critical'
                        ? 'crimson'
                        : task.urgency === 'warning'
                          ? 'yellow'
                          : 'teal';
                    const urgencyLabel = isDone
                      ? 'Completed'
                      : task.urgency === 'overdue'
                        ? 'Overdue'
                        : task.urgency === 'critical'
                          ? 'Critical'
                          : task.urgency === 'warning'
                            ? 'Due Soon'
                            : 'On Track';

                    return (
                      <div
                        key={task.id}
                        role="button"
                        tabIndex={canEdit ? 0 : -1}
                        onClick={() =>
                          canEdit &&
                          updatePreWeekendTaskStatus(task.id, isDone ? 'pending' : 'completed')
                        }
                        onKeyDown={(e) => {
                          if (canEdit && (e.key === 'Enter' || e.key === ' ')) {
                            e.preventDefault();
                            updatePreWeekendTaskStatus(task.id, isDone ? 'pending' : 'completed');
                          }
                        }}
                        className={cn(
                          'flex w-full items-start gap-3 rounded-xl border p-3.5 text-left transition-colors',
                          canEdit ? 'cursor-pointer' : 'cursor-default',
                          isDone
                            ? 'border-emerald-200/70 bg-emerald-50/40'
                            : task.urgency === 'overdue' || task.urgency === 'critical'
                              ? 'border-[#CB333B]/30 bg-red-50/30 hover:bg-red-50/60'
                              : 'border-slate-200 bg-[#FAFAF8] hover:border-[#CB333B]/35 hover:bg-white'
                        )}
                      >
                        {isDone ? (
                          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                        ) : (
                          <Circle className="mt-0.5 h-5 w-5 shrink-0 text-[#CB333B]/70" />
                        )}
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p
                              className={cn(
                                'text-sm font-semibold',
                                isDone ? 'text-[#53565A]/60 line-through' : 'text-[#53565A]'
                              )}
                            >
                              {task.title}
                            </p>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <EntityTagButton
                                variant="slate"
                                target={{
                                  kind: 'info',
                                  title: task.title,
                                  category: `Target T-${task.targetTMinusDays}d`,
                                  accentStrip: isDone ? 'teal' : 'red',
                                  summary: task.description,
                                }}
                              >
                                T-{task.targetTMinusDays}d
                              </EntityTagButton>
                              <EntityTagButton
                                variant={urgencyVariant}
                                target={{
                                  kind: 'info',
                                  title: `${task.title} — ${urgencyLabel}`,
                                  category: `${activeTitleName} Task`,
                                  accentStrip: isDone ? 'teal' : 'red',
                                  summary: task.description,
                                }}
                              >
                                {urgencyLabel}
                              </EntityTagButton>
                            </div>
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#53565A]/80">
                            <span>Assigned:</span>
                            <EntityTagButton
                              variant="default"
                              showChevron
                              target={{
                                kind: 'profile',
                                displayName: task.assignedCoupleName,
                                fallbackSubtitle: task.nonPillarRole || task.title,
                              }}
                            >
                              {task.assignedCoupleName}
                            </EntityTagButton>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Past Weekends: Fuzzy Search, Filters & Matching Results List */}
      <Card accentStrip="teal" className="p-4 sm:p-5 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <Search className="h-4 w-4 text-[#CB333B]" />
            <h2 className="font-heading text-sm font-semibold text-[#53565A]">
              Past Weekends — Fuzzy Search &amp; Filters
            </h2>
            <span className="hidden sm:inline text-[11px] text-[#53565A]/70">
              Search by presenting couple, team priest, Weekend venue, participating couple, mode, or month/year
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                setWeekendStatusFilter((prev) => (prev === 'completed' ? 'all' : 'completed'))
              }
              className={cn(
                'inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold transition-colors',
                weekendStatusFilter === 'completed'
                  ? 'bg-[#00A3AD] text-white shadow-2xs'
                  : 'border border-[#00A3AD]/40 bg-[#00A3AD]/10 text-[#007a82] hover:bg-[#00A3AD]/20'
              )}
            >
              <Filter className="h-3 w-3" />
              {weekendStatusFilter === 'completed' ? 'Past Weekends Only' : 'Include Upcoming & Planning'}
            </button>
          </div>
        </div>

        <div className="space-y-2.5">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#53565A]/50" />
            <Input
              aria-label="Fuzzy search past Weekends by presenting couple name, team priest, Weekend venue, participating couple, mode, or month and year"
              value={weekendSearch}
              onChange={(e) => setWeekendSearch(e.target.value)}
              placeholder="Fuzzy search past Weekends: presenting couple (e.g., Dado, Jonathan), venue (e.g., St. Joseph, Oasis, Villa Silvina), priest, mode, or month/year..."
              className="pl-10 pr-9"
            />
            {weekendSearch && (
              <button
                type="button"
                onClick={() => setWeekendSearch('')}
                aria-label="Clear Weekend search"
                className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer text-[#53565A]/60 hover:text-[#CB333B]"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-7 items-center">
            <Select
              aria-label="Filter Weekends by Status"
              value={weekendStatusFilter}
              onChange={(e) =>
                setWeekendStatusFilter(
                  e.target.value as 'all' | 'active' | 'completed' | 'planning'
                )
              }
              className="w-full text-xs"
            >
              <option value="completed">Past / Completed</option>
              <option value="all">All Statuses</option>
              <option value="active">Upcoming / Active</option>
              <option value="planning">Planning</option>
            </Select>
            <Select
              aria-label="Filter Weekends by Presenting Couple"
              value={weekendTeamFilter}
              onChange={(e) => setWeekendTeamFilter(e.target.value)}
              className="w-full text-xs"
            >
              <option value="all">All Presenting Couples</option>
              {presentingTeamOptions.map((teamName) => (
                <option key={teamName} value={teamName}>
                  {teamName}
                </option>
              ))}
            </Select>
            <Select
              aria-label="Filter Weekends by Team Priest"
              value={weekendPriestFilter}
              onChange={(e) => setWeekendPriestFilter(e.target.value)}
              className="w-full text-xs"
            >
              <option value="all">All Team Priests</option>
              {presentingPriestOptions.map((priestName) => (
                <option key={priestName} value={priestName}>
                  {priestName}
                </option>
              ))}
            </Select>
            <Select
              aria-label="Filter Weekends by Venue"
              value={weekendVenueFilter}
              onChange={(e) => setWeekendVenueFilter(e.target.value)}
              className="w-full text-xs"
            >
              <option value="all">All Venues</option>
              {venueOptions.map((venue) => (
                <option key={venue} value={venue}>
                  {venue}
                </option>
              ))}
            </Select>
            <Select
              aria-label="Filter Weekends by Mode"
              value={weekendModeFilter}
              onChange={(e) => setWeekendModeFilter(e.target.value as 'all' | WeekendMode)}
              className="w-full text-xs"
            >
              <option value="all">All Modes</option>
              {(Object.keys(WEEKEND_MODE_META) as WeekendMode[]).map((m) => (
                <option key={m} value={m}>
                  {WEEKEND_MODE_META[m].badgeLabel}
                </option>
              ))}
            </Select>
            <Select
              aria-label="Filter Weekends by Year"
              value={weekendYearFilter}
              onChange={(e) => setWeekendYearFilter(e.target.value)}
              className="w-full text-xs"
            >
              <option value="all">All Years</option>
              {yearOptions.map((yr) => (
                <option key={yr} value={yr}>
                  {yr}
                </option>
              ))}
            </Select>
            {hasActiveWeekendFilter ? (
              <Button
                variant="ghost"
                size="sm"
                className="w-full justify-center"
                onClick={() => {
                  setWeekendSearch('');
                  setWeekendStatusFilter('completed');
                  setWeekendTeamFilter('all');
                  setWeekendPriestFilter('all');
                  setWeekendVenueFilter('all');
                  setWeekendModeFilter('all');
                  setWeekendYearFilter('all');
                }}
              >
                <X className="h-3.5 w-3.5" />
                Reset
              </Button>
            ) : (
              <div className="text-[11px] text-[#53565A]/65 text-right hidden lg:block">
                {weekends.filter((w) => w.status === 'completed').length} past • {weekends.length} total
              </div>
            )}
          </div>
        </div>

        <div className="border-t border-gray-100 pt-3">
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#53565A]/75">
            <span>
              Showing{' '}
              <strong className="text-[#53565A]">
                {Math.min(visibleWeekendCount, matchedWeekends.length)}
              </strong>{' '}
              of <strong className="text-[#53565A]">{matchedWeekends.length}</strong>{' '}
              {weekendStatusFilter === 'completed' ? 'most recent past' : 'matching'}{' '}
              {matchedWeekends.length === 1 ? 'Weekend' : 'Weekends'}
              {weekendSearch.trim() ? ` for “${weekendSearch.trim()}”` : ''} — click any card to view details
            </span>
          </div>
          {matchedWeekends.length === 0 ? (
            <p className="rounded-xl border border-dashed border-gray-200 bg-[#FAFAF8] px-4 py-4 text-center text-xs text-[#53565A]/75">
              No Weekends matched your search or filter criteria. Try a shorter partial name or click <strong>Reset</strong>.
            </p>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {matchedWeekends
                  .slice(0, visibleWeekendCount)
                  .map(
                    ({ weekend: w, modeMeta: wModeMeta, priestName, presentingCouples, participantsCount, matchReasons }) => {
                      const isSelected = w.id === activeWeekend.id;
                      return (
                        <div
                          key={w.id}
                          role="button"
                          tabIndex={0}
                          onClick={() => setDetailWeekendId(w.id)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              setDetailWeekendId(w.id);
                            }
                          }}
                          className={cn(
                            'flex cursor-pointer flex-col items-start gap-2 rounded-xl border p-3.5 text-left transition-all',
                            isSelected
                              ? 'border-[#CB333B] bg-[#CB333B]/6 shadow-xs'
                              : 'border-gray-200/80 bg-[#FAFAF8] hover:border-[#CB333B]/40 hover:bg-white'
                          )}
                        >
                          <div className="flex w-full items-start justify-between gap-2">
                            <span className="font-heading text-sm font-semibold text-[#53565A]">
                              {formatWeekendName(w.startDate)}
                            </span>
                            <EntityTagButton
                              variant={
                                w.status === 'completed'
                                  ? 'teal'
                                  : w.status === 'active'
                                    ? 'yellow'
                                    : 'slate'
                              }
                              target={{
                                kind: 'weekend',
                                weekendId: w.id,
                                weekendDate: w.startDate,
                                batchNumber: w.batchNumber,
                              }}
                            >
                              {w.status === 'active' ? 'Upcoming' : w.status}
                            </EntityTagButton>
                          </div>
                          <p className="text-[11px] text-[#53565A]/80 truncate w-full">
                            {w.venueName} • {w.startDate}
                          </p>
                          <div className="flex w-full flex-wrap items-center gap-1.5 pt-0.5">
                            <EntityTagButton
                              variant={wModeMeta.isVirtual ? 'teal' : 'red'}
                              target={{
                                kind: 'info',
                                title: wModeMeta.label,
                                category: `${formatWeekendName(w.startDate)} Mode`,
                                accentStrip: 'red',
                                summary: wModeMeta.shortDescription,
                                tags: [
                                  {
                                    label: `Open ${formatWeekendName(w.startDate)}`,
                                    variant: 'teal',
                                    target: {
                                      kind: 'weekend',
                                      weekendId: w.id,
                                      weekendDate: w.startDate,
                                      batchNumber: w.batchNumber,
                                    },
                                  },
                                ],
                              }}
                            >
                              {wModeMeta.badgeLabel}
                            </EntityTagButton>
                            {priestName !== 'TBA' && (
                              <EntityTagButton
                                variant="teal"
                                target={{
                                  kind: 'profile',
                                  displayName: priestName,
                                  fallbackSubtitle: `Team Priest • ${formatWeekendName(w.startDate)}`,
                                }}
                              >
                                {priestName}
                              </EntityTagButton>
                            )}
                            {presentingCouples.slice(0, 1).map((couple) => (
                              <EntityTagButton
                                key={couple}
                                variant="default"
                                target={{
                                  kind: 'profile',
                                  displayName: couple,
                                  fallbackSubtitle: `Presenting Team • ${formatWeekendName(w.startDate)}`,
                                }}
                              >
                                {couple}
                              </EntityTagButton>
                            ))}
                            {matchReasons.slice(0, 1).map((reason) => (
                              <EntityTagButton
                                key={reason}
                                variant="yellow"
                                target={{
                                  kind: 'weekend',
                                  weekendId: w.id,
                                  weekendDate: w.startDate,
                                  batchNumber: w.batchNumber,
                                }}
                              >
                                {reason}
                              </EntityTagButton>
                            ))}
                            {participantsCount > 0 && matchReasons.length === 0 && (
                              <span className="text-[10px] text-[#53565A]/65 ml-auto">
                                {participantsCount} {participantsCount === 1 ? 'couple' : 'couples'}
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    }
                  )}
              </div>

              {matchedWeekends.length > visibleWeekendCount && (
                <div className="mt-3 flex justify-center">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setVisibleWeekendCount((prev) => prev + 6)}
                    className="cursor-pointer"
                  >
                    More (Next {Math.min(6, matchedWeekends.length - visibleWeekendCount)} of{' '}
                    {matchedWeekends.length - visibleWeekendCount} remaining)
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
      </Card>

      {/* Full-Featured Weekend Pop-up Modal (never changes view) */}
      <WeekendDetailModal
        weekendId={detailWeekendId}
        canEdit={canEdit}
        onClose={() => setDetailWeekendId(null)}
      />

      {/* Connected Google Sheet Weekends & Weekend_Rosters Manager + Change History */}
      <WeekendSheetManager weekend={activeWeekend} canEdit={canEdit} />

      {/* Members-Only Weekend Photo Gallery (ZET / Board / Event Teams upload) */}
      <EventPhotoGallery
        weekendId={activeWeekend.id}
        weekendLabel={formatWeekendName(activeWeekend.startDate)}
        compact
      />

      {/* Weekend Splash Banner (Compact, positioned below Priority Tasks) */}
      {(() => {
        const isCompleted = activeWeekend.status === 'completed';
        const daysUntil = getDaysUntilWeekend(activeWeekend.startDate);
        const titleName = formatWeekendTitleName(activeWeekend.startDate);
        const displayPhoto = isCompleted
          ? activeWeekend.classPhotoUrl || null
          : '/images/filipino-couple-upcoming.jpg';

        const handleClassPhotoFile = (e: ChangeEvent<HTMLInputElement>) => {
          const file = e.target.files?.[0];
          if (!file) return;
          const reader = new FileReader();
          reader.onload = () => {
            if (typeof reader.result === 'string') {
              updateWeekendClassPhoto(activeWeekend.id, reader.result);
            }
          };
          reader.readAsDataURL(file);
          e.target.value = '';
        };

        return (
          <Card accentStrip={isCompleted ? 'teal' : 'red'} className="overflow-hidden">
            <div className="relative h-44 w-full bg-[#F5F5F3] sm:h-52">
              {displayPhoto ? (
                <img
                  src={displayPhoto}
                  alt={
                    isCompleted
                      ? `${titleName} Weekend Class Photo`
                      : `Upcoming ${titleName} Weekend`
                  }
                  className="h-full w-full object-cover object-center"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center gap-2 px-6 text-center">
                  <Camera className="h-8 w-8 text-[#53565A]/40" />
                  <p className="font-heading text-sm font-semibold text-[#53565A]">
                    No Class Photo Loaded Yet for {titleName}
                  </p>
                </div>
              )}

              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-900/80 via-slate-900/35 to-transparent p-4 text-white sm:p-5">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                  <div className="space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <EntityTagButton
                        variant={isCompleted ? 'teal' : 'gold'}
                        icon={
                          isCompleted ? (
                            <Camera className="h-3 w-3" />
                          ) : (
                            <Clock className="h-3 w-3 text-[#CB333B]" />
                          )
                        }
                        target={{
                          kind: 'weekend',
                          weekendId: activeWeekend.id,
                          weekendDate: activeWeekend.startDate,
                          batchNumber: activeWeekend.batchNumber,
                        }}
                      >
                        {isCompleted
                          ? 'Weekend Completed • Class Photo'
                          : `${daysUntil} ${daysUntil === 1 ? 'day' : 'days'} to ${titleName} Weekend`}
                      </EntityTagButton>
                    </div>
                    <h2 className="font-heading text-lg font-semibold tracking-tight text-white sm:text-xl">
                      {titleName} Weekend
                    </h2>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {isCompleted && (
                      <Link
                        href={`/weekends/${activeWeekend.id}`}
                        className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#00A3AD] px-3.5 text-xs font-semibold text-white shadow-xs hover:bg-[#00868F]"
                      >
                        Completed Weekend Page <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    )}
                    <input
                      ref={classPhotoInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleClassPhotoFile}
                    />
                    <PermissionGate module="weekends">
                      <Button
                        size="sm"
                        variant="gold"
                        onClick={() => classPhotoInputRef.current?.click()}
                      >
                        <Upload className="h-3.5 w-3.5" />
                        {activeWeekend.classPhotoUrl ? 'Replace Class Photo' : 'Load Class Photo'}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="border-white/70 bg-white/95 text-[#53565A] hover:bg-white"
                        onClick={() =>
                          updateWeekendStatus(
                            activeWeekend.id,
                            isCompleted ? 'active' : 'completed'
                          )
                        }
                      >
                        {isCompleted ? 'Reopen as Upcoming' : 'Mark Weekend Done'}
                      </Button>
                    </PermissionGate>
                  </div>
                </div>
              </div>
            </div>
          </Card>
        );
      })()}

      {/* 3-Phase Weekend Journey Stepper */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {[
          {
            id: 'pre' as const,
            badge: 'Phase 1',
            title: 'Pre-Weekend Preparation',
            subtitle: `${batchCandidates.length} Candidate Couples • Team • Prayer Vigil`,
          },
          {
            id: 'onsite' as const,
            badge: 'Phase 2',
            title: 'Weekend Experience',
            subtitle: `AO2019 Weekend Program • Welcome • Liturgy`,
          },
          {
            id: 'post' as const,
            badge: 'Phase 3',
            title: 'Post-Weekend & Salubong',
            subtitle: `Salubong • Community Welcome • Stewardship`,
          },
        ].map((p) => {
          const active = phase === p.id;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => setPhase(p.id)}
              className={cn(
                'flex cursor-pointer flex-col items-start rounded-2xl border p-4 text-left transition-all',
                active
                  ? 'border-[#CB333B] bg-[#CB333B] text-white shadow-sm'
                  : 'border-gray-100 bg-white text-[#53565A] shadow-2xs hover:border-[#CB333B]/40 hover:bg-[#FAFAF8]'
              )}
            >
              <span
                className={cn(
                  'rounded-full px-2.5 py-0.5 text-[11px] font-semibold',
                  active ? 'bg-[#F0B323] text-slate-900' : 'bg-[#F5F5F3] text-[#53565A]'
                )}
              >
                {p.badge}
              </span>
              <p className="mt-2 font-heading text-base font-semibold">{p.title}</p>
              <p className={cn('mt-0.5 text-xs', active ? 'text-white/85' : 'text-[#53565A]/75')}>
                {p.subtitle}
              </p>
            </button>
          );
        })}
      </div>

      {/* ==================================================================== */}
      {/* PHASE 1: PRE-WEEKEND LOGISTICS & READINESS                           */}
      {/* ==================================================================== */}
      {phase === 'pre' && (
        <div className="space-y-5">
          <div className="flex gap-2 overflow-x-auto pb-1">
            {[
              { id: 'pipeline', label: `Candidate Couples (${batchCandidates.length})`, icon: Users },
              { id: 'teams', label: 'Presenting & Auxiliary Team', icon: CheckCircle2 },
              { id: 'vigil', label: '24-Hr Prayer Vigil & Palanca', icon: Heart },
            ].map((t) => {
              const Icon = t.icon;
              const active = preSubTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setPreSubTab(t.id as typeof preSubTab)}
                  className={cn(
                    'inline-flex min-h-[42px] shrink-0 cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-xs font-medium transition-colors',
                    active
                      ? 'bg-[#53565A] text-white'
                      : 'border border-gray-200 bg-white text-[#53565A] hover:border-[#CB333B]/40'
                  )}
                >
                  <Icon className={cn('h-4 w-4', active ? 'text-[#F0B323]' : 'text-[#53565A]/60')} />
                  {t.label}
                </button>
              );
            })}
          </div>

          {/* PRE-WEEKEND SUBTAB 1: CANDIDATE PIPELINE */}
          {preSubTab === 'pipeline' && (
            <div className="space-y-4">
              {/* Funnel Stage Summary Strip */}
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
                {PIPELINE_STAGES.map((st) => {
                  const count = batchCandidates.filter((c) => c.pipelineStage === st.key).length;
                  return (
                    <div
                      key={st.key}
                      className="rounded-xl border border-gray-100 bg-white px-3.5 py-3 shadow-2xs"
                    >
                      <p className="text-[11px] font-medium text-[#53565A]/75 truncate">{st.label}</p>
                      <p className="mt-1 font-heading text-xl font-semibold text-[#CB333B] tabular-nums">
                        {count}
                      </p>
                    </div>
                  );
                })}
              </div>

              <Card accentStrip="red">
                <CardHeader className="flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <CardTitle>Candidate Couple Journey — {activeWeekendName}</CardTitle>
                    <CardDescription>
                      Sponsoring journey, sponsoring couples, dietary/mobility notes, rooming, and registration support
                    </CardDescription>
                  </div>
                  <PermissionGate module="weekends">
                    <Button variant="primary" size="sm" onClick={() => setShowAddCandidate((s) => !s)}>
                      <Plus className="h-4 w-4" />
                      Register Couple
                    </Button>
                  </PermissionGate>
                </CardHeader>

                <CardContent className="space-y-4">
                  {showAddCandidate && canEdit && (
                    <form
                      onSubmit={handleCreateCandidate}
                      className="grid grid-cols-1 gap-3 rounded-2xl border border-[#CB333B]/20 bg-[#FAFAF8] p-4 sm:grid-cols-3"
                    >
                      <Input
                        required
                        placeholder="Husband Full Name"
                        value={newCand.husbandName}
                        onChange={(e) => setNewCand({ ...newCand, husbandName: e.target.value })}
                      />
                      <Input
                        placeholder="Husband Nickname (Nametag)"
                        value={newCand.husbandNickname}
                        onChange={(e) => setNewCand({ ...newCand, husbandNickname: e.target.value })}
                      />
                      <Input
                        required
                        placeholder="Wife Full Name"
                        value={newCand.wifeName}
                        onChange={(e) => setNewCand({ ...newCand, wifeName: e.target.value })}
                      />
                      <Input
                        placeholder="Wife Nickname (Nametag)"
                        value={newCand.wifeNickname}
                        onChange={(e) => setNewCand({ ...newCand, wifeNickname: e.target.value })}
                      />
                      <Input
                        placeholder="Home Parish"
                        value={newCand.homeParish}
                        onChange={(e) => setNewCand({ ...newCand, homeParish: e.target.value })}
                      />
                      <Input
                        placeholder="Sponsoring Couple"
                        value={newCand.sponsorCouple}
                        onChange={(e) => setNewCand({ ...newCand, sponsorCouple: e.target.value })}
                      />
                      {!modeMeta.isVirtual && (
                        <Input
                          placeholder="Dietary Restrictions"
                          value={newCand.dietaryRestrictions}
                          onChange={(e) => setNewCand({ ...newCand, dietaryRestrictions: e.target.value })}
                        />
                      )}
                      <Input
                        placeholder={
                          modeMeta.isVirtual
                            ? 'Tech Setup / Device & Connectivity Notes'
                            : 'Medical / Mobility Notes'
                        }
                        value={newCand.medicalMobilityNotes}
                        onChange={(e) => setNewCand({ ...newCand, medicalMobilityNotes: e.target.value })}
                      />
                      {modeMeta.requiresLodging && (
                        <Input
                          placeholder="Room #"
                          value={newCand.roomNumber}
                          onChange={(e) => setNewCand({ ...newCand, roomNumber: e.target.value })}
                        />
                      )}
                      <div className="flex gap-2 sm:col-span-3">
                        <Button type="submit" variant="primary" size="sm">Save Candidate Couple</Button>
                        <Button type="button" variant="outline" size="sm" onClick={() => setShowAddCandidate(false)}>
                          Cancel
                        </Button>
                      </div>
                    </form>
                  )}

                  {/* Search & Payment Filter */}
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="relative flex-1 max-w-md">
                      <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-gray-400" />
                      <Input
                        placeholder={
                          modeMeta.requiresLodging
                            ? 'Search couple, sponsor, room #, or parish...'
                            : 'Search couple, sponsor, or parish...'
                        }
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="pl-9"
                      />
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {(['all', 'paid', 'partial', 'pending'] as const).map((status) => (
                        <button
                          key={status}
                          type="button"
                          onClick={() => setFeeFilter(status)}
                          className={cn(
                            'min-h-[36px] cursor-pointer rounded-full px-3.5 text-xs font-medium capitalize transition-colors',
                            feeFilter === status
                              ? 'bg-[#CB333B] text-white'
                              : 'bg-[#F5F5F3] text-[#53565A] hover:bg-gray-200'
                          )}
                        >
                          {status}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Candidate Pipeline Table */}
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr className="border-b border-gray-100 text-xs uppercase text-[#53565A]/70">
                          {modeMeta.requiresLodging && <th className="pb-2.5 font-medium">Room</th>}
                          <th className="pb-2.5 font-medium">Couple &amp; Sponsor</th>
                          <th className="pb-2.5 font-medium">Journey Step</th>
                          <th className="pb-2.5 font-medium">
                            {modeMeta.isVirtual ? 'Tech Readiness' : 'Dietary / Mobility'}
                          </th>
                          <th className="pb-2.5 font-medium">Payment</th>
                          <th className="pb-2.5 text-right font-medium">
                            {modeMeta.isVirtual ? 'Digital Palanca' : 'Palanca'}
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {filteredCandidates.map((c) => (
                          <tr
                            key={c.id}
                            onClick={() => {
                              const match = candidatePrayerMatches.find((m) => m.candidateId === c.id);
                              setEditingCandidate(false);
                              setCandDraft({
                                contactNumber: c.contactNumber ?? '',
                                dietaryRestrictions: c.dietaryRestrictions ?? 'None',
                                medicalMobilityNotes: c.medicalMobilityNotes ?? 'None',
                                roomNumber: c.roomNumber ?? '',
                                sponsorCouple: c.sponsorCouple ?? '',
                                prayerCouple: match?.prayerCoupleDisplayName ?? '',
                                pipelineStage: c.pipelineStage,
                              });
                              setActiveCandidateId(c.id);
                            }}
                            className="cursor-pointer transition-colors hover:bg-[#FFFDF7]"
                          >
                            {modeMeta.requiresLodging && (
                              <td className="py-3 pr-3" onClick={(e) => e.stopPropagation()}>
                                <input
                                  aria-label={`Room for ${c.husbandNickname}❤️${c.wifeNickname}`}
                                  disabled={!canEdit}
                                  value={c.roomNumber}
                                  onChange={(e) => updateCandidateRoom(c.id, e.target.value)}
                                  className="w-16 rounded-lg border border-gray-200 bg-white px-2 py-1 text-center font-mono text-xs font-semibold text-[#CB333B]"
                                />
                              </td>
                            )}
                            <td className="py-3 pr-3 space-y-1">
                              <EntityTagButton
                                variant="default"
                                showChevron
                                target={{
                                  kind: 'profile',
                                  displayName: `${c.husbandNickname}❤️${c.wifeNickname}`,
                                  fallbackParish: c.homeParish,
                                  fallbackSubtitle: `${c.husbandName}❤️${c.wifeName} • Candidate`,
                                }}
                              >
                                {c.husbandNickname}❤️{c.wifeNickname}
                              </EntityTagButton>
                              <div>
                                <EntityTagButton
                                  variant="teal"
                                  target={{
                                    kind: 'profile',
                                    displayName: c.sponsorCouple,
                                    fallbackSubtitle: `Sponsoring ${c.husbandNickname}❤️${c.wifeNickname}`,
                                  }}
                                >
                                  Sponsor: {c.sponsorCouple}
                                </EntityTagButton>
                              </div>
                            </td>
                            <td className="py-3 pr-3" onClick={(e) => e.stopPropagation()}>
                              <Select
                                aria-label={`Pipeline stage for ${c.husbandNickname}❤️${c.wifeNickname}`}
                                disabled={!canEdit}
                                value={c.pipelineStage}
                                onChange={(e) =>
                                  updateCandidatePipelineStage(c.id, e.target.value as CandidatePipelineStage)
                                }
                                className="min-h-[34px] w-44 py-1 text-xs font-medium"
                              >
                                {PIPELINE_STAGES.map((st) => (
                                  <option key={st.key} value={st.key}>
                                    {st.label}
                                  </option>
                                ))}
                              </Select>
                            </td>
                            <td className="py-3 pr-3">
                              {modeMeta.isVirtual ? (
                                <div className="space-y-0.5">
                                  <EntityTagButton
                                    variant="teal"
                                    target={{
                                      kind: 'info',
                                      title: `${c.husbandNickname}❤️${c.wifeNickname} • Tech Readiness`,
                                      category: 'Virtual Weekend Check',
                                      accentStrip: 'teal',
                                      summary: c.medicalMobilityNotes !== 'None' ? c.medicalMobilityNotes : 'Zoom / Camera Ready verified.',
                                    }}
                                  >
                                    Zoom / Camera Ready
                                  </EntityTagButton>
                                  {c.medicalMobilityNotes !== 'None' && (
                                    <p className="text-xs text-[#53565A]/80">
                                      {c.medicalMobilityNotes}
                                    </p>
                                  )}
                                </div>
                              ) : (
                                <>
                                  <p className="text-xs text-[#53565A]">
                                    <span className="font-medium">Diet:</span> {c.dietaryRestrictions}
                                  </p>
                                  {c.medicalMobilityNotes !== 'None' && (
                                    <p className="text-xs font-medium text-[#F68D2E]">
                                      Note: {c.medicalMobilityNotes}
                                    </p>
                                  )}
                                </>
                              )}
                            </td>
                            <td className="py-3 pr-3" onClick={(e) => e.stopPropagation()}>
                              <Select
                                aria-label={`Fee status for ${c.husbandNickname}❤️${c.wifeNickname}`}
                                disabled={!canEdit}
                                value={c.regFeeStatus}
                                onChange={(e) => {
                                  const next = e.target.value as RegFeeStatus;
                                  const amt = next === 'paid' ? 12000 : next === 'partial' ? 6000 : 0;
                                  updateCandidatePayment(c.id, next, amt);
                                }}
                                className={cn(
                                  'min-h-[34px] w-28 py-1 text-xs font-semibold',
                                  c.regFeeStatus === 'paid' && 'border-emerald-300 bg-emerald-50 text-emerald-800',
                                  c.regFeeStatus === 'partial' && 'border-amber-300 bg-amber-50 text-amber-800',
                                  c.regFeeStatus === 'pending' && 'border-red-300 bg-red-50 text-[#CB333B]'
                                )}
                              >
                                <option value="paid">Paid</option>
                                <option value="partial">Partial</option>
                                <option value="pending">Pending</option>
                              </Select>
                              <p className="mt-0.5 text-[11px] text-[#53565A]/70 tabular-nums">
                                {formatPHP(c.amountPaid)}
                              </p>
                            </td>
                            <td className="py-3 text-right" onClick={(e) => e.stopPropagation()}>
                              <button
                                type="button"
                                disabled={!canEdit}
                                onClick={() => toggleCandidatePalanca(c.id)}
                                className={cn(
                                  'inline-flex min-h-[34px] cursor-pointer items-center gap-1 rounded-full px-3 py-1 text-xs font-medium transition-colors',
                                  c.palancaReceived
                                    ? 'bg-[#00A3AD]/12 text-[#00777F] border border-[#00A3AD]/30'
                                    : 'bg-[#F5F5F3] text-[#53565A] border border-gray-200 hover:bg-gray-200'
                                )}
                              >
                                <Heart className={cn('h-3.5 w-3.5', c.palancaReceived && 'fill-[#CB333B] text-[#CB333B]')} />
                                {c.palancaReceived ? `${c.loveLetterCount} Letters` : 'Pending'}
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {/* PRE-WEEKEND SUBTAB 2: PRESENTING & AUXILIARY TEAM */}
          {preSubTab === 'teams' && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              {(['Presenting Team', 'Auxiliary Service Team'] as const).map((groupName) => (
                <Card key={groupName} accentStrip={groupName === 'Presenting Team' ? 'red' : 'yellow'}>
                  <CardHeader>
                    <CardTitle>{groupName}</CardTitle>
                    <CardDescription>{activeWeekendName} confirmed assignments</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {(Object.keys(TEAM_ROLE_LABELS) as TeamRoleType[])
                      .filter((k) => TEAM_ROLE_LABELS[k].group === groupName)
                      .map((roleKey) => {
                        const assigned = weekendTeams.find(
                          (t) => t.weekendId === activeWeekend.id && t.roleType === roleKey
                        );
                        return (
                          <div
                            key={roleKey}
                            className="flex flex-col gap-2 rounded-xl border border-gray-100 bg-[#FAFAF8] p-3.5"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-semibold uppercase tracking-wider text-[#CB333B]">
                                {TEAM_ROLE_LABELS[roleKey].label}
                              </span>
                              <EntityTagButton
                                variant={assigned ? 'teal' : 'orange'}
                                target={
                                  assigned
                                    ? {
                                        kind: 'profile',
                                        displayName: assigned.coupleOrPriestName,
                                        fallbackSubtitle: `${TEAM_ROLE_LABELS[roleKey].label} • ${activeWeekendName}`,
                                      }
                                    : {
                                        kind: 'info',
                                        title: `${TEAM_ROLE_LABELS[roleKey].label} — Open`,
                                        category: `${activeWeekendName} Team Slot`,
                                        accentStrip: 'orange',
                                        summary: `This ${groupName} assignment for ${activeWeekendName} is currently open.`,
                                      }
                                }
                              >
                                {assigned ? 'Assigned' : 'Open'}
                              </EntityTagButton>
                            </div>
                            {canEdit ? (
                              <RosterNameAutocomplete
                                label=""
                                entityFilter={
                                  roleKey === 'presenting_priest' ? 'clergy_religious' : 'all'
                                }
                                value={assigned?.coupleOrPriestName ?? ''}
                                placeholder={
                                  roleKey === 'presenting_priest'
                                    ? 'Search priest from roster or type name...'
                                    : 'Search couple from roster or type name...'
                                }
                                onChange={(name, phone) =>
                                  updateTeamAssignment(
                                    activeWeekend.id,
                                    roleKey,
                                    name,
                                    phone ?? assigned?.contactPhone ?? ''
                                  )
                                }
                              />
                            ) : (
                              <p className="text-xs font-medium text-[#53565A]">
                                {assigned?.coupleOrPriestName || 'Not yet assigned'}
                              </p>
                            )}
                          </div>
                        );
                      })}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          {/* PRE-WEEKEND SUBTAB 3: 24-HR PRAYER VIGIL & PALANCA */}
          {preSubTab === 'vigil' && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
              <Card accentStrip="teal" className="lg:col-span-2">
                <CardHeader>
                  <CardTitle>24-Hour Prayer Vigil Schedule</CardTitle>
                  <CardDescription>
                    Continuous intercession with 2-hour automated prayer reminder tracking
                  </CardDescription>
                </CardHeader>
                <CardContent className="divide-y divide-gray-100 p-0">
                  {batchVigil.map((slot) => (
                    <div
                      key={slot.id}
                      className="flex flex-col gap-3 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <EntityTagButton
                            variant="red"
                            target={{
                              kind: 'info',
                              title: `${slot.dayLabel} • ${slot.timeSlot}`,
                              category: `${activeWeekendName} 24-Hr Prayer Vigil`,
                              accentStrip: 'red',
                              summary: slot.confirmed
                                ? `Covered by ${slot.volunteerCouple} (${slot.parishOrCircle}).`
                                : 'Open prayer vigil intercession slot.',
                            }}
                          >
                            {slot.dayLabel}
                          </EntityTagButton>
                          <span className="font-mono text-xs font-semibold text-[#53565A]">{slot.timeSlot}</span>
                        </div>
                        {editingVigilId === slot.id ? (
                          <div className="mt-2 flex flex-wrap gap-2">
                            <Input
                              placeholder="Volunteer Couple"
                              value={vigilCoupleInput}
                              onChange={(e) => setVigilCoupleInput(e.target.value)}
                              className="w-48"
                            />
                            <Input
                              placeholder="Love Circle / Parish"
                              value={vigilCircleInput}
                              onChange={(e) => setVigilCircleInput(e.target.value)}
                              className="w-44"
                            />
                            <Button
                              size="sm"
                              onClick={() => {
                                assignPrayerVigilSlot(slot.id, vigilCoupleInput, vigilCircleInput || 'Community');
                                setEditingVigilId(null);
                              }}
                            >
                              Save
                            </Button>
                          </div>
                        ) : (
                          <div className="mt-1.5 flex flex-wrap items-center gap-2">
                            {slot.confirmed ? (
                              <EntityTagButton
                                variant="default"
                                showChevron
                                target={{
                                  kind: 'profile',
                                  displayName: slot.volunteerCouple,
                                  fallbackParish: slot.parishOrCircle,
                                  fallbackSubtitle: `Prayer Vigil • ${slot.dayLabel} ${slot.timeSlot}`,
                                }}
                              >
                                {slot.volunteerCouple}
                              </EntityTagButton>
                            ) : (
                              <span className="text-sm font-medium text-[#F68D2E]">
                                {slot.volunteerCouple}
                              </span>
                            )}
                            <span className="text-xs text-[#53565A]/70">• {slot.parishOrCircle}</span>
                          </div>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <EntityTagButton
                          variant={slot.confirmed ? 'teal' : 'orange'}
                          target={{
                            kind: 'info',
                            title: slot.confirmed ? `Covered — ${slot.volunteerCouple}` : 'Open Vigil Slot',
                            category: `${slot.dayLabel} (${slot.timeSlot})`,
                            accentStrip: slot.confirmed ? 'teal' : 'orange',
                            summary: slot.confirmed
                              ? `${slot.volunteerCouple} (${slot.parishOrCircle}) is interceding during this hour.`
                              : 'This prayer vigil slot needs a volunteer couple or Love Circle.',
                          }}
                        >
                          {slot.confirmed ? 'Covered' : 'Open Slot'}
                        </EntityTagButton>
                        {slot.confirmed && (
                          <Button
                            size="sm"
                            variant={slot.reminderDispatched ? 'ghost' : 'gold'}
                            disabled={slot.reminderDispatched}
                            onClick={() => dispatchVigilReminder(slot.id)}
                          >
                            <Send className="h-3 w-3" />
                            {slot.reminderDispatched ? '2-Hr Reminder Sent' : 'Send 2-Hr Reminder'}
                          </Button>
                        )}
                        {canEdit && editingVigilId !== slot.id && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setEditingVigilId(slot.id);
                              setVigilCoupleInput(slot.confirmed ? slot.volunteerCouple : '');
                              setVigilCircleInput(slot.confirmed ? slot.parishOrCircle : '');
                            }}
                          >
                            {slot.confirmed ? 'Edit' : 'Assign'}
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>

              <Card accentStrip="yellow">
                <CardHeader>
                  <CardTitle>Palanca &amp; Love Letters Checklist</CardTitle>
                  <CardDescription>Ensure sponsor, family & community palanca for every couple</CardDescription>
                </CardHeader>
                <CardContent className="space-y-2.5">
                  {batchCandidates.map((c) => (
                    <div
                      key={c.id}
                      className="flex items-center justify-between rounded-xl border border-gray-100 bg-[#FAFAF8] p-3"
                    >
                      <div>
                        <EntityTagButton
                          variant="default"
                          size="sm"
                          showChevron
                          target={{
                            kind: 'profile',
                            displayName: `${c.husbandNickname}❤️${c.wifeNickname}`,
                            fallbackParish: c.homeParish,
                            fallbackSubtitle: `Sponsor: ${c.sponsorCouple}`,
                          }}
                        >
                          {c.husbandNickname}❤️{c.wifeNickname}
                        </EntityTagButton>
                        <p className="mt-1 text-xs text-[#53565A]/70">
                          Sponsor: {c.sponsorCouple} • {c.loveLetterCount} letters
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={!canEdit}
                        onClick={() => toggleCandidatePalanca(c.id)}
                        className={cn(
                          'cursor-pointer rounded-full px-3 py-1 text-xs font-semibold',
                          c.palancaReceived ? 'bg-[#00A3AD]/15 text-[#00777F]' : 'bg-[#F68D2E]/15 text-[#A85307]'
                        )}
                      >
                        {c.palancaReceived ? '✓ Ready' : 'Follow Up'}
                      </button>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      )}

      {/* ==================================================================== */}
      {/* PHASE 2: ON-THE-DAY (RUN-SHEET RIPPLE, CHECK-IN DESK, LITURGY)       */}
      {/* ==================================================================== */}
      {phase === 'onsite' && (
        <div className="space-y-5">
          <div className="flex gap-2 overflow-x-auto pb-1">
            {[
              {
                id: 'runsheet',
                label:
                  activeMode === 'format_3re'
                    ? '3RE 6-Session Weekend Program'
                    : 'AO2019 Weekend Program (+5/+10/+15m)',
                icon: Clock,
              },
              { id: 'checkin', label: modeMeta.logisticsTabLabel, icon: ClipboardCheck },
              { id: 'liturgy', label: 'Liturgical & Sacristy Checklist', icon: BookOpen },
            ].map((t) => {
              const Icon = t.icon;
              const active = onsiteSubTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setOnsiteSubTab(t.id as typeof onsiteSubTab)}
                  className={cn(
                    'inline-flex min-h-[42px] shrink-0 cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-xs font-medium transition-colors',
                    active
                      ? 'bg-[#53565A] text-white'
                      : 'border border-gray-200 bg-white text-[#53565A] hover:border-[#CB333B]/40'
                  )}
                >
                  <Icon className={cn('h-4 w-4', active ? 'text-[#F0B323]' : 'text-[#53565A]/60')} />
                  {t.label}
                </button>
              );
            })}
          </div>

          {/* ONSITE SUBTAB 1: AO2019 / MULTI-MODE RUN-SHEET WITH DYNAMIC RIPPLE ADJUSTMENT */}
          {onsiteSubTab === 'runsheet' && (
            <Card accentStrip="red">
              <CardHeader className="flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <CardTitle>
                    {activeMode === 'format_3re'
                      ? '3RE 6-Session Weekend Program (2 Consecutive Weekends)'
                      : modeMeta.isVirtual
                        ? 'Virtual Weekend Program & Off-Camera Timers'
                        : 'Official AO2019 12-Talk Weekend Program'}
                  </CardTitle>
                  <CardDescription>
                    {modeMeta.label} • Update session status or apply dynamic +5 / +10 / +15 min schedule ripple adjustments
                  </CardDescription>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex gap-1">
                    {([1, 2, 3] as const).map((day) => {
                      const label =
                        activeMode === 'format_3re'
                          ? day === 1
                            ? 'Sessions 1–2 (Wk 1)'
                            : day === 2
                              ? 'Sessions 3–4'
                              : 'Sessions 5–6 (Wk 2)'
                          : activeMode === 'live_in_weekday'
                            ? `Day ${day}`
                            : day === 1
                              ? 'Day 1 (Fri)'
                              : day === 2
                                ? 'Day 2 (Sat)'
                                : 'Day 3 (Sun)';
                      return (
                        <button
                          key={day}
                          type="button"
                          onClick={() => setDayFilter(day)}
                          className={cn(
                            'min-h-[36px] cursor-pointer rounded-full px-3 text-xs font-medium transition-colors',
                            dayFilter === day
                              ? 'bg-[#CB333B] text-white'
                              : 'bg-[#F5F5F3] text-[#53565A] hover:bg-gray-200'
                          )}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                  {canEdit && (
                    <div className="flex items-center gap-1 rounded-full border border-[#F0B323]/50 bg-[#F0B323]/12 px-2 py-1">
                      <span className="px-1.5 text-[11px] font-semibold text-[#7A5800]">Ripple Shift:</span>
                      {[5, 10, 15].map((mins) => (
                        <button
                          key={mins}
                          type="button"
                          onClick={() => handleRippleShift(mins)}
                          className="cursor-pointer rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#CB333B] shadow-2xs hover:bg-[#CB333B] hover:text-white"
                        >
                          +{mins}m
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </CardHeader>

              {/* Extended Dialogue Toggle for Live-Out & Virtual Modes */}
              {modeMeta.supportsShortenedDialogue && (
                <div className="mx-5 mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-2.5 text-xs">
                  <div>
                    <span className="font-semibold text-amber-950">
                      Extended Dialogue Duration:
                    </span>{' '}
                    <span className="text-amber-900/80">
                      {activeWeekend.curfewTime
                        ? `Venue curfew ${activeWeekend.curfewTime}`
                        : 'Adaptable for curfew / online schedule'}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {([90, 75] as const).map((mins) => {
                      const currentMins = activeWeekend.extendedDialogueMinutes ?? 90;
                      const selected = currentMins === mins;
                      return (
                        <button
                          key={mins}
                          type="button"
                          disabled={!canEdit}
                          onClick={() =>
                            updateWeekendModeConfig(activeWeekend.id, {
                              extendedDialogueMinutes: mins,
                            })
                          }
                          className={cn(
                            'cursor-pointer rounded-full px-3 py-1 text-[11px] font-semibold transition-colors',
                            selected
                              ? 'bg-[#CB333B] text-white shadow-2xs'
                              : 'border border-amber-300 bg-white text-amber-950 hover:bg-amber-100'
                          )}
                        >
                          {mins === 90
                            ? '90 min (Standard)'
                            : '75 min (Shortened Venue Curfew)'}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {rippleNote && (
                <div className="mx-5 mt-3 rounded-xl border border-[#F0B323]/50 bg-[#F0B323]/15 px-4 py-2.5 text-xs font-medium text-[#7A5800]">
                  ⏱️ {rippleNote}
                </div>
              )}
              <CardContent className="divide-y divide-gray-100 p-0">
                {batchSchedule.length === 0 ? (
                  <div className="p-6 text-center text-sm text-[#53565A]/70">
                    No schedule items for this day/session filter yet. Switch day tabs or select a mode above to refresh the Weekend Program.
                  </div>
                ) : (
                  batchSchedule.map((item) => (
                    <div
                      key={item.id}
                      className={cn(
                        'flex flex-col gap-3 px-5 py-4 transition-colors sm:flex-row sm:items-center sm:justify-between',
                        item.status === 'dialogue_active' && 'bg-[#F0B323]/12',
                        item.status === 'in_progress' && 'bg-[#CB333B]/5'
                      )}
                    >
                      <div className="flex items-start gap-3.5 min-w-0">
                        <div className="w-14 shrink-0 pt-0.5 text-xs font-semibold text-[#CB333B] tabular-nums">
                          {item.scheduledTime}
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            {item.talkCode && (
                              <EntityTagButton
                                variant="red"
                                target={{
                                  kind: 'info',
                                  title: `${item.talkCode} • ${item.activityTitle}`,
                                  category: `Day ${item.dayNumber} • ${item.scheduledTime}`,
                                  accentStrip: 'red',
                                  summary: `Presenter: ${item.presenterRole.replace('_', ' ')}${item.dialogueMinutes > 0 ? ` • ${item.dialogueMinutes} mins 10/10 Dialogue` : ''}.`,
                                }}
                              >
                                {item.talkCode}
                              </EntityTagButton>
                            )}
                            <p className="font-semibold text-[#53565A]">{item.activityTitle}</p>
                          </div>
                          <p className="mt-1 text-xs text-[#53565A]/75">
                            Presenter: <strong className="uppercase">{item.presenterRole.replace('_', ' ')}</strong>
                            {item.dialogueMinutes > 0 && ` • Dialogue Allocation: ${item.dialogueMinutes} mins`}
                          </p>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <Select
                          aria-label={`Status for ${item.activityTitle}`}
                          disabled={!canEdit}
                          value={item.status}
                          onChange={(e) => updateScheduleStatus(item.id, e.target.value as ScheduleStatus)}
                          className={cn(
                            'min-h-[40px] w-[195px] text-xs font-semibold',
                            item.status === 'done' && 'border-emerald-300 bg-emerald-50 text-emerald-800',
                            item.status === 'dialogue_active' && 'border-[#F0B323] bg-[#F0B323]/20 text-[#7A5800]',
                            item.status === 'in_progress' && 'border-[#CB333B]/40 bg-[#CB333B]/10 text-[#CB333B]'
                          )}
                        >
                          <option value="upcoming">Upcoming</option>
                          <option value="in_progress">Presentation Ongoing</option>
                          <option value="dialogue_active">Dialogue 10/10 Active</option>
                          <option value="done">Done</option>
                        </Select>
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          )}

          {/* ONSITE SUBTAB 2: ADAPTIVE CHECK-IN / COMMUTER LOGISTICS / VIRTUAL TECH */}
          {onsiteSubTab === 'checkin' && (
            <div className="space-y-4">
              {/* Virtual Platform & Off-Camera Dialogue Console */}
              {modeMeta.isVirtual && <VirtualTechConsole weekend={activeWeekend} />}

              {/* Commuter & Non-Residential Logistics Banner (Live-Out & 3RE) */}
              {!modeMeta.requiresLodging && !modeMeta.isVirtual && (
                <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 text-xs text-amber-950 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-semibold">
                      {modeMeta.icon} {modeMeta.label} — No Overnight Rooming Required
                    </p>
                    <p className="mt-0.5 text-amber-900/80">
                      {activeWeekend.parkingCapacity
                        ? `Parking: ${activeWeekend.parkingCapacity}`
                        : 'Parish hall commuter parking & daily attendance tracking active.'}
                      {activeWeekend.curfewTime ? ` • Evening Curfew: ${activeWeekend.curfewTime}` : ''}
                    </p>
                  </div>
                  <EntityTagButton
                    variant="yellow"
                    target={{
                      kind: 'info',
                      title: 'Rooming & Key Issuance Disabled',
                      category: modeMeta.label,
                      accentStrip: 'yellow',
                      summary:
                        'Non-residential Weekend formats track arrival and nametag issuance without overnight hotel room assignments.',
                    }}
                  >
                    Rooming Disabled
                  </EntityTagButton>
                </div>
              )}

              <Card accentStrip="yellow">
                <CardHeader className="flex-row items-center justify-between">
                  <div>
                    <CardTitle>{modeMeta.logisticsTabLabel}</CardTitle>
                    <CardDescription>
                      {modeMeta.isVirtual
                        ? 'Verify candidate couples online check-in, audio/video readiness, and registration settlement'
                        : modeMeta.requiresLodging
                          ? 'Mark couple arrivals, issue room keys & nametags, and settle on-site balances'
                          : 'Track commuter couple arrivals, issue nametags, and settle registration balances (no overnight rooming)'}
                    </CardDescription>
                  </div>
                  <EntityTagButton
                    variant="teal"
                    size="sm"
                    target={{
                      kind: 'info',
                      title: `${batchCandidates.filter((c) => c.checkedIn).length} / ${batchCandidates.length} ${modeMeta.isVirtual ? 'Online' : 'Arrived'}`,
                      category: `${activeWeekendName} Check-In`,
                      accentStrip: 'teal',
                      summary: 'Live arrival tracking for candidate couples registered in this Weekend batch.',
                    }}
                  >
                    {batchCandidates.filter((c) => c.checkedIn).length} / {batchCandidates.length}{' '}
                    {modeMeta.isVirtual ? 'Online' : 'Arrived'}
                  </EntityTagButton>
                </CardHeader>
                <CardContent className="divide-y divide-gray-100 p-0">
                  {batchCandidates.map((c) => {
                    const checkButtons = modeMeta.isVirtual
                      ? [
                          { field: 'checkedIn' as const, label: 'Online Joined' },
                          { field: 'nametagIssued' as const, label: 'AV & Tech Ready' },
                        ]
                      : modeMeta.requiresLodging
                        ? [
                            { field: 'checkedIn' as const, label: 'Arrived' },
                            { field: 'nametagIssued' as const, label: 'Nametag' },
                            { field: 'roomKeyIssued' as const, label: 'Room Key' },
                          ]
                        : [
                            { field: 'checkedIn' as const, label: 'Arrived' },
                            { field: 'nametagIssued' as const, label: 'Nametag' },
                          ];

                    return (
                      <div
                        key={c.id}
                        className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            {modeMeta.requiresLodging && (
                              <EntityTagButton
                                variant="red"
                                target={{
                                  kind: 'info',
                                  title: `Room ${c.roomNumber} — ${c.husbandNickname}❤️${c.wifeNickname}`,
                                  category: `${activeWeekend.venueName} Lodging`,
                                  accentStrip: 'red',
                                  summary: `Dietary: ${c.dietaryRestrictions} • Medical/Mobility: ${c.medicalMobilityNotes}`,
                                }}
                              >
                                Rm {c.roomNumber}
                              </EntityTagButton>
                            )}
                            <EntityTagButton
                              variant="default"
                              size="sm"
                              showChevron
                              target={{
                                kind: 'profile',
                                displayName: `${c.husbandNickname}❤️${c.wifeNickname}`,
                                fallbackParish: c.homeParish,
                                fallbackSubtitle: `Candidate Couple • ${activeWeekendName}`,
                              }}
                            >
                              {c.husbandNickname}❤️{c.wifeNickname}
                            </EntityTagButton>
                          </div>
                          <p className="mt-0.5 text-xs text-[#53565A]/75">
                            {c.homeParish} • Balance:{' '}
                            <strong className={c.regFeeStatus === 'paid' ? 'text-emerald-700' : 'text-[#CB333B]'}>
                              {formatPHP(Math.max(0, 12000 - c.amountPaid))}
                            </strong>
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {checkButtons.map((chk) => {
                            const active = c[chk.field];
                            return (
                              <button
                                key={chk.field}
                                type="button"
                                disabled={!canEdit}
                                onClick={() => toggleCandidateCheckIn(c.id, chk.field)}
                                className={cn(
                                  'inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-1 text-xs font-medium transition-colors',
                                  active
                                    ? 'border-[#00A3AD] bg-[#00A3AD] text-white'
                                    : 'border-gray-200 bg-white text-[#53565A] hover:bg-[#FAFAF8]'
                                )}
                              >
                                {active ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Circle className="h-3.5 w-3.5" />}
                                {chk.label}
                              </button>
                            );
                          })}
                          {c.regFeeStatus !== 'paid' && canEdit && (
                            <Button
                              size="sm"
                              variant="gold"
                              onClick={() => updateCandidatePayment(c.id, 'paid', 12000)}
                            >
                              Mark Paid (₱12k)
                            </Button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </CardContent>
              </Card>
            </div>
          )}

          {/* ONSITE SUBTAB 3: TEAM PRIEST LITURGICAL & SACRISTY CHECKLIST */}
          {onsiteSubTab === 'liturgy' && (
            <Card accentStrip="teal">
              <CardHeader className="flex-row items-center justify-between">
                <div>
                  <CardTitle>Liturgical & Sacristy Preparation Checklist</CardTitle>
                  <CardDescription>
                    Mass vestments, hosts, wine, Roman Missal, and quiet reconciliation room preparation for Team Priest
                  </CardDescription>
                </div>
                <EntityTagButton
                  variant="teal"
                  size="sm"
                  target={{
                    kind: 'info',
                    title: 'Liturgical & Sacristy Preparation',
                    category: `${batchLiturgy.filter((l) => l.ready).length} / ${batchLiturgy.length} Ready`,
                    accentStrip: 'teal',
                    summary: 'Checklist of vestments, hosts, wine, Roman Missal, and reconciliation room setup for the Team Priest.',
                  }}
                >
                  {batchLiturgy.filter((l) => l.ready).length} / {batchLiturgy.length} Ready
                </EntityTagButton>
              </CardHeader>
              <CardContent className="divide-y divide-gray-100 p-0">
                {batchLiturgy.map((item) => (
                  <div
                    key={item.id}
                    role="button"
                    tabIndex={canEdit ? 0 : -1}
                    onClick={() => canEdit && toggleLiturgyChecklist(item.id)}
                    onKeyDown={(e) => {
                      if (canEdit && (e.key === 'Enter' || e.key === ' ')) {
                        e.preventDefault();
                        toggleLiturgyChecklist(item.id);
                      }
                    }}
                    className={cn(
                      'flex w-full items-center justify-between gap-4 px-5 py-4 text-left hover:bg-[#FAFAF8]',
                      canEdit ? 'cursor-pointer' : 'cursor-default'
                    )}
                  >
                    <div className="flex items-start gap-3">
                      {item.ready ? (
                        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#00A3AD]" />
                      ) : (
                        <Circle className="mt-0.5 h-5 w-5 shrink-0 text-gray-300" />
                      )}
                      <div>
                        <EntityTagButton
                          variant="yellow"
                          className="mb-1"
                          target={{
                            kind: 'info',
                            title: item.item,
                            category: item.category,
                            accentStrip: 'yellow',
                            summary: `Status: ${item.ready ? 'Prepared' : 'Pending'} for ${activeWeekendName}.`,
                          }}
                        >
                          {item.category}
                        </EntityTagButton>
                        <p className={cn('text-sm font-medium text-[#53565A]', item.ready && 'line-through opacity-60')}>
                          {item.item}
                        </p>
                      </div>
                    </div>
                    <EntityTagButton
                      variant={item.ready ? 'emerald' : 'orange'}
                      target={{
                        kind: 'info',
                        title: item.item,
                        category: item.category,
                        accentStrip: item.ready ? 'teal' : 'orange',
                        summary: item.ready ? 'Item is marked prepared for liturgy.' : 'Item is pending preparation.',
                      }}
                    >
                      {item.ready ? 'Prepared' : 'Pending'}
                    </EntityTagButton>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          {/* Sunday Afternoon Twin-Event Engine (Parallel Run-Sheet & Community Track) */}
          <SundayProgramCard weekend={activeWeekend} />
        </div>
      )}

      {/* ==================================================================== */}
      {/* PHASE 3: POST-WEEKEND SALUBONG, GRADUATION & P&L CLOSEOUT            */}
      {/* ==================================================================== */}
      {phase === 'post' && (
        <div className="space-y-6">
          <SundayProgramCard weekend={activeWeekend} />

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Sunday Salubong & 4th-Night Continuity Coordination */}
          <Card accentStrip="yellow">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-[#F0B323]" />
                Sunday Salubong & 4th-Night Coordination
              </CardTitle>
              <CardDescription>
                Closing Mass welcome crowd, holding room, family flowers, banners, and Gifted to Give LCDJ enrollment
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {batchSalubong.map((task) => (
                <div
                  key={task.id}
                  role="button"
                  tabIndex={canEdit ? 0 : -1}
                  onClick={() => canEdit && toggleSalubongTask(task.id)}
                  onKeyDown={(e) => {
                    if (canEdit && (e.key === 'Enter' || e.key === ' ')) {
                      e.preventDefault();
                      toggleSalubongTask(task.id);
                    }
                  }}
                  className={cn(
                    'flex w-full items-start justify-between gap-3 rounded-xl border border-gray-100 bg-[#FAFAF8] p-3.5 text-left hover:bg-gray-50',
                    canEdit ? 'cursor-pointer' : 'cursor-default'
                  )}
                >
                  <div className="flex items-start gap-2.5">
                    {task.completed ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#00A3AD]" />
                    ) : (
                      <Circle className="mt-0.5 h-4 w-4 shrink-0 text-gray-300" />
                    )}
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <EntityTagButton
                          variant="red"
                          target={{
                            kind: 'info',
                            title: task.task,
                            category: `Salubong Area • ${task.area}`,
                            accentStrip: 'red',
                            summary: `Assigned to ${task.assignedTo}. Status: ${task.completed ? 'Completed' : 'Pending'}.`,
                          }}
                        >
                          {task.area}
                        </EntityTagButton>
                        <EntityTagButton
                          variant="default"
                          target={{
                            kind: 'profile',
                            displayName: task.assignedTo,
                            fallbackSubtitle: `Salubong • ${task.area}`,
                          }}
                        >
                          {task.assignedTo}
                        </EntityTagButton>
                      </div>
                      <p className={cn('text-xs font-medium text-[#53565A]', task.completed && 'line-through opacity-60')}>
                        {task.task}
                      </p>
                    </div>
                  </div>
                </div>
              ))}

              <div className="pt-2">
                <Link
                  href="/structure"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#CB333B] hover:underline"
                >
                  Proceed to Pillar 4: Structure <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </CardContent>
          </Card>

          {/* Automatic Graduation to Encountered Couples Directory */}
          <Card accentStrip="teal">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <GraduationCap className="h-5 w-5 text-[#00A3AD]" />
                Graduate Couples to Community Directory
              </CardTitle>
              <CardDescription>
                One-click graduation into the permanent Encountered Couples Directory under {activeWeekendName} &amp; Love Circle assignment
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {batchCandidates.map((c) => {
                const selectedCircle = gradCircleMap[c.id] ?? loveCircles[0]?.id ?? 'lc-1';
                return (
                  <div
                    key={c.id}
                    className="flex flex-col gap-2.5 rounded-xl border border-gray-100 bg-[#FAFAF8] p-3.5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <EntityTagButton
                        variant="default"
                        size="sm"
                        showChevron
                        target={{
                          kind: 'profile',
                          displayName: `${c.husbandNickname}❤️${c.wifeNickname}`,
                          fallbackParish: c.homeParish,
                          fallbackSubtitle: `${activeWeekendName} Graduate`,
                        }}
                      >
                        {c.husbandNickname}❤️{c.wifeNickname}
                      </EntityTagButton>
                      <p className="text-xs text-[#53565A]/70 truncate">{c.homeParish}</p>
                    </div>
                    {c.graduatedToDirectory ? (
                      <EntityTagButton
                        variant="teal"
                        target={{
                          kind: 'weekend',
                          weekendId: activeWeekend.id,
                          weekendDate: activeWeekend.startDate,
                          batchNumber: activeWeekend.batchNumber,
                        }}
                      >
                        ✓ In Directory ({activeWeekendName})
                      </EntityTagButton>
                    ) : (
                      <div className="flex items-center gap-2">
                        <Select
                          aria-label={`Assign Love Circle for ${c.husbandNickname}❤️${c.wifeNickname}`}
                          value={selectedCircle}
                          onChange={(e) => setGradCircleMap((m) => ({ ...m, [c.id]: e.target.value }))}
                          className="min-h-[36px] w-44 py-1 text-xs"
                        >
                          {loveCircles.map((lc) => (
                            <option key={lc.id} value={lc.id}>
                              {lc.name}
                            </option>
                          ))}
                        </Select>
                        <Button
                          size="sm"
                          variant="teal"
                          disabled={!canEdit}
                          onClick={() => graduateCandidateToDirectory(c.id, selectedCircle)}
                        >
                          Graduate
                        </Button>
                      </div>
                    )}
                  </div>
                );
              })}
            </CardContent>
          </Card>
          </div>
        </div>
      )}

      {/* 1:1 Candidate–Prayer Couple Matcher & Anonymous Talk 12 Love Offering Ledger */}
      {activeWeekend && (
        <PrayerVigilAndOfferingCard weekendId={activeWeekend.id} canManage={canEdit} />
      )}

      {/* Candidate Care & Hospitality Pop-Up Modal (Card-to-Modal with RBAC Masking) */}
      {(() => {
        const selectedCandidate =
          candidates.find((c) => c.id === activeCandidateId) ?? null;
        const selectedPrayerMatch = selectedCandidate
          ? candidatePrayerMatches.find((m) => m.candidateId === selectedCandidate.id)
          : null;

        return (
          <UniversalCardModal
            open={Boolean(selectedCandidate)}
            onOpenChange={(open) => {
              if (!open) {
                setEditingCandidate(false);
                setActiveCandidateId(null);
              }
            }}
            modalType="candidate"
            entityId={selectedCandidate?.id}
            entityCategory="Pillar 1 • Candidate Care & Hospitality"
            title={
              selectedCandidate
                ? `${selectedCandidate.husbandNickname} ❤️ ${selectedCandidate.wifeNickname}`
                : 'candidate couple'
            }
            subtitle={
              selectedCandidate
                ? `${selectedCandidate.husbandName} & ${selectedCandidate.wifeName} • ${selectedCandidate.homeParish}`
                : undefined
            }
            canEdit={candidatePerms.canEdit}
            isEditing={editingCandidate}
            onStartEdit={() => {
              if (!selectedCandidate) return;
              setCandDraft({
                contactNumber: selectedCandidate.contactNumber ?? '',
                dietaryRestrictions: selectedCandidate.dietaryRestrictions ?? 'None',
                medicalMobilityNotes: selectedCandidate.medicalMobilityNotes ?? 'None',
                roomNumber: selectedCandidate.roomNumber ?? '',
                sponsorCouple: selectedCandidate.sponsorCouple ?? '',
                prayerCouple: selectedPrayerMatch?.prayerCoupleDisplayName ?? '',
                pipelineStage: selectedCandidate.pipelineStage,
              });
              setEditingCandidate(true);
            }}
            editLabel="Edit Candidate Care"
          >
            {selectedCandidate && (
              <div className="space-y-4 text-xs">
                {!editingCandidate ? (
                  <>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <div className="rounded-xl border border-slate-200 bg-[#FAFAF8] p-3">
                        <p className="text-[11px] text-slate-500">Sponsoring Couple</p>
                        <p className="mt-1 font-semibold text-[#53565A]">
                          {selectedCandidate.sponsorCouple}
                        </p>
                      </div>
                      <div className="rounded-xl border border-slate-200 bg-[#FAFAF8] p-3">
                        <p className="text-[11px] text-slate-500">Room Assignment</p>
                        <p className="mt-1 font-mono font-bold text-[#CB333B]">
                          {selectedCandidate.roomNumber || 'TBA'}
                        </p>
                      </div>
                      <div className="rounded-xl border border-slate-200 bg-[#FAFAF8] p-3">
                        <p className="text-[11px] text-slate-500">1:1 Prayer Couple</p>
                        <p className="mt-1 font-semibold text-[#007a82]">
                          {selectedPrayerMatch?.prayerCoupleDisplayName || 'Not yet matched'}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <div className="rounded-xl border border-slate-200 bg-white p-3">
                        <p className="text-[11px] text-slate-500">Dietary Needs</p>
                        <p className="mt-1 font-semibold text-[#53565A]">
                          {candidatePerms.canViewSensitive
                            ? selectedCandidate.dietaryRestrictions || 'None'
                            : MASKED_VALUE}
                        </p>
                      </div>
                      <div className="rounded-xl border border-slate-200 bg-white p-3">
                        <p className="text-[11px] text-slate-500">Mobility / Medical Care</p>
                        <p className="mt-1 font-semibold text-[#53565A]">
                          {candidatePerms.canViewSensitive
                            ? selectedCandidate.medicalMobilityNotes || 'None'
                            : MASKED_VALUE}
                        </p>
                      </div>
                      <div className="rounded-xl border border-slate-200 bg-white p-3">
                        <p className="text-[11px] text-slate-500">Emergency Contact</p>
                        <p className="mt-1 font-mono font-semibold text-[#53565A]">
                          {candidatePerms.canViewSensitive
                            ? selectedCandidate.contactNumber || '—'
                            : MASKED_VALUE}
                        </p>
                      </div>
                    </div>
                  </>
                ) : (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      updateCandidateMinorDetails(selectedCandidate.id, {
                        contactNumber: candDraft.contactNumber.trim(),
                        dietaryRestrictions: candDraft.dietaryRestrictions.trim() || 'None',
                        medicalMobilityNotes: candDraft.medicalMobilityNotes.trim() || 'None',
                        roomNumber: candDraft.roomNumber.trim(),
                        sponsorCouple: candDraft.sponsorCouple.trim(),
                      });
                      updateCandidatePipelineStage(selectedCandidate.id, candDraft.pipelineStage);
                      if (candDraft.prayerCouple.trim()) {
                        const prof = communityProfiles.find(
                          (p) =>
                            p.displayName.toLowerCase() ===
                            candDraft.prayerCouple.trim().toLowerCase()
                        );
                        upsertCandidatePrayerMatch({
                          weekendId: selectedCandidate.weekendId,
                          candidateId: selectedCandidate.id,
                          prayerProfileId: prof?.id,
                          prayerCoupleDisplayName: candDraft.prayerCouple.trim(),
                        });
                      }
                      setEditingCandidate(false);
                    }}
                    className="space-y-3"
                  >
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block font-semibold text-slate-700">Room #</label>
                        <Input
                          value={candDraft.roomNumber}
                          onChange={(e) =>
                            setCandDraft((d) => ({ ...d, roomNumber: e.target.value }))
                          }
                        />
                      </div>
                      <div>
                        <label className="mb-1 block font-semibold text-slate-700">
                          Journey Step
                        </label>
                        <Select
                          value={candDraft.pipelineStage}
                          onChange={(e) =>
                            setCandDraft((d) => ({
                              ...d,
                              pipelineStage: e.target.value as CandidatePipelineStage,
                            }))
                          }
                        >
                          {PIPELINE_STAGES.map((st) => (
                            <option key={st.key} value={st.key}>
                              {st.label}
                            </option>
                          ))}
                        </Select>
                      </div>
                      <div>
                        <label className="mb-1 block font-semibold text-slate-700">
                          Dietary Restrictions
                        </label>
                        <Input
                          value={candDraft.dietaryRestrictions}
                          onChange={(e) =>
                            setCandDraft((d) => ({ ...d, dietaryRestrictions: e.target.value }))
                          }
                        />
                      </div>
                      <div>
                        <label className="mb-1 block font-semibold text-slate-700">
                          Medical / Mobility Care Notes
                        </label>
                        <Input
                          value={candDraft.medicalMobilityNotes}
                          onChange={(e) =>
                            setCandDraft((d) => ({ ...d, medicalMobilityNotes: e.target.value }))
                          }
                        />
                      </div>
                      <div>
                        <label className="mb-1 block font-semibold text-slate-700">
                          Emergency Contact Phone
                        </label>
                        <Input
                          value={candDraft.contactNumber}
                          onChange={(e) =>
                            setCandDraft((d) => ({ ...d, contactNumber: e.target.value }))
                          }
                        />
                      </div>
                      <div>
                        <label className="mb-1 block font-semibold text-slate-700">
                          1:1 Prayer Couple Match
                        </label>
                        <Input
                          value={candDraft.prayerCouple}
                          onChange={(e) =>
                            setCandDraft((d) => ({ ...d, prayerCouple: e.target.value }))
                          }
                          placeholder="e.g., Dado❤️Cory Hipolito"
                        />
                      </div>
                    </div>
                    <div className="flex justify-end gap-2 pt-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => setEditingCandidate(false)}
                      >
                        Cancel
                      </Button>
                      <Button type="submit" size="sm" variant="primary">
                        Save Candidate Care
                      </Button>
                    </div>
                  </form>
                )}
              </div>
            )}
          </UniversalCardModal>
        );
      })()}
    </div>
  );
}
