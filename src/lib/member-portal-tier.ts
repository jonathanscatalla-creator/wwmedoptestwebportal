import { format, parseISO } from 'date-fns';
import { SEED_WEEKENDS } from '@/lib/seed-data';
import { formatWeekendName } from '@/lib/utils';
import { formatCoupleName } from '@/lib/formatters';
import {
  getTestRolePreset,
  resolveActiveVocation,
  resolveHasWrittenTalks,
  type TestRolePresetId,
} from '@/lib/testing-roles';
import type { MemberPortalEventItem } from '@/components/calendar/MemberEventsCalendarModal';
import type {
  CommunityEvent,
  CommunityProfile,
  DeeperWeekendParticipant,
  DeeperWeekendRecord,
  LoveCircle,
  PresentingTeamManifest,
  RookieWeekendRecord,
  TeamRoleType,
  UserRole,
  WeekendBatch,
  WeekendPreTeamDiscernmentVote,
  WeekendTeamAssignment,
} from '@/types/communio';

export type MemberPortalTier =
  | 'presenting_team'
  | 'discerned_pre_team'
  | 'encountered_member';

export interface PresentingTeamAssignmentInfo {
  weekend: WeekendBatch;
  roleType: TeamRoleType;
  roleLabel: string;
  dateLabel: string;
  shortDateLabel: string;
}

export interface PresentingTeamEncouragementState {
  variant: 'past_presenter' | 'rookie_commissioned' | 'booked_upcoming' | 'priest_needs_talks' | 'priest_update_talks';
  headline: string;
  encouragementCopy: string;
  bookedPill: string | null;
  lastServed: PresentingTeamAssignmentInfo | null;
  nextBooked: PresentingTeamAssignmentInfo | null;
  defaultRoleLabel: string;
  isClergy: boolean;
  hasWrittenTalks: boolean;
  qualifiedSets: ('set_1' | 'set_2' | 'set_3')[];
  ao2019UpdatedSets: ('set_1' | 'set_2' | 'set_3')[];
  isWorkshopper: boolean;
}

export interface PreTeamFormationStepState {
  currentStepLabel: 'Kick-Off 1' | 'Kick-Off 2' | 'Deeper Weekend' | 'Talk Writing';
  encouragementCopy: string;
  milestones: {
    key: 'marriage' | 'dialogue_10_10' | 'ko1' | 'ko2' | 'deeper';
    label: string;
    completed: boolean;
    detail?: string;
  }[];
  assignedWorkshopper: string | null;
  talkSetLabel: string | null;
  talksCompletedCount: number;
  deeperDateLabel: string | null;
  deeperVenue: string | null;
  readinessSummary: string;
}

export interface EncounteredMemberLoveCircleState {
  originalWeekendDateLabel: string;
  encouragementCopy: string;
  loveCircle: LoveCircle | null;
  nextGatheringLabel: string | null;
  currentLcdjTopic: string | null;
  isBridged: boolean;
}

export interface ResolvedMemberPortalContext {
  tier: MemberPortalTier;
  isClergy: boolean;
  displayName: string;
  presentingTeam: PresentingTeamEncouragementState;
  preTeam: PreTeamFormationStepState;
  encountered: EncounteredMemberLoveCircleState;
}

export function formatTeamRoleLabel(roleType: TeamRoleType): string {
  switch (roleType) {
    case 'set_1':
      return 'Set 1';
    case 'set_2':
      return 'Set 2';
    case 'set_3_mentor':
      return 'Set 3';
    case 'presenting_priest':
      return 'Presenting Priest';
    case 'coordinators':
      return 'Coordinating Couple';
    case 'bell_ringer':
      return 'Bell Ringer';
    case 'sacristan':
      return 'Sacristan';
    case 'registration_team':
      return 'Registration Team';
    default:
      return 'Presenting Team';
  }
}

export function formatReadableDate(dateStr?: string | null): string {
  if (!dateStr) return '';
  try {
    const parsed = parseISO(dateStr);
    if (Number.isNaN(parsed.getTime())) return dateStr;
    return format(parsed, 'MMM d, yyyy');
  } catch {
    return dateStr;
  }
}

export function formatShortMonthDay(dateStr?: string | null): string {
  if (!dateStr) return '';
  try {
    const parsed = parseISO(dateStr);
    if (Number.isNaN(parsed.getTime())) return dateStr;
    return format(parsed, 'MMM d');
  } catch {
    return dateStr;
  }
}

function normalizeText(value?: string | null): string {
  return (value ?? '')
    .toLowerCase()
    .replace(/[❤️&+.,\-/()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function profileMatchesName(
  profile: CommunityProfile | null | undefined,
  candidateName?: string | null
): boolean {
  if (!profile || !candidateName) return false;
  const hay = normalizeText(candidateName);
  if (!hay) return false;

  const checks: string[] = [];
  if (profile.displayName) checks.push(normalizeText(profile.displayName));
  if (profile.clergyFullName) checks.push(normalizeText(profile.clergyFullName));
  if (profile.clergyNickname) checks.push(normalizeText(profile.clergyNickname));

  const hFirst = normalizeText(profile.husbandNickname || profile.husbandFirstName);
  const wFirst = normalizeText(profile.wifeNickname || profile.wifeFirstName);
  const lastName = normalizeText(profile.husbandLastName || profile.wifeLastName);

  if (hFirst && wFirst) {
    checks.push(`${hFirst} ${wFirst}`);
    if (lastName) checks.push(`${hFirst} ${wFirst} ${lastName}`);
  }
  if (lastName && lastName.length >= 3 && hay.includes(lastName)) {
    if ((hFirst && hay.includes(hFirst)) || (wFirst && hay.includes(wFirst))) {
      return true;
    }
  }

  return checks.some((needle) => needle.length >= 3 && (hay.includes(needle) || needle.includes(hay)));
}

function collectAssignmentsForProfile(
  profile: CommunityProfile | null | undefined,
  weekends: WeekendBatch[],
  weekendTeams: WeekendTeamAssignment[]
): PresentingTeamAssignmentInfo[] {
  const weekendMap = new Map<string, WeekendBatch>();
  for (const w of SEED_WEEKENDS) weekendMap.set(w.id, w);
  for (const w of weekends) weekendMap.set(w.id, w);

  const results: PresentingTeamAssignmentInfo[] = [];
  const seenKey = new Set<string>();

  const pushMatch = (weekend: WeekendBatch, roleType: TeamRoleType) => {
    const key = `${weekend.id}:${roleType}`;
    if (seenKey.has(key)) return;
    seenKey.add(key);
    results.push({
      weekend,
      roleType,
      roleLabel: formatTeamRoleLabel(roleType),
      dateLabel: formatReadableDate(weekend.startDate),
      shortDateLabel: formatShortMonthDay(weekend.startDate),
    });
  };

  for (const row of weekendTeams) {
    if (!profileMatchesName(profile, row.coupleOrPriestName)) continue;
    const wk = weekendMap.get(row.weekendId);
    if (!wk) continue;
    pushMatch(wk, row.roleType);
  }

  for (const wk of weekendMap.values()) {
    if (profileMatchesName(profile, wk.presentingCouple1)) pushMatch(wk, 'set_1');
    if (profileMatchesName(profile, wk.presentingCouple2)) pushMatch(wk, 'set_2');
    if (profileMatchesName(profile, wk.presentingCouple3)) pushMatch(wk, 'set_3_mentor');
    if (profileMatchesName(profile, wk.presentingPriest)) pushMatch(wk, 'presenting_priest');
  }

  return results;
}

export function resolveMemberPortalContext(params: {
  activeRole: UserRole;
  testRolePresetId?: TestRolePresetId | null;
  forcedTier?: MemberPortalTier;
  profile: CommunityProfile | null | undefined;
  weekends: WeekendBatch[];
  weekendTeams: WeekendTeamAssignment[];
  presentingTeamsManifest: PresentingTeamManifest[];
  deeperWeekends: DeeperWeekendRecord[];
  deeperWeekendParticipants: DeeperWeekendParticipant[];
  weekendPreTeamDiscernments: WeekendPreTeamDiscernmentVote[];
  rookieWeekendRecords: RookieWeekendRecord[];
  loveCircles: LoveCircle[];
  originalWeekend?: WeekendBatch | null;
}): ResolvedMemberPortalContext {
  const {
    activeRole,
    testRolePresetId,
    forcedTier,
    profile,
    weekends,
    weekendTeams,
    presentingTeamsManifest,
    deeperWeekends,
    deeperWeekendParticipants,
    weekendPreTeamDiscernments,
    rookieWeekendRecords,
    loveCircles,
    originalWeekend,
  } = params;

  const activePreset = getTestRolePreset(testRolePresetId);
  const isClergy =
    resolveActiveVocation({ testRolePresetId, activeRole, profile }) === 'religious';
  const hasWrittenTalks = resolveHasWrittenTalks({ testRolePresetId, profile });
  const displayName = formatCoupleName(
    activePreset?.personaName ||
      profile?.displayName ||
      profile?.clergyFullName ||
      profile?.clergyNickname ||
      'WWME Member'
  );

  // Match records in Pillar 2 collections
  const manifestRecord =
    presentingTeamsManifest.find(
      (m) =>
        (profile?.id && m.profileId === profile.id) ||
        profileMatchesName(profile, m.displayName)
    ) ?? null;

  const deeperParticipant =
    deeperWeekendParticipants.find(
      (d) =>
        (profile?.id && d.profileId === profile.id) ||
        profileMatchesName(profile, d.participantName)
    ) ?? null;

  const linkedDeeperWeekend = deeperParticipant
    ? deeperWeekends.find((dw) => dw.id === deeperParticipant.deeperWeekendId) ?? null
    : null;

  const discernmentVote =
    weekendPreTeamDiscernments.find(
      (v) =>
        v.vote === 'discern_yes' &&
        Boolean(profile?.id && v.candidateId === profile.id)
    ) ?? null;

  const rookieRecord =
    rookieWeekendRecords.find(
      (r) =>
        (profile?.id && r.presentingProfileId === profile.id) ||
        profileMatchesName(profile, r.presentingCoupleName)
    ) ?? null;

  // Assignments for Tier A
  const allAssignments = collectAssignmentsForProfile(profile, weekends, weekendTeams);
  const todayKey = new Date().toISOString().slice(0, 10);

  const pastAssignments = allAssignments
    .filter((a) => a.weekend.status === 'completed' || a.weekend.endDate < todayKey)
    .sort((a, b) => b.weekend.startDate.localeCompare(a.weekend.startDate));

  const upcomingAssignments = allAssignments
    .filter((a) => a.weekend.status !== 'completed' && a.weekend.endDate >= todayKey)
    .sort((a, b) => a.weekend.startDate.localeCompare(b.weekend.startDate));

  const lastServed = pastAssignments[0] ?? null;
  const nextBooked = upcomingAssignments[0] ?? null;

  const qualifiedSets: ('set_1' | 'set_2' | 'set_3')[] = profile?.qualifiedTalkSets?.length
    ? profile.qualifiedTalkSets
    : isClergy
    ? []
    : manifestRecord?.status === 'active_presenter'
    ? ['set_1']
    : [];

  const ao2019UpdatedSets: ('set_1' | 'set_2' | 'set_3')[] =
    profile?.ao2019UpdatedSets ?? [];

  const isWorkshopper =
    profile?.workshopperStatus === 'facilitator' ||
    profile?.workshopperStatus === 'attended';

  const defaultRoleLabel = isClergy
    ? 'Presenting Priest'
    : qualifiedSets.includes('set_3')
    ? 'Set 3'
    : qualifiedSets.includes('set_2')
    ? 'Set 2'
    : 'Set 1';

  // Determine Presenting Team status
  const isCommissionedPresenter =
    activeRole === 'presenting_team' ||
    profile?.memberStatus === 'presenter' ||
    profile?.presentingTeamStatus === 'active_dop' ||
    profile?.presentingTeamStatus === 'active_bicol' ||
    manifestRecord?.status === 'active_presenter' ||
    qualifiedSets.length > 0 ||
    allAssignments.some(
      (a) =>
        a.roleType === 'set_1' ||
        a.roleType === 'set_2' ||
        a.roleType === 'set_3_mentor' ||
        a.roleType === 'presenting_priest'
    );

  // Determine Discerned Pre-Team status
  const isDiscernedPreTeam =
    !isCommissionedPresenter &&
    (profile?.presentingTeamStatus === 'pre_team' ||
      Boolean(profile?.preTeamStatus) ||
      Boolean(
        manifestRecord &&
          manifestRecord.status !== 'active_presenter' &&
          manifestRecord.status !== 'de_teamed'
      ) ||
      Boolean(deeperParticipant) ||
      Boolean(discernmentVote) ||
      Boolean(rookieRecord && rookieRecord.evaluationStatus !== 'completed_passed'));

  // AUTOMATIC PRIEST PRESENTING TEAM RULE:
  // All Priests (vocation === 'priest' / isClergy) are ALWAYS Tier A (Presenting Team) — never Tier B or C.
  const tier: MemberPortalTier = isClergy
    ? 'presenting_team'
    : forcedTier ??
      activePreset?.memberTierOverride ??
      (isCommissionedPresenter
        ? 'presenting_team'
        : isDiscernedPreTeam
        ? 'discerned_pre_team'
        : 'encountered_member');

  // Build Tier A Encouragement Copy (including Automatic Priest talk-writing / update states)
  let ptVariant: PresentingTeamEncouragementState['variant'];
  let ptHeadline: string;
  let ptCopy: string;
  let bookedPill: string | null = null;

  if (isClergy && !hasWrittenTalks) {
    ptVariant = 'priest_needs_talks';
    ptHeadline = 'start writing your priest talks';
    ptCopy =
      'Welcome to the Presenting Team, Father! Every encountered Priest belongs to the Presenting Team. Begin writing your AO2019 priest talks or connect with a Workshopper couple to walk alongside you.';
  } else if (isClergy && hasWrittenTalks && !nextBooked) {
    ptVariant = 'priest_update_talks';
    ptHeadline = 'refresh your talks & serve a weekend';
    ptCopy =
      'Thank you for your priestly witness! Review and update your current AO2019 talks, and book an upcoming Diocese of Parañaque Weekend as Presenting Priest.';
  } else if (nextBooked) {
    ptVariant = 'booked_upcoming';
    bookedPill = `Booked: ${nextBooked.shortDateLabel} · ${nextBooked.roleLabel}`;
    ptHeadline = 'your upcoming weekend ministry';
    if (lastServed) {
      ptCopy = `Thanks for giving the Weekend last ${lastServed.dateLabel} as ${lastServed.roleLabel}! You're all set for your next Weekend—manage your prep or volunteer for another date.`;
    } else {
      ptCopy = `You're commissioned and ready to share your story! Manage your upcoming ${nextBooked.roleLabel} Weekend or check your prep anytime.`;
    }
  } else if (lastServed) {
    ptVariant = 'past_presenter';
    ptHeadline = 'thank you for sharing your story';
    ptCopy = `Thanks for giving the Weekend last ${lastServed.dateLabel} as ${lastServed.roleLabel}! Book another Weekend.`;
  } else {
    ptVariant = 'rookie_commissioned';
    ptHeadline = 'ready for your rookie weekend';
    ptCopy = `You're commissioned and ready to share your story! Book your first Weekend as ${defaultRoleLabel}.`;
  }

  const presentingTeam: PresentingTeamEncouragementState = {
    variant: ptVariant,
    headline: ptHeadline,
    encouragementCopy: ptCopy,
    bookedPill,
    lastServed,
    nextBooked,
    defaultRoleLabel,
    isClergy,
    hasWrittenTalks,
    qualifiedSets,
    ao2019UpdatedSets,
    isWorkshopper,
  };

  // Build Tier B (Discerned Pre-Team) Formation Milestones
  const ko1Done =
    Boolean(deeperParticipant?.kickoff1Attended) ||
    profile?.preTeamStatus === 'kickoff_1_completed' ||
    profile?.preTeamStatus === 'kickoff_2_completed' ||
    profile?.preTeamStatus === 'endorsed_to_net' ||
    profile?.preTeamStatus === 'deeper_completed' ||
    manifestRecord?.status === 'deeper_scheduled' ||
    manifestRecord?.status === 'deeper_completed' ||
    manifestRecord?.status === 'writing_set_1' ||
    manifestRecord?.status === 'writing_set_2' ||
    manifestRecord?.status === 'writing_set_3';

  const ko2Done =
    Boolean(deeperParticipant?.kickoff2Attended) ||
    profile?.preTeamStatus === 'kickoff_2_completed' ||
    profile?.preTeamStatus === 'endorsed_to_net' ||
    profile?.preTeamStatus === 'deeper_completed' ||
    manifestRecord?.status === 'deeper_scheduled' ||
    manifestRecord?.status === 'deeper_completed' ||
    manifestRecord?.status === 'writing_set_1' ||
    manifestRecord?.status === 'writing_set_2' ||
    manifestRecord?.status === 'writing_set_3';

  const deeperDone =
    deeperParticipant?.attendanceStatus === 'attended_commissioned' ||
    profile?.preTeamStatus === 'deeper_completed' ||
    Boolean(profile?.deeperWeekendDate) ||
    Boolean(manifestRecord?.deeperWeekendDate) ||
    manifestRecord?.status === 'deeper_completed' ||
    manifestRecord?.status === 'writing_set_1' ||
    manifestRecord?.status === 'writing_set_2' ||
    manifestRecord?.status === 'writing_set_3';

  let currentStepLabel: PreTeamFormationStepState['currentStepLabel'] = 'Kick-Off 1';
  if (deeperDone) {
    currentStepLabel = 'Talk Writing';
  } else if (ko2Done) {
    currentStepLabel = 'Deeper Weekend';
  } else if (ko1Done) {
    currentStepLabel = 'Kick-Off 2';
  }

  const rawWorkshopper =
    manifestRecord?.assignedWorkshopperCouple ||
    deeperParticipant?.assignedWorkshopperCouple ||
    rookieRecord?.workshopperCouple ||
    null;
  const assignedWorkshopper = rawWorkshopper ? formatCoupleName(rawWorkshopper) : null;

  const talkSetKey =
    manifestRecord?.currentSetWriting && manifestRecord.currentSetWriting !== 'none'
      ? manifestRecord.currentSetWriting
      : profile?.writingTalkSet ?? (isClergy ? null : deeperDone ? 'set_1' : null);

  const talkSetLabel = isClergy
    ? 'Presenting Priest Outlines (AO 2019)'
    : talkSetKey === 'set_3'
    ? 'Set 3 Outlines (AO 2019)'
    : talkSetKey === 'set_2'
    ? 'Set 2 Outlines (AO 2019)'
    : talkSetKey === 'set_1'
    ? 'Set 1 Outlines (AO 2019)'
    : null;

  const talksCompletedCount = manifestRecord?.talksCompletedCount ?? 0;
  const deeperDateRaw =
    profile?.deeperWeekendDate ||
    manifestRecord?.deeperWeekendDate ||
    linkedDeeperWeekend?.startDate ||
    null;
  const deeperDateLabel = deeperDateRaw ? formatReadableDate(deeperDateRaw) : null;
  const deeperVenue =
    profile?.deeperVenue ||
    manifestRecord?.deeperWeekendVenue ||
    linkedDeeperWeekend?.venueName ||
    null;

  const preTeam: PreTeamFormationStepState = {
    currentStepLabel,
    encouragementCopy: `Thank you for saying yes to sharing your story! You're currently on ${currentStepLabel}.`,
    milestones: [
      {
        key: 'marriage',
        label: isClergy ? 'Vocation' : 'Marriage',
        completed: true,
        detail: isClergy ? 'Ordained / Professed ministry' : 'Catholic sacramental marriage',
      },
      {
        key: 'dialogue_10_10',
        label: '10/10',
        completed: true,
        detail: 'Daily 10/10 dialogue practice',
      },
      {
        key: 'ko1',
        label: 'KO1',
        completed: ko1Done,
        detail: ko1Done ? 'Kick-Off 1 completed' : 'Upcoming formation session',
      },
      {
        key: 'ko2',
        label: 'KO2',
        completed: ko2Done,
        detail: ko2Done ? 'Kick-Off 2 completed' : 'Follows Kick-Off 1',
      },
      {
        key: 'deeper',
        label: 'Deeper Weekend',
        completed: deeperDone,
        detail: deeperDateLabel
          ? `${deeperDateLabel}${deeperVenue ? ` · ${deeperVenue}` : ''}`
          : 'National NET Deeper Weekend',
      },
    ],
    assignedWorkshopper,
    talkSetLabel,
    talksCompletedCount,
    deeperDateLabel,
    deeperVenue,
    readinessSummary: deeperDone
      ? assignedWorkshopper
        ? `Workshopping ${talkSetLabel ?? 'talks'} with ${assignedWorkshopper}.`
        : 'Deeper Weekend complete — awaiting Workshopper assignment from Pillar 2.'
      : ko2Done
      ? 'Ready for ZET endorsement to the National NET Deeper Weekend.'
      : ko1Done
      ? 'Preparing for Kick-Off 2 discernment with your Pillar 2 coordinators.'
      : 'Beginning Kick-Off 1 accompaniment with Pillar 2 Teams & Formation.',
  };

  // Build Tier C (Encountered Member) Love Circle state
  const matchedLoveCircle =
    (profile?.loveCircleId
      ? loveCircles.find((lc) => lc.id === profile.loveCircleId) ?? null
      : null) ??
    loveCircles.find(
      (lc) =>
        (profile?.id && lc.memberProfileIds?.includes(profile.id)) ||
        (profile?.homeParish &&
          lc.parishCluster.toLowerCase().includes(profile.homeParish.toLowerCase()))
    ) ??
    null;

  const originalDateRaw = profile?.weekendDate || originalWeekend?.startDate || null;
  const originalWeekendDateLabel = originalDateRaw
    ? formatReadableDate(originalDateRaw)
    : originalWeekend
    ? formatWeekendName(originalWeekend.startDate)
    : 'your Original Weekend';

  const nextGatheringLabel = matchedLoveCircle?.nextGatheringDate
    ? formatReadableDate(matchedLoveCircle.nextGatheringDate)
    : matchedLoveCircle?.meetingCadence ?? null;

  const encounteredCopy = matchedLoveCircle
    ? `Continuing your journey since ${originalWeekendDateLabel} · Next Love Circle: ${
        nextGatheringLabel || 'Schedule with your Circle'
      }`
    : `Continuing your journey since ${originalWeekendDateLabel} · Join a Love Circle near you`;

  const encountered: EncounteredMemberLoveCircleState = {
    originalWeekendDateLabel,
    encouragementCopy: encounteredCopy,
    loveCircle: matchedLoveCircle,
    nextGatheringLabel,
    currentLcdjTopic: matchedLoveCircle?.currentLcdjTopic ?? null,
    isBridged: Boolean(matchedLoveCircle),
  };

  return {
    tier,
    isClergy,
    displayName,
    presentingTeam,
    preTeam,
    encountered,
  };
}

function extractDateKey(isoOrDate?: string): string {
  if (!isoOrDate) return '';
  return isoOrDate.slice(0, 10);
}

function extractTimeLabel(startIso?: string, endIso?: string, isAllDay?: boolean): string {
  if (isAllDay) return 'All Day';
  if (!startIso) return '';
  try {
    const s = parseISO(startIso);
    if (Number.isNaN(s.getTime())) return '';
    const startFmt = format(s, 'h:mm a');
    if (endIso) {
      const e = parseISO(endIso);
      if (!Number.isNaN(e.getTime())) {
        return `${startFmt} – ${format(e, 'h:mm a')}`;
      }
    }
    return startFmt;
  } catch {
    return '';
  }
}

/**
 * Builds the unified chronological list of upcoming WWME DOP events
 * (Original Weekends, Pre-Salubong Enrichments, Grand Salubongs, Community Events, Deeper Weekends)
 * for both the Minimalist Calendar widget and MemberEventsCalendarModal.
 */
export function buildMemberCalendarEvents(
  weekends: WeekendBatch[],
  communityEvents: CommunityEvent[],
  deeperWeekends: DeeperWeekendRecord[]
): MemberPortalEventItem[] {
  const items: MemberPortalEventItem[] = [];
  const seen = new Set<string>();

  for (const w of weekends) {
    if (!w.startDate) continue;
    const id = `wk-${w.id}`;
    if (seen.has(id)) continue;
    seen.add(id);
    const title = `${formatWeekendName(w.startDate)} Original Weekend`;
    items.push({
      id,
      kind: 'weekend',
      title,
      dateStr: w.startDate,
      endDateStr: w.endDate || w.startDate,
      startDatetime: `${w.startDate}T18:00:00+08:00`,
      endDatetime: `${w.endDate || w.startDate}T17:00:00+08:00`,
      timeLabel: 'Fri 6:00 PM – Sun 5:00 PM',
      venueName: w.venueName || 'Venue TBA',
      subtitle: w.theme || 'WWME Diocese of Parañaque Original Marriage Encounter Weekend',
      eventType: 'original_weekend',
      linkedWeekendId: w.id,
      weekend: w,
    });
  }

  for (const ev of communityEvents) {
    const dateKey = extractDateKey(ev.startDatetime);
    if (!dateKey) continue;
    if (seen.has(ev.id)) continue;
    seen.add(ev.id);
    const endDateKey = extractDateKey(ev.endDatetime) || dateKey;
    const isPreSalubong =
      Boolean(ev.isPreSalubongEnrichment) ||
      (ev.eventType === 'enrichment_session' &&
        ev.title.toLowerCase().includes('pre-salubong'));
    const isSalubong =
      Boolean(ev.isSundaySalubong) ||
      (ev.title.toLowerCase().includes('salubong') && !isPreSalubong);
    items.push({
      id: ev.id,
      kind: 'event',
      title: ev.title,
      dateStr: dateKey,
      endDateStr: endDateKey,
      startDatetime: ev.startDatetime,
      endDatetime: ev.endDatetime || ev.startDatetime,
      timeLabel: extractTimeLabel(ev.startDatetime, ev.endDatetime, ev.isAllDay),
      venueName: ev.venueName || 'Diocese of Parañaque',
      subtitle: ev.description || ev.topicOrModuleTitle || 'WWME DOP Community Gathering',
      speakerOrFacilitator: ev.speakerOrFacilitator,
      eventType: ev.eventType,
      linkedWeekendId: ev.linkedWeekendId,
      isPreSalubongEnrichment: isPreSalubong,
      isSundaySalubong: isSalubong,
    });
  }

  for (const dw of deeperWeekends) {
    if (!dw.startDate) continue;
    const id = `dw-${dw.id}`;
    if (seen.has(id)) continue;
    seen.add(id);
    items.push({
      id,
      kind: 'event',
      title: dw.batchLabel || 'National NET Deeper Weekend',
      dateStr: dw.startDate,
      endDateStr: dw.endDate || dw.startDate,
      startDatetime: `${dw.startDate}T18:00:00+08:00`,
      endDatetime: `${dw.endDate || dw.startDate}T17:00:00+08:00`,
      timeLabel: 'National NET Formation Weekend',
      venueName: dw.venueName || 'National Venue',
      subtitle:
        dw.notes ||
        `Presented by ${formatCoupleName(dw.presentingCoupleName)} · ${dw.presentingPriestName} (${dw.endorsingNetLabel})`,
      eventType: 'enrichment_session',
    });
  }

  return items.sort((a, b) => a.dateStr.localeCompare(b.dateStr));
}
