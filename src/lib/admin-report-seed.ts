import { formatWeekendName } from '@/lib/utils';
import { resolveWeekendMode } from '@/lib/weekend-modes';
import type {
  PresentingCoupleConcurrence,
  WeekendAdminReport,
  WeekendBatch,
  WeekendDayDuration,
  WeekendMode,
  WeekendTeamAssignment,
} from '@/types/communio';

export function deriveModalityFromWeekendMode(mode: WeekendMode): {
  weekendMode: WeekendMode;
  deliveryMode: WeekendAdminReport['deliveryMode'];
  weekendLength: WeekendAdminReport['weekendLength'];
  stayMode: WeekendAdminReport['stayMode'];
} {
  switch (mode) {
    case 'live_in_3day':
    case 'live_in_weekday':
      return {
        weekendMode: mode,
        deliveryMode: 'In-Person',
        weekendLength: '3D-Wknd',
        stayMode: 'Stay-in',
      };
    case 'live_in_2day':
      return {
        weekendMode: mode,
        deliveryMode: 'In-Person',
        weekendLength: '2D-Wknd',
        stayMode: 'Stay-in',
      };
    case 'live_out':
      return {
        weekendMode: mode,
        deliveryMode: 'In-Person',
        weekendLength: '3D-Wknd',
        stayMode: 'Live-out',
      };
    case 'format_3re':
      return {
        weekendMode: mode,
        deliveryMode: 'In-Person',
        weekendLength: '3RE Wknd',
        stayMode: 'Live-out',
      };
    case 'virtual_online':
      return {
        weekendMode: mode,
        deliveryMode: 'Online',
        weekendLength: '3D-Wknd',
        stayMode: 'Live-out',
      };
  }
}

export function buildDurationsForMode(
  mode: WeekendMode,
  existing?: WeekendDayDuration[],
  sessionDates?: WeekendBatch['sessionDates']
): WeekendDayDuration[] {
  if (mode === 'format_3re') {
    const defaults: WeekendDayDuration[] =
      sessionDates && sessionDates.length === 6
        ? sessionDates.map((s) => ({
            day: s.sessionNumber,
            timeStarted: s.startTime,
            timeEnded: s.endTime,
          }))
        : [
            { day: 1, timeStarted: '18:30', timeEnded: '21:30' },
            { day: 2, timeStarted: '13:30', timeEnded: '17:30' },
            { day: 3, timeStarted: '13:30', timeEnded: '17:30' },
            { day: 4, timeStarted: '18:30', timeEnded: '21:30' },
            { day: 5, timeStarted: '13:30', timeEnded: '17:30' },
            { day: 6, timeStarted: '13:30', timeEnded: '17:30' },
          ];
    return defaults.map((def, idx) => {
      const prev = existing?.[idx];
      return prev && (prev.timeStarted || prev.timeEnded)
        ? { day: idx + 1, timeStarted: prev.timeStarted, timeEnded: prev.timeEnded }
        : def;
    });
  }

  const maxDays = mode === 'live_in_2day' ? 2 : 3;
  const defaults: WeekendDayDuration[] =
    mode === 'live_in_2day'
      ? [
          { day: 1, timeStarted: '07:30', timeEnded: '21:30' },
          { day: 2, timeStarted: '07:30', timeEnded: '17:30' },
        ]
      : [
          { day: 1, timeStarted: '19:00', timeEnded: '22:00' },
          { day: 2, timeStarted: '07:30', timeEnded: '21:30' },
          { day: 3, timeStarted: '07:30', timeEnded: '17:30' },
        ];

  return defaults.slice(0, maxDays).map((def, idx) => {
    const prev = existing?.[idx];
    return prev
      ? { day: idx + 1, timeStarted: prev.timeStarted, timeEnded: prev.timeEnded }
      : def;
  });
}

export function buildConcurrenceSlots(
  adminTeamSlot: 'set_1' | 'set_2' | 'set_3',
  firstSetterName: string,
  secondSetterName: string,
  thirdSetterName: string,
  existing?: PresentingCoupleConcurrence[]
): PresentingCoupleConcurrence[] {
  const allCouples: Array<{
    slot: 'set_1' | 'set_2' | 'set_3';
    roleLabel: string;
    coupleName: string;
  }> = [
    { slot: 'set_3', roleLabel: '3rd Setter', coupleName: thirdSetterName || '3rd Setter TBA' },
    { slot: 'set_2', roleLabel: '2nd Setter', coupleName: secondSetterName || '2nd Setter TBA' },
    { slot: 'set_1', roleLabel: '1st Setter', coupleName: firstSetterName || '1st Setter TBA' },
  ];

  return allCouples
    .filter((c) => c.slot !== adminTeamSlot)
    .map((c) => {
      const prev = existing?.find((e) => e.slot === c.slot);
      return {
        slot: c.slot,
        roleLabel: c.roleLabel,
        coupleName: c.coupleName,
        status: prev?.status ?? 'pending',
        decidedAt: prev?.decidedAt,
        note: prev?.note,
      };
    });
}

export function createBlankAdminReport(
  weekend: WeekendBatch,
  teamAssignments: WeekendTeamAssignment[]
): Omit<WeekendAdminReport, 'id' | 'updatedAt'> {
  const wTeams = teamAssignments.filter((t) => t.weekendId === weekend.id);
  const priest =
    wTeams.find((t) => t.roleType === 'presenting_priest')?.coupleOrPriestName || 'Team Priest TBA';
  const set3 =
    wTeams.find((t) => t.roleType === 'set_3_mentor')?.coupleOrPriestName || '3rd Setter TBA';
  const set2 = wTeams.find((t) => t.roleType === 'set_2')?.coupleOrPriestName || '2nd Setter TBA';
  const set1 = wTeams.find((t) => t.roleType === 'set_1')?.coupleOrPriestName || '1st Setter TBA';

  const adminTeamSlot: 'set_1' | 'set_2' | 'set_3' = 'set_3';
  const adminTeamName = set3;
  const adminTeamIsZet = adminTeamName.toLowerCase().includes('jonathan');
  const resolvedMode = resolveWeekendMode(weekend);
  const modality = deriveModalityFromWeekendMode(resolvedMode);

  return {
    weekendId: weekend.id,
    weekendScheduleLabel: `${formatWeekendName(weekend.startDate)} (${weekend.startDate} to ${weekend.endDate})`,
    hostingUnit: 'Diocese of Parañaque (DOP)',
    status: 'draft',

    teamPriestName: priest,
    thirdSetterName: set3,
    secondSetterName: set2,
    firstSetterName: set1,
    adminTeamSlot,
    adminTeamName,
    adminTeamEmail: '',
    adminTeamCompletedAllThreeSets: true,
    adminTeamIsZet,
    autoRemindAfterDays: 1,
    reminderCount: 0,
    legacyAttachments: [],

    ...modality,
    talkOutlineVersion: 'New AO Talks',

    couplesStart: 12,
    couplesCompleted: 12,
    priestsStart: 0,
    priestsCompleted: 0,
    religiousStart: 0,
    religiousCompleted: 0,
    discernedPreTeamCount: 2,
    durations: buildDurationsForMode(resolvedMode, undefined, weekend.sessionDates),

    preTeamCandidates: [
      { id: 'pt-1', coupleNames: '', residenceArea: '', contactNo: '', emailAddress: '' },
    ],
    rookieReunionSchedule: '',
    rookieReunionVenue: '',
    rookieReunionHostCouple: '',
    rookieReunionAdminTeams: adminTeamName,

    fullyCompliant: 'YES',
    nonComplianceNotes: '',
    exceptionsAccommodated: 'None',
    otherDistractions: 'None',
    talksOnTimeAndOutline: 'YES',
    talksNotes: '',
    teamsDiligentlyTakingWeekend: 'YES',
    teamsTakingImprovement: '',
    teamBuildingMeeting1: '',
    teamBuildingMeeting2: '',
    teamsCamePrepared: 'YES',
    materialsPreparedByHosts: 'YES',
    materialsImprovement: '',
    materialsUpdatedGuidelines: 'YES',
    materialsGuidelinesNotes: '',
    powerpointEffective: 'YES',
    powerpointImprovement: '',
    venueSuitable: 'YES',
    venueRecommendations: '',
    mealsSatisfactory: 'YES',
    extraSuppliesAdequate: 'YES',
    eucharistSuggestions: '',
    hadSalubong: 'YES',
    salubongRecommendations: '',

    priestTalksReview: 'Aligned with AO2019 outlines; clear sacramental emphasis.',
    priestWorkshopper: '',
    thirdSetterTalksReview: '',
    thirdSetterWorkshopper: '',
    secondSetterTalksReview: '',
    secondSetterWorkshopper: '',
    firstSetterTalksReview: '',
    firstSetterWorkshopper: '',
    thirdSetterFrequency: '3 or More',
    secondSetterFrequency: 'Twice',
    firstSetterFrequency: 'Once',
    overallCommentsPriest: '',
    overallCommentsThirdSetter: '',
    overallCommentsSecondSetter: '',
    overallCommentsFirstSetter: '',

    concurrences: buildConcurrenceSlots(adminTeamSlot, set1, set2, set3),
    revisions: [],
  };
}

export const SEED_WEEKEND_ADMIN_REPORTS: WeekendAdminReport[] = [];
