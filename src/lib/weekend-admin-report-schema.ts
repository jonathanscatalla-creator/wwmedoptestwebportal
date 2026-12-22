import { formatCoupleName } from '@/lib/formatters';
import { formatWeekendDateRange } from '@/lib/utils';
import { resolveWeekendMode } from '@/lib/weekend-modes';
import type { CandidateCouple, WeekendBatch, WeekendTeamAssignment } from '@/types/communio';

export type ComplianceTriState = 'yes' | 'somewhat' | 'no' | '';
export type YesNoState = 'yes' | 'no' | '';
export type SetterExperienceLevel = 'once' | 'twice' | 'three_or_more' | '';

export interface OfficialWeekendDurationRow {
  dayNumber: number;
  dayLabel: string;
  timeStarted: string;
  timeEnded: string;
}

export interface OfficialPreTeamCandidateRow {
  id: string;
  coupleNames: string;
  residenceArea: string;
  contactNo: string;
  emailAddress: string;
}

export interface OfficialTeamEvaluationRow {
  partsNeedingReview: string;
  workshopperName: string;
}

export interface OfficialWeekendAdminReport {
  weekendId: string;
  weekendSchedule: string;
  hostingUnit: string;
  venueName: string;
  startDate: string;
  endDate: string;
  /** Default 17:00 Asia/Manila (UTC+8) */
  endTime: string;
  presentingTeams: {
    teamPriest: string;
    setter3: string;
    setter2: string;
    setter1: string;
  };
  modality: {
    delivery: 'in_person' | 'online' | 'hybrid';
    durationFormat: '3d_wknd' | '2d_wknd' | '3re_wknd';
    lodging: 'stay_in' | 'live_out';
    talksVersion: 'new_ao_talks' | 'old_ao_talks';
  };
  participants: {
    start: {
      couples: number;
      priests: number;
      religious: number;
    };
    completed: {
      couples: number;
      priests: number;
      religious: number;
    };
  };
  durationDays: OfficialWeekendDurationRow[];
  preTeamCandidates: OfficialPreTeamCandidateRow[];
  rookieReunion: {
    schedule: string;
    venue: string;
    hostCouple: string;
    adminTeams: string;
  };
  observations: {
    compliantWithGuidelines: ComplianceTriState;
    compliantWithGuidelinesNotes: string;
    exceptionsAccommodated: YesNoState;
    exceptionsAccommodatedNotes: string;
    distractionsNoted: string;
    writtenTalksOnTime: ComplianceTriState;
    writtenTalksOnTimeNotes: string;
    teamsDiligentlyTakingWeekend: ComplianceTriState;
    teamsDiligentlyTakingWeekendNotes: string;
    teamBuilding1stMeeting: string;
    teamBuilding2ndMeeting: string;
    teamsCamePrepared: ComplianceTriState;
    materialsLogisticsPrepared: ComplianceTriState;
    materialsLogisticsNotes: string;
    materialsUpdatedPerGuidelines: YesNoState;
    materialsUpdatedNotes: string;
    powerpointEffective: ComplianceTriState;
    powerpointNotes: string;
    venueSuitable: ComplianceTriState;
    venueSuitableNotes: string;
    mealsSatisfactory: ComplianceTriState;
    adequateExtraSupplies: ComplianceTriState;
    concludingEucharistSuggestion: string;
    salubongHeld: YesNoState;
    salubongNotes: string;
  };
  teamEvaluations: {
    teamPriest: OfficialTeamEvaluationRow;
    setter3: OfficialTeamEvaluationRow;
    setter2: OfficialTeamEvaluationRow;
    setter1: OfficialTeamEvaluationRow;
  };
  setterExperience: {
    setter3: SetterExperienceLevel;
    setter2: SetterExperienceLevel;
    setter1: SetterExperienceLevel;
  };
  overallComments: {
    teamPriest: string;
    setter3: string;
    setter2: string;
    setter1: string;
  };
  signOff: {
    preparedBy: {
      teamPriest: string;
      setter3: string;
      setter2: string;
      setter1: string;
    };
    acknowledgedBy: {
      zetCouple: string;
      zetPriest: string;
    };
  };
  status: 'draft' | 'submitted' | 'archived';
  zetOverrideUnlock?: boolean;
  zetOverrideReason?: string;
  zetOverrideBy?: string;
  zetOverrideAt?: string;
  sheetSyncStatus?: 'idle' | 'synced' | 'failed';
  sheetSyncAt?: string;
  sheetSyncError?: string;
  submittedAt?: string;
  submittedBy?: string;
  updatedAt: string;
  updatedBy: string;
}

export interface PostWeekendLockState {
  isLocked: boolean;
  unlockAtIso: string;
  unlockAtMs: number;
  formattedUnlockLabel: string;
}

const DEFAULT_END_TIME = '17:00';

/**
 * Computes whether post-Weekend report fields are locked based on `endDate` + `endTime`
 * interpreted strictly in `Asia/Manila` (`UTC+8`). Used identically on client and server.
 */
export function computePostWeekendLockState(
  endDate?: string | null,
  endTime?: string | null,
  nowMs: number = Date.now()
): PostWeekendLockState {
  const cleanDate = (endDate ?? '').trim().slice(0, 10);
  const rawTime = (endTime ?? '').trim();
  const timeMatch = rawTime.match(/^(\d{1,2}):(\d{2})$/);
  const hh = timeMatch
    ? String(Math.min(23, Math.max(0, Number(timeMatch[1])))).padStart(2, '0')
    : '17';
  const mm = timeMatch
    ? String(Math.min(59, Math.max(0, Number(timeMatch[2])))).padStart(2, '0')
    : '00';

  if (!/^\d{4}-\d{2}-\d{2}$/.test(cleanDate)) {
    // If no valid endDate is configured, do not block indefinitely
    return {
      isLocked: false,
      unlockAtIso: '',
      unlockAtMs: 0,
      formattedUnlockLabel: 'Weekend End Date Not Set',
    };
  }

  const unlockAtIso = `${cleanDate}T${hh}:${mm}:00+08:00`;
  const unlockAtMs = Date.parse(unlockAtIso);
  if (Number.isNaN(unlockAtMs)) {
    return {
      isLocked: false,
      unlockAtIso: '',
      unlockAtMs: 0,
      formattedUnlockLabel: cleanDate,
    };
  }

  const dt = new Date(unlockAtMs);
  let formattedUnlockLabel = `${cleanDate} ${hh}:${mm} PHT`;
  try {
    const datePart = new Intl.DateTimeFormat('en-PH', {
      timeZone: 'Asia/Manila',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }).format(dt);
    const timePart = new Intl.DateTimeFormat('en-PH', {
      timeZone: 'Asia/Manila',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    }).format(dt);
    formattedUnlockLabel = `${datePart} · ${timePart} (PHT)`;
  } catch {
    // Fallback to ISO label
  }

  return {
    isLocked: nowMs < unlockAtMs,
    unlockAtIso,
    unlockAtMs,
    formattedUnlockLabel,
  };
}

export function computeParticipantTotal(counts: {
  couples: number;
  priests: number;
  religious: number;
}): number {
  const couples = Math.max(0, Number(counts.couples) || 0);
  const priests = Math.max(0, Number(counts.priests) || 0);
  const religious = Math.max(0, Number(counts.religious) || 0);
  return couples * 2 + priests + religious;
}

export function countDiscernedPreTeamCandidates(
  rows: OfficialPreTeamCandidateRow[]
): number {
  return rows.filter((r) => r.coupleNames.trim().length > 0).length;
}

export function createEmptyPreTeamRows(count = 7): OfficialPreTeamCandidateRow[] {
  return Array.from({ length: count }, (_, idx) => ({
    id: `preteam-row-${idx + 1}`,
    coupleNames: '',
    residenceArea: '',
    contactNo: '',
    emailAddress: '',
  }));
}

export function createDefaultDurationRows(): OfficialWeekendDurationRow[] {
  return Array.from({ length: 6 }, (_, idx) => ({
    dayNumber: idx + 1,
    dayLabel: `Day ${idx + 1}`,
    timeStarted: '',
    timeEnded: '',
  }));
}

export function formatModalitySummary(
  modality: OfficialWeekendAdminReport['modality']
): string {
  const deliveryMap: Record<OfficialWeekendAdminReport['modality']['delivery'], string> = {
    in_person: 'In-Person',
    online: 'Online',
    hybrid: 'Hybrid',
  };
  const durationMap: Record<OfficialWeekendAdminReport['modality']['durationFormat'], string> = {
    '3d_wknd': '3D-Wknd',
    '2d_wknd': '2D-Wknd',
    '3re_wknd': '3RE Wknd',
  };
  const lodgingMap: Record<OfficialWeekendAdminReport['modality']['lodging'], string> = {
    stay_in: 'Stay-in',
    live_out: 'Live-out',
  };
  const talksMap: Record<OfficialWeekendAdminReport['modality']['talksVersion'], string> = {
    new_ao_talks: 'New AO Talks',
    old_ao_talks: 'Old AO Talks',
  };
  return [
    deliveryMap[modality.delivery],
    durationMap[modality.durationFormat],
    lodgingMap[modality.lodging],
    talksMap[modality.talksVersion],
  ].join(' · ');
}

/**
 * Builds an OfficialWeekendAdminReport pre-filled from the selected `WeekendBatch`,
 * `weekendTeams`, and live non-cancelled `candidates` (zero seed data).
 */
export function buildPrefilledOfficialAdminReport(params: {
  weekend: WeekendBatch;
  weekendTeams: WeekendTeamAssignment[];
  liveCandidates: CandidateCouple[];
  actorLabel: string;
  zetCoupleName?: string;
  zetPriestName?: string;
}): OfficialWeekendAdminReport {
  const { weekend, weekendTeams, liveCandidates, actorLabel } = params;
  const wkTeams = weekendTeams.filter((t) => t.weekendId === weekend.id);

  const findTeam = (roleType: WeekendTeamAssignment['roleType']) =>
    wkTeams.find((t) => t.roleType === roleType)?.coupleOrPriestName ?? '';

  const teamPriest = (weekend.presentingPriest || findTeam('presenting_priest') || '').trim();
  const setter3 = formatCoupleName(
    (weekend.presentingCouple3 || findTeam('set_3_mentor') || '').trim()
  );
  const setter2 = formatCoupleName(
    (weekend.presentingCouple2 || findTeam('set_2') || '').trim()
  );
  const setter1 = formatCoupleName(
    (weekend.presentingCouple1 || findTeam('set_1') || '').trim()
  );

  // Pre-select modality from WeekendBatch
  const mode = resolveWeekendMode(weekend);
  const delivery: OfficialWeekendAdminReport['modality']['delivery'] =
    mode === 'virtual_online' ? 'online' : 'in_person';
  const durationFormat: OfficialWeekendAdminReport['modality']['durationFormat'] =
    mode === 'format_3re'
      ? '3re_wknd'
      : mode === 'live_in_2day'
        ? '2d_wknd'
        : '3d_wknd';
  const lodging: OfficialWeekendAdminReport['modality']['lodging'] =
    mode === 'live_out' || mode === 'format_3re' || mode === 'virtual_online'
      ? 'live_out'
      : 'stay_in';

  // Count live non-cancelled participants at start
  const activeCandidates = liveCandidates.filter(
    (c) => c.weekendId === weekend.id && c.pipelineStage !== 'cancelled'
  );
  const startCouples = activeCandidates.filter(
    (c) => c.applicantType !== 'priest' && c.applicantType !== 'religious'
  ).length;
  const startPriests = activeCandidates.filter((c) => c.applicantType === 'priest').length;
  const startReligious = activeCandidates.filter((c) => c.applicantType === 'religious').length;

  const nowIso = new Date().toISOString();
  const adminTeamLabel = formatCoupleName(
    (weekend.adminCouple || setter1 || '').trim()
  );

  return {
    weekendId: weekend.id,
    weekendSchedule: formatWeekendDateRange(weekend.startDate, weekend.endDate),
    hostingUnit: 'Diocese of Parañaque',
    venueName: weekend.venueName || '',
    startDate: weekend.startDate || '',
    endDate: weekend.endDate || weekend.startDate || '',
    endTime: DEFAULT_END_TIME,
    presentingTeams: {
      teamPriest,
      setter3,
      setter2,
      setter1,
    },
    modality: {
      delivery,
      durationFormat,
      lodging,
      talksVersion: 'new_ao_talks',
    },
    participants: {
      start: {
        couples: startCouples,
        priests: startPriests,
        religious: startReligious,
      },
      completed: {
        couples: 0,
        priests: 0,
        religious: 0,
      },
    },
    durationDays: createDefaultDurationRows(),
    preTeamCandidates: createEmptyPreTeamRows(7),
    rookieReunion: {
      schedule: '',
      venue: '',
      hostCouple: '',
      adminTeams: adminTeamLabel,
    },
    observations: {
      compliantWithGuidelines: '',
      compliantWithGuidelinesNotes: '',
      exceptionsAccommodated: '',
      exceptionsAccommodatedNotes: '',
      distractionsNoted: '',
      writtenTalksOnTime: '',
      writtenTalksOnTimeNotes: '',
      teamsDiligentlyTakingWeekend: '',
      teamsDiligentlyTakingWeekendNotes: '',
      teamBuilding1stMeeting: '',
      teamBuilding2ndMeeting: '',
      teamsCamePrepared: '',
      materialsLogisticsPrepared: '',
      materialsLogisticsNotes: '',
      materialsUpdatedPerGuidelines: '',
      materialsUpdatedNotes: '',
      powerpointEffective: '',
      powerpointNotes: '',
      venueSuitable: '',
      venueSuitableNotes: '',
      mealsSatisfactory: '',
      adequateExtraSupplies: '',
      concludingEucharistSuggestion: '',
      salubongHeld: '',
      salubongNotes: '',
    },
    teamEvaluations: {
      teamPriest: { partsNeedingReview: '', workshopperName: '' },
      setter3: { partsNeedingReview: '', workshopperName: '' },
      setter2: { partsNeedingReview: '', workshopperName: '' },
      setter1: { partsNeedingReview: '', workshopperName: '' },
    },
    setterExperience: {
      setter3: '',
      setter2: '',
      setter1: '',
    },
    overallComments: {
      teamPriest: '',
      setter3: '',
      setter2: '',
      setter1: '',
    },
    signOff: {
      preparedBy: {
        teamPriest,
        setter3,
        setter2,
        setter1,
      },
      acknowledgedBy: {
        zetCouple: formatCoupleName(params.zetCoupleName || 'Jonathan & Eden Catalla'),
        zetPriest: params.zetPriestName || 'Fr. Edgar Moron',
      },
    },
    status: 'draft',
    sheetSyncStatus: 'idle',
    updatedAt: nowIso,
    updatedBy: actorLabel,
  };
}
