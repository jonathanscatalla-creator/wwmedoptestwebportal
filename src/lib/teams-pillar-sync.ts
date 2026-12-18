'use client';

import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type DocumentData,
  type Unsubscribe,
} from 'firebase/firestore';
import {
  BLUEPRINT_LIMITS,
  OperationType,
  clampString,
  db,
  handleFirestoreError,
  sanitizeFirestoreId,
} from '@/lib/firebase';
import { syncWeekendToFirestore } from '@/lib/firebase-sync';
import { normalizeNameKey } from '@/lib/weekend-pillar-sync';
import { formatWeekendName } from '@/lib/utils';
import type {
  CertifiedWorkshopperRecord,
  CommunityProfile,
  DeeperAttendeeHandoff,
  DeeperWeekendBatch,
  PreTeamCandidate,
  PreTeamDiscernmentSource,
  PreTeamPipelineStage,
  PresentingTeamManifest,
  RookieWeekendRecord,
  TeamFormationEvent,
  TeamFormationEventType,
  WeekendBatch,
  WeekendRosterEntry,
  WeekendTeamAssignment,
  WorkshopCheckInLog,
  WorkshopPairing,
  WorkshopPairingStatus,
  WorkshopSessionLog,
} from '@/types/communio';

// ==============================================================================
// Canonical AO2019 Talk Checklists (Sets 1, 2, 3)
// ==============================================================================
export interface TalkChecklistDef {
  key: string;
  label: string;
  day: 'Friday' | 'Saturday' | 'Sunday';
}

export const AO2019_TALK_SETS: Record<'set_1' | 'set_2' | 'set_3', TalkChecklistDef[]> = {
  set_1: [
    { key: 'encounter_with_self', label: 'Encounter with Self', day: 'Friday' },
    { key: 'listening', label: 'Listening', day: 'Saturday' },
    { key: 'risking', label: 'Risking', day: 'Saturday' },
    { key: 'keeping_priority', label: 'Keeping Priority', day: 'Sunday' },
  ],
  set_2: [
    { key: 'marriage_in_world', label: 'Marriage in the World', day: 'Saturday' },
    { key: 'gods_plan', label: "God's Plan for Marriage", day: 'Saturday' },
    { key: 'sacrament_matrimony', label: 'Sacrament of Matrimony', day: 'Saturday' },
    { key: 'couple_dialogue', label: 'Couple Dialogue', day: 'Sunday' },
  ],
  set_3: [
    { key: 'call_to_love', label: 'Call to Love & Commitment', day: 'Saturday' },
    { key: 'openness_to_plan', label: "Openness to God's Plan", day: 'Sunday' },
    { key: 'continuing_journey', label: 'Continuing the Journey', day: 'Sunday' },
    { key: 'admin_orientation', label: 'Weekend Admin & Stewards Orientation', day: 'Sunday' },
  ],
};

export function createDefaultTalkChecklist(
  talkSet: 'set_1' | 'set_2' | 'set_3',
  existing?: Record<string, boolean>
): Record<string, boolean> {
  const result: Record<string, boolean> = {};
  for (const def of AO2019_TALK_SETS[talkSet]) {
    result[def.key] = Boolean(existing?.[def.key]);
  }
  return result;
}

export function countChecklistProgress(
  talkSet: 'set_1' | 'set_2' | 'set_3',
  checklist: Record<string, boolean>
): { done: number; total: number } {
  const defs = AO2019_TALK_SETS[talkSet];
  const done = defs.filter((d) => Boolean(checklist?.[d.key])).length;
  return { done, total: defs.length };
}

// ==============================================================================
// Canonical Guardrails & Automated Milestone Watchdogs
// ==============================================================================
export interface PairingWatchdogBadge {
  code: 't_plus_3m' | 't_plus_9m' | 't_minus_21d' | 'checkin_30d';
  label: string;
  severity: 'amber' | 'red' | 'slate';
  detail: string;
}

function parseIsoDayMs(dateStr?: string): number | null {
  if (!dateStr) return null;
  const trimmed = dateStr.trim();
  if (!trimmed) return null;
  const parsed = new Date(trimmed.length <= 10 ? `${trimmed}T00:00:00` : trimmed);
  const ms = parsed.getTime();
  return Number.isNaN(ms) ? null : ms;
}

export function daysBetweenMs(fromMs: number, toMs: number): number {
  return Math.floor((toMs - fromMs) / 86400000);
}

/**
 * Evaluates canonical Pillar 2 milestone watchdogs:
 * - T+3 Months Post-Deeper: flags if Set 1 writing hasn't started
 * - T+9 Months Post-Deeper: flags if all 4 talks of Set 1 aren't yet drafted/checked
 * - T-21 Days Before Rookie Weekend: flags if talks are not yet certified Weekend-Ready
 * - 30-Day Check-In: flags if no session has been logged in 30+ days
 */
export function computePairingWatchdogs(
  pairing: WorkshopPairing,
  nowMs: number
): PairingWatchdogBadge[] {
  const badges: PairingWatchdogBadge[] = [];
  const deeperMs = parseIsoDayMs(pairing.deeperCompletedDate);
  const { done, total } = countChecklistProgress(pairing.talkSet, pairing.talkChecklists);

  if (pairing.talkSet === 'set_1' && deeperMs !== null) {
    const daysPostDeeper = daysBetweenMs(deeperMs, nowMs);
    if (daysPostDeeper >= 90 && pairing.status === 'assigned' && done === 0) {
      badges.push({
        code: 't_plus_3m',
        label: 'T+3m Post-Deeper',
        severity: 'amber',
        detail: `${Math.floor(daysPostDeeper / 30)} months since Deeper Weekend and Set 1 writing has not started yet.`,
      });
    }
    if (daysPostDeeper >= 270 && done < total && pairing.status !== 'weekend_ready') {
      badges.push({
        code: 't_plus_9m',
        label: 'T+9m Post-Deeper',
        severity: 'red',
        detail: `${Math.floor(daysPostDeeper / 30)} months post-Deeper with ${done}/${total} Set 1 talks drafted.`,
      });
    }
  }

  const targetMs = parseIsoDayMs(pairing.targetWeekendDate);
  if (targetMs !== null && pairing.status !== 'weekend_ready') {
    const daysUntil = daysBetweenMs(nowMs, targetMs);
    if (daysUntil >= -3 && daysUntil <= 21) {
      badges.push({
        code: 't_minus_21d',
        label: daysUntil < 0 ? 'Past Target Weekend' : `T-${daysUntil}d Lock Alert`,
        severity: 'red',
        detail: `Talks must be certified Weekend-Ready at least 21 days before the Rookie Weekend (${pairing.targetWeekendDate}).`,
      });
    }
  }

  const lastActivityMs = parseIsoDayMs(pairing.lastSessionAt) ?? parseIsoDayMs(pairing.startDate);
  if (lastActivityMs !== null && pairing.status !== 'weekend_ready') {
    const daysSilent = daysBetweenMs(lastActivityMs, nowMs);
    if (daysSilent >= 30) {
      badges.push({
        code: 'checkin_30d',
        label: `${daysSilent}d Silent`,
        severity: 'amber',
        detail: `No workshopping session logged in ${daysSilent} days — send a warm check-in to the Workshopper Couple.`,
      });
    }
  }

  return badges;
}

/**
 * Returns workshopper keys/names who have already workshopped the given mentee on a DIFFERENT Talk Set.
 * Enforces canonical guardrail: Different Workshopper Per Set (Set 1, Set 2, Set 3).
 */
export function getPriorWorkshoppersForMentee(
  pairings: WorkshopPairing[],
  menteeName: string,
  currentTalkSet: 'set_1' | 'set_2' | 'set_3',
  excludePairingId?: string
): { workshopperKey: string; workshopperName: string; talkSet: 'set_1' | 'set_2' | 'set_3' }[] {
  const menteeKey = normalizeNameKey(menteeName);
  if (!menteeKey) return [];
  const results: {
    workshopperKey: string;
    workshopperName: string;
    talkSet: 'set_1' | 'set_2' | 'set_3';
  }[] = [];

  for (const p of pairings) {
    if (excludePairingId && p.id === excludePairingId) continue;
    if (normalizeNameKey(p.menteeName) !== menteeKey) continue;
    if (p.talkSet === currentTalkSet) continue;
    const wKey = normalizeNameKey(p.workshopperName);
    if (!wKey) continue;
    if (!results.some((r) => r.workshopperKey === wKey && r.talkSet === p.talkSet)) {
      results.push({
        workshopperKey: wKey,
        workshopperName: p.workshopperName,
        talkSet: p.talkSet,
      });
    }
  }
  return results;
}

/**
 * Checks canonical Rookie Weekend conflicts:
 * 1. Assigned Workshopper Couple is slotted on the same Rookie Weekend team.
 * 2. Observing Admin Couple is the same couple as the assigned Workshopper Couple.
 */
export function checkRookieWeekendConflicts(
  pairing: {
    workshopperName: string;
    targetWeekendId?: string;
    observingAdminCouple?: string;
  },
  weekends: WeekendBatch[],
  weekendTeams: WeekendTeamAssignment[]
): string[] {
  const warnings: string[] = [];
  const wsKey = normalizeNameKey(pairing.workshopperName);
  if (!wsKey) return warnings;

  if (pairing.observingAdminCouple) {
    const adminKey = normalizeNameKey(pairing.observingAdminCouple);
    if (adminKey && (adminKey === wsKey || adminKey.includes(wsKey) || wsKey.includes(adminKey))) {
      warnings.push(
        `Canonical Conflict: Observing Admin Couple (${pairing.observingAdminCouple}) cannot be the Rookie's Workshopper Couple.`
      );
    }
  }

  if (pairing.targetWeekendId) {
    const wk = weekends.find((w) => w.id === pairing.targetWeekendId);
    const slottedNames = new Set<string>();
    if (wk) {
      [
        wk.presentingCouple1,
        wk.presentingCouple2,
        wk.presentingCouple3,
        wk.presentingPriest,
        wk.adminCouple,
      ]
        .filter(Boolean)
        .forEach((n) => slottedNames.add(String(n)));
    }
    for (const wt of weekendTeams) {
      if (wt.weekendId === pairing.targetWeekendId && wt.coupleOrPriestName) {
        slottedNames.add(wt.coupleOrPriestName);
      }
    }

    for (const slotted of slottedNames) {
      const sKey = normalizeNameKey(slotted);
      if (sKey && (sKey === wsKey || sKey.includes(wsKey) || wsKey.includes(sKey))) {
        warnings.push(
          `Rookie Weekend Conflict: Workshopper (${pairing.workshopperName}) is slotted on the same Rookie Weekend (${wk ? formatWeekendName(wk.startDate) : pairing.targetWeekendId}).`
        );
        break;
      }
    }
  }

  return warnings;
}

// ==============================================================================
// Active Team Roster & "Heartbeat" + Set Progression Engine
// ==============================================================================
export interface TeamHeartbeatRow {
  id: string;
  profileId?: string;
  displayName: string;
  entityType: 'couple' | 'priest';
  homeParish: string;
  setsWritten: ('set_1' | 'set_2' | 'set_3')[];
  set1Presentations: number;
  set2Presentations: number;
  set3Presentations: number;
  lastPresentedDate: string;
  monthsSinceLastPresented: number | null;
  teamMeetingsAttended: number;
  totalRecentMeetings: number;
  nextScheduledWeekend: string;
  status: 'active' | 'on_leave' | 'needs_recharge' | 'emeritus';
  needsRechargeFlag: boolean; // Approaches 12m (10+ months) without presenting
  missedMeetingsFlag: boolean; // Missed recent Team Community Meetings
  progressionEligible: 'none' | 'eligible_set_2' | 'eligible_set_3_admin';
  progressionDetail: string;
  affirmations: RookieWeekendRecord[];
  presentationHistory: { weekendLabel: string; date: string; role: string }[];
  // AO 2019 Presenting Team Roster metadata
  presentingTeamStatus?: 'active_dop' | 'active_bicol' | 'pre_team' | 'non_active';
  writingTalkSet?: 'set_1' | 'set_2' | 'set_3';
  ao2019UpdatedSets: ('set_1' | 'set_2' | 'set_3')[];
  ao2019TeamMeetingUpdated?: boolean;
  workshopperStatus?: 'facilitator' | 'attended' | 'invited' | 'none';
  presentingSetCounts?: string;
  presentingRemarks?: string;
}

export function buildTeamHeartbeatRows(params: {
  communityProfiles: CommunityProfile[];
  presentingTeamsManifest: PresentingTeamManifest[];
  weekends: WeekendBatch[];
  weekendTeams: WeekendTeamAssignment[];
  weekendRosters: WeekendRosterEntry[];
  rookieWeekendRecords: RookieWeekendRecord[];
  teamFormationEvents: TeamFormationEvent[];
  nowMs: number;
}): TeamHeartbeatRow[] {
  const {
    communityProfiles,
    presentingTeamsManifest,
    weekends,
    weekendTeams,
    weekendRosters,
    rookieWeekendRecords,
    teamFormationEvents,
    nowMs,
  } = params;

  const weekendById = new Map(weekends.map((w) => [w.id, w]));
  const teamMeetings = teamFormationEvents.filter((e) => e.eventType === 'team_meeting');
  const totalRecentMeetings = Math.max(teamMeetings.length, 4);

  // Build unified index of Presenting Couples & Presenting Priests
  const byKey = new Map<
    string,
    {
      id: string;
      profileId?: string;
      displayName: string;
      entityType: 'couple' | 'priest';
      homeParish: string;
      setsWritten: Set<'set_1' | 'set_2' | 'set_3'>;
      statusHint?: string;
      set1Count: number;
      set2Count: number;
      set3Count: number;
      history: { weekendLabel: string; date: string; role: string }[];
      presentingTeamStatus?: 'active_dop' | 'active_bicol' | 'pre_team' | 'non_active';
      writingTalkSet?: 'set_1' | 'set_2' | 'set_3';
      ao2019UpdatedSets: Set<'set_1' | 'set_2' | 'set_3'>;
      ao2019TeamMeetingUpdated?: boolean;
      workshopperStatus?: 'facilitator' | 'attended' | 'invited' | 'none';
      presentingSetCounts?: string;
      presentingRemarks?: string;
    }
  >();

  const upsertTeam = (
    name: string,
    entityType: 'couple' | 'priest',
    homeParish: string,
    profileId?: string,
    statusHint?: string
  ) => {
    const key = normalizeNameKey(name);
    if (!key) return null;
    let entry = byKey.get(key);
    if (!entry) {
      entry = {
        id: profileId || `tm-${key.replace(/\s+/g, '-')}`,
        profileId,
        displayName: name,
        entityType,
        homeParish: homeParish || 'Diocese of Parañaque',
        setsWritten: new Set(),
        statusHint,
        set1Count: 0,
        set2Count: 0,
        set3Count: 0,
        history: [],
        ao2019UpdatedSets: new Set(),
      };
      byKey.set(key, entry);
    } else {
      if (profileId && !entry.profileId) entry.profileId = profileId;
      if (name.length > entry.displayName.length) entry.displayName = name;
      if (homeParish && entry.homeParish === 'Diocese of Parañaque') {
        entry.homeParish = homeParish;
      }
      if (statusHint && !entry.statusHint) entry.statusHint = statusHint;
    }
    return entry;
  };

  // Seed from Community Profiles that have Presenting Team history or active board roles
  for (const p of communityProfiles) {
    // Pre-teams belong in the Pre-Team Discernment Pipeline unless they are already presenters
    if (p.presentingTeamStatus === 'pre_team' && p.memberStatus !== 'presenter') continue;
    const isPresenting =
      p.memberStatus === 'presenter' ||
      p.presentingTeamStatus === 'active_dop' ||
      p.presentingTeamStatus === 'active_bicol' ||
      p.presentingTeamStatus === 'non_active' ||
      Boolean(p.activeBoardRole);
    if (!isPresenting) continue;
    const entry = upsertTeam(
      p.displayName,
      p.entityType === 'clergy_religious' ? 'priest' : 'couple',
      p.homeParish,
      p.id,
      p.presentingTeamStatus === 'non_active' ? 'on_leave' : p.memberStatus
    );
    if (!entry) continue;
    if (p.presentingTeamStatus) entry.presentingTeamStatus = p.presentingTeamStatus;
    if (p.writingTalkSet) entry.writingTalkSet = p.writingTalkSet;
    if (p.ao2019TeamMeetingUpdated !== undefined) {
      entry.ao2019TeamMeetingUpdated = p.ao2019TeamMeetingUpdated;
    }
    if (p.workshopperStatus) entry.workshopperStatus = p.workshopperStatus;
    if (p.presentingSetCounts) {
      entry.presentingSetCounts = p.presentingSetCounts;
      const ratioMatch = p.presentingSetCounts.match(/^(\d+):(\d+):(\d+)$/);
      if (ratioMatch) {
        entry.set1Count = Math.max(entry.set1Count, Number(ratioMatch[1]));
        entry.set2Count = Math.max(entry.set2Count, Number(ratioMatch[2]));
        entry.set3Count = Math.max(entry.set3Count, Number(ratioMatch[3]));
      }
    }
    if (p.presentingRemarks) entry.presentingRemarks = p.presentingRemarks;
    if (p.qualifiedTalkSets && p.qualifiedTalkSets.length > 0) {
      for (const s of p.qualifiedTalkSets) entry.setsWritten.add(s);
    } else if (p.memberStatus === 'presenter') {
      entry.setsWritten.add('set_1');
    }
    if (p.ao2019UpdatedSets && p.ao2019UpdatedSets.length > 0) {
      for (const s of p.ao2019UpdatedSets) entry.ao2019UpdatedSets.add(s);
    }
  }

  // Merge Presenting Team Manifest
  for (const m of presentingTeamsManifest) {
    if (
      m.status === 'active_presenter' ||
      m.status === 'on_leave' ||
      m.status === 'writing_set_2' ||
      m.status === 'writing_set_3'
    ) {
      const entry = upsertTeam(
        m.displayName,
        m.entityType,
        m.homeParish,
        m.profileId,
        m.status
      );
      if (!entry) continue;
      if (m.currentSetWriting === 'set_2' || m.status === 'writing_set_2') {
        entry.setsWritten.add('set_1');
      } else if (m.currentSetWriting === 'set_3' || m.status === 'writing_set_3') {
        entry.setsWritten.add('set_1');
        entry.setsWritten.add('set_2');
      } else if (m.status === 'active_presenter') {
        entry.setsWritten.add('set_1');
      }
    }
  }

  // Record history from weekendTeams
  for (const wt of weekendTeams) {
    const wk = weekendById.get(wt.weekendId);
    if (!wk || !wt.coupleOrPriestName) continue;
    const isPriest = wt.roleType === 'presenting_priest' || wt.coupleOrPriestName.startsWith('Fr.');
    const entry = upsertTeam(wt.coupleOrPriestName, isPriest ? 'priest' : 'couple', '');
    if (!entry) continue;
    const roleLabel =
      wt.roleType === 'set_1'
        ? '1st Setter'
        : wt.roleType === 'set_2'
          ? '2nd Setter'
          : wt.roleType === 'set_3_mentor'
            ? '3rd Setter'
            : wt.roleType === 'presenting_priest'
              ? 'Presenting Priest'
              : 'Admin Couple';
    entry.history.push({
      weekendLabel: formatWeekendName(wk.startDate),
      date: wk.startDate,
      role: roleLabel,
    });
    const wkMs = parseIsoDayMs(wk.startDate);
    const isPast = wkMs !== null && wkMs <= nowMs;
    if (wt.roleType === 'set_1') {
      entry.setsWritten.add('set_1');
      if (isPast) entry.set1Count += 1;
    } else if (wt.roleType === 'set_2') {
      entry.setsWritten.add('set_1');
      entry.setsWritten.add('set_2');
      if (isPast) entry.set2Count += 1;
    } else if (wt.roleType === 'set_3_mentor' || wt.roleType === 'coordinators') {
      entry.setsWritten.add('set_1');
      entry.setsWritten.add('set_2');
      entry.setsWritten.add('set_3');
      if (isPast) entry.set3Count += 1;
    }
  }

  // Record history from weekendRosters
  for (const wr of weekendRosters) {
    if (
      wr.role !== 'Presenting Couple' &&
      wr.role !== 'Team Couple' &&
      wr.role !== 'Team Priest' &&
      wr.role !== 'Head Couple'
    ) {
      continue;
    }
    const wk = weekendById.get(wr.weekendId);
    if (!wk) continue;
    const isPriest = wr.role === 'Team Priest' || wr.participantName.startsWith('Fr.');
    const entry = upsertTeam(wr.participantName, isPriest ? 'priest' : 'couple', '');
    if (!entry) continue;
    const already = entry.history.some((h) => h.date === wk.startDate);
    if (!already) {
      entry.history.push({
        weekendLabel: formatWeekendName(wk.startDate),
        date: wk.startDate,
        role: wr.role,
      });
      const wkMs = parseIsoDayMs(wk.startDate);
      if (wkMs !== null && wkMs <= nowMs) {
        if (wr.role === 'Head Couple') {
          entry.setsWritten.add('set_1');
          entry.setsWritten.add('set_2');
          entry.setsWritten.add('set_3');
          entry.set3Count += 1;
        } else {
          entry.setsWritten.add('set_1');
          entry.set1Count += 1;
        }
      }
    }
  }

  // Record history from rookieWeekendRecords
  for (const rec of rookieWeekendRecords) {
    const entry = upsertTeam(rec.presentingCoupleName, 'couple', '');
    if (!entry) continue;
    if (rec.talkSet === 'set_1') {
      entry.setsWritten.add('set_1');
      entry.set1Count = Math.max(entry.set1Count, rec.presentationOrder);
    } else if (rec.talkSet === 'set_2') {
      entry.setsWritten.add('set_1');
      entry.setsWritten.add('set_2');
      entry.set2Count = Math.max(entry.set2Count, rec.presentationOrder);
    } else if (rec.talkSet === 'set_3') {
      entry.setsWritten.add('set_1');
      entry.setsWritten.add('set_2');
      entry.setsWritten.add('set_3');
      entry.set3Count = Math.max(entry.set3Count, rec.presentationOrder);
    }
    if (!entry.history.some((h) => h.date === rec.presentedAt)) {
      entry.history.push({
        weekendLabel: rec.weekendLabel,
        date: rec.presentedAt,
        role: `${rec.presentationOrder === 1 ? 'Rookie' : '2nd'} ${rec.talkSet.toUpperCase()}`,
      });
    }
  }

  const rows: TeamHeartbeatRow[] = [];

  for (const [key, entry] of byKey.entries()) {
    entry.history.sort((a, b) => b.date.localeCompare(a.date));

    const pastHistory = entry.history.filter((h) => {
      const ms = parseIsoDayMs(h.date);
      return ms !== null && ms <= nowMs;
    });
    const futureHistory = entry.history
      .filter((h) => {
        const ms = parseIsoDayMs(h.date);
        return ms !== null && ms > nowMs;
      })
      .sort((a, b) => a.date.localeCompare(b.date));

    // Also check upcoming weekends' presentingCouple1..3 fields directly
    let nextScheduledWeekend = futureHistory[0]?.weekendLabel ?? '';
    if (!nextScheduledWeekend) {
      const upcomingWk = [...weekends]
        .filter((w) => {
          const ms = parseIsoDayMs(w.startDate);
          return ms !== null && ms > nowMs;
        })
        .sort((a, b) => a.startDate.localeCompare(b.startDate))
        .find((w) =>
          [
            w.presentingCouple1,
            w.presentingCouple2,
            w.presentingCouple3,
            w.presentingPriest,
            w.adminCouple,
          ].some((slot) => slot && normalizeNameKey(slot) === key)
        );
      if (upcomingWk) {
        nextScheduledWeekend = formatWeekendName(upcomingWk.startDate);
      }
    }

    const lastPresentedDate = pastHistory[0]?.date ?? '';
    const lastMs = parseIsoDayMs(lastPresentedDate);
    const monthsSinceLastPresented =
      lastMs !== null ? Math.max(0, Math.floor((nowMs - lastMs) / (86400000 * 30.4375))) : null;

    // Count Team Community Meetings attended
    const teamMeetingsAttended = teamMeetings.filter(
      (ev) =>
        (entry.profileId && ev.attendeeIds.includes(entry.profileId)) ||
        ev.attendeeNames.some((n) => normalizeNameKey(n) === key)
    ).length;

    const needsRechargeFlag =
      monthsSinceLastPresented !== null && monthsSinceLastPresented >= 10;
    const missedMeetingsFlag =
      teamMeetings.length >= 2 && teamMeetingsAttended < Math.ceil(teamMeetings.length / 2);

    let status: TeamHeartbeatRow['status'] = 'active';
    if (entry.statusHint === 'on_leave' || entry.statusHint === 'Inactive') {
      status = 'on_leave';
    } else if (entry.statusHint === 'Emeritus' || entry.statusHint === 'in_memoriam') {
      status = 'emeritus';
    } else if (needsRechargeFlag) {
      status = 'needs_recharge';
    }

    // Canonical Set Progression & Adminization eligibility
    const setsArr = Array.from(entry.setsWritten).sort();
    let progressionEligible: TeamHeartbeatRow['progressionEligible'] = 'none';
    let progressionDetail = 'Continuing active presentation rhythm.';

    if (entry.entityType === 'couple') {
      const hasSet1 = entry.setsWritten.has('set_1');
      const hasSet2 = entry.setsWritten.has('set_2');
      const hasSet3 = entry.setsWritten.has('set_3');

      if (hasSet1 && !hasSet2 && entry.set1Count >= 2) {
        progressionEligible = 'eligible_set_2';
        progressionDetail = `Presented Set 1 ${entry.set1Count}× — ready for Set 2 recommendation from 3rd Setters.`;
      } else if (hasSet1 && hasSet2 && !hasSet3 && entry.set1Count >= 2 && entry.set2Count >= 3) {
        progressionEligible = 'eligible_set_3_admin';
        progressionDetail = `Presented Set 1 (${entry.set1Count}×) & Set 2 (${entry.set2Count}×) — eligible for Set 3 / Adminization discernment.`;
      } else if (hasSet1 && hasSet2 && !hasSet3) {
        progressionDetail = `Set 2 presenter (${entry.set2Count}/3 presentations toward Set 3 / Adminization).`;
      } else if (hasSet1 && !hasSet2) {
        progressionDetail = `Set 1 presenter (${entry.set1Count}/2 presentations toward Set 2).`;
      } else if (hasSet3) {
        progressionDetail = 'Full 3-Setter & Admin-qualified Presenting Couple.';
      }
    } else {
      progressionDetail = 'Active Diocesan Presenting Priest.';
    }

    const affirmations = rookieWeekendRecords.filter(
      (r) => normalizeNameKey(r.presentingCoupleName) === key
    );

    rows.push({
      id: entry.id,
      profileId: entry.profileId,
      displayName: entry.displayName,
      entityType: entry.entityType,
      homeParish: entry.homeParish,
      setsWritten: setsArr,
      set1Presentations: entry.set1Count,
      set2Presentations: entry.set2Count,
      set3Presentations: entry.set3Count,
      lastPresentedDate,
      monthsSinceLastPresented,
      teamMeetingsAttended,
      totalRecentMeetings,
      nextScheduledWeekend,
      status,
      needsRechargeFlag,
      missedMeetingsFlag,
      progressionEligible,
      progressionDetail,
      affirmations,
      presentationHistory: entry.history,
      presentingTeamStatus: entry.presentingTeamStatus,
      writingTalkSet: entry.writingTalkSet,
      ao2019UpdatedSets: Array.from(entry.ao2019UpdatedSets).sort(),
      ao2019TeamMeetingUpdated: entry.ao2019TeamMeetingUpdated,
      workshopperStatus: entry.workshopperStatus,
      presentingSetCounts: entry.presentingSetCounts,
      presentingRemarks: entry.presentingRemarks,
    });
  }

  return rows.sort((a, b) => {
    if (a.status === 'needs_recharge' && b.status !== 'needs_recharge') return -1;
    if (b.status === 'needs_recharge' && a.status !== 'needs_recharge') return 1;
    return a.displayName.localeCompare(b.displayName);
  });
}

// ==============================================================================
// Certified Workshopper Pool Builder
// ==============================================================================
export function buildCertifiedWorkshopperPool(
  heartbeatRows: TeamHeartbeatRow[],
  pairings: WorkshopPairing[],
  communityProfiles: CommunityProfile[],
  overrides: Record<string, Partial<CertifiedWorkshopperRecord>> = {}
): CertifiedWorkshopperRecord[] {
  const profileByKey = new Map(
    communityProfiles.map((p) => [normalizeNameKey(p.displayName), p])
  );

  // Active mentoring count per workshopper (non-weekend_ready pairings count as active load)
  const loadByKey = new Map<string, number>();
  for (const p of pairings) {
    if (p.status === 'weekend_ready') continue;
    const k = normalizeNameKey(p.workshopperName);
    if (!k) continue;
    loadByKey.set(k, (loadByKey.get(k) ?? 0) + 1);
  }

  const threeSetters = heartbeatRows.filter(
    (r) =>
      r.entityType === 'couple' &&
      r.setsWritten.includes('set_3') &&
      r.presentingTeamStatus !== 'non_active'
  );

  // Ensure every workshopper referenced in active pairings appears in the pool too
  const includedKeys = new Set<string>();
  const records: CertifiedWorkshopperRecord[] = [];

  for (const row of threeSetters) {
    const key = normalizeNameKey(row.displayName);
    includedKeys.add(key);
    const prof = profileByKey.get(key);
    const ov = overrides[row.profileId || row.id] ?? {};
    const wsStatus = row.workshopperStatus ?? prof?.workshopperStatus;
    const wsDone = wsStatus === 'facilitator' || wsStatus === 'attended';
    records.push({
      profileId: row.profileId || row.id,
      coupleName: row.displayName,
      homeParish: row.homeParish,
      ownerUid: prof?.claimedByUid || undefined,
      allThreeSetsWritten: ov.allThreeSetsWritten ?? true,
      activePresenterPast12m:
        ov.activePresenterPast12m ??
        (row.presentingTeamStatus !== 'non_active' &&
          (row.monthsSinceLastPresented === null || row.monthsSinceLastPresented <= 12)),
      workshoppersWorkshopDone: ov.workshoppersWorkshopDone ?? wsDone,
      activeInSharingGroup: ov.activeInSharingGroup ?? true,
      zetAndNationalConfirmed: ov.zetAndNationalConfirmed ?? true,
      activeMenteeCount: loadByKey.get(key) ?? 0,
    });
  }

  for (const p of pairings) {
    const key = normalizeNameKey(p.workshopperName);
    if (!key || includedKeys.has(key)) continue;
    includedKeys.add(key);
    const prof = profileByKey.get(key);
    const id = p.workshopperProfileId || prof?.id || `ws-${key.replace(/\s+/g, '-')}`;
    const ov = overrides[id] ?? {};
    records.push({
      profileId: id,
      coupleName: p.workshopperName,
      homeParish: prof?.homeParish || 'Diocese of Parañaque',
      ownerUid: p.workshopperUid || prof?.claimedByUid || undefined,
      allThreeSetsWritten: ov.allThreeSetsWritten ?? true,
      activePresenterPast12m: ov.activePresenterPast12m ?? true,
      workshoppersWorkshopDone: ov.workshoppersWorkshopDone ?? true,
      activeInSharingGroup: ov.activeInSharingGroup ?? true,
      zetAndNationalConfirmed: ov.zetAndNationalConfirmed ?? true,
      activeMenteeCount: loadByKey.get(key) ?? 0,
    });
  }

  return records.sort((a, b) => a.activeMenteeCount - b.activeMenteeCount || a.coupleName.localeCompare(b.coupleName));
}

// ==============================================================================
// Firestore Mappers & Real-Time Subscriptions
// ==============================================================================
function timestampToIso(value: unknown, fallback: string): string {
  if (
    value &&
    typeof value === 'object' &&
    'toDate' in value &&
    typeof (value as { toDate: () => Date }).toDate === 'function'
  ) {
    return (value as { toDate: () => Date }).toDate().toISOString();
  }
  if (typeof value === 'string' && value.trim()) return value;
  return fallback;
}

function mapDocToPreTeam(id: string, data: DocumentData): PreTeamCandidate {
  const nowIso = new Date().toISOString();
  const source: PreTeamDiscernmentSource =
    data.discernmentSource === 'love_circle' || data.discernmentSource === 'bridge'
      ? data.discernmentSource
      : 'weekend';
  const stage: PreTeamPipelineStage =
    data.status === 'kick_off_1' ||
    data.status === 'kick_off_2' ||
    data.status === 'ready_for_deeper' ||
    data.status === 'attended_deeper' ||
    data.status === 'writing'
      ? data.status
      : 'discerned';

  return {
    id,
    profileId: typeof data.profileId === 'string' ? data.profileId : '',
    coupleName: String(data.coupleName ?? ''),
    entityType: data.entityType === 'priest' ? 'priest' : 'couple',
    homeParish: String(data.homeParish ?? ''),
    discernmentSource: source,
    discernedWeekendLabel:
      typeof data.discernedWeekendLabel === 'string' ? data.discernedWeekendLabel : '',
    catholicValidMarriage: Boolean(data.catholicValidMarriage),
    dailyDialogue: Boolean(data.dailyDialogue),
    kickOff1Done: Boolean(data.kickOff1Done),
    kickOff1Date: typeof data.kickOff1Date === 'string' ? data.kickOff1Date : '',
    kickOff2Done: Boolean(data.kickOff2Done),
    kickOff2Date: typeof data.kickOff2Date === 'string' ? data.kickOff2Date : '',
    zetEndorsed: Boolean(data.zetEndorsed),
    zetEndorsedBy: typeof data.zetEndorsedBy === 'string' ? data.zetEndorsedBy : '',
    deeperBatchId: typeof data.deeperBatchId === 'string' ? data.deeperBatchId : '',
    status: stage,
    pastoralNotes: typeof data.pastoralNotes === 'string' ? data.pastoralNotes : '',
    createdAt: timestampToIso(data.createdAt, nowIso),
    updatedAt: timestampToIso(data.updatedAt, nowIso),
  };
}

function mapDocToDeeperBatch(id: string, data: DocumentData): DeeperWeekendBatch {
  const nowIso = new Date().toISOString();
  return {
    id,
    tier: 'national_net',
    batchLabel: String(data.batchLabel ?? ''),
    startDate: String(data.startDate ?? ''),
    endDate: String(data.endDate ?? ''),
    venue: String(data.venue ?? ''),
    nationalPresentingCouple: String(data.nationalPresentingCouple ?? ''),
    nationalPresentingPriest: String(data.nationalPresentingPriest ?? ''),
    attendeeProfileIds: Array.isArray(data.attendeeProfileIds)
      ? data.attendeeProfileIds.map(String)
      : [],
    attendeeHandoffs:
      data.attendeeHandoffs && typeof data.attendeeHandoffs === 'object'
        ? (data.attendeeHandoffs as Record<string, DeeperAttendeeHandoff>)
        : {},
    notes: typeof data.notes === 'string' ? data.notes : '',
    createdAt: timestampToIso(data.createdAt, nowIso),
    updatedAt: timestampToIso(data.updatedAt, nowIso),
  };
}

function mapDocToWorkshopPairing(id: string, data: DocumentData): WorkshopPairing {
  const nowIso = new Date().toISOString();
  const talkSet: 'set_1' | 'set_2' | 'set_3' =
    data.talkSet === 'set_2' || data.talkSet === 'set_3' ? data.talkSet : 'set_1';
  const status: WorkshopPairingStatus =
    data.status === 'drafting' ||
    data.status === 'in_workshopping' ||
    data.status === 'weekend_ready'
      ? data.status
      : 'assigned';

  return {
    id,
    menteeProfileId: String(data.menteeProfileId ?? ''),
    menteeName: String(data.menteeName ?? ''),
    menteeEntityType: data.menteeEntityType === 'priest' ? 'priest' : 'couple',
    workshopperProfileId: String(data.workshopperProfileId ?? ''),
    workshopperName: String(data.workshopperName ?? ''),
    workshopperUid: typeof data.workshopperUid === 'string' ? data.workshopperUid : '',
    talkSet,
    deeperCompletedDate:
      typeof data.deeperCompletedDate === 'string' ? data.deeperCompletedDate : '',
    startDate: String(data.startDate ?? ''),
    targetWeekendId: typeof data.targetWeekendId === 'string' ? data.targetWeekendId : '',
    targetWeekendLabel:
      typeof data.targetWeekendLabel === 'string' ? data.targetWeekendLabel : '',
    targetWeekendDate: typeof data.targetWeekendDate === 'string' ? data.targetWeekendDate : '',
    observingAdminCouple:
      typeof data.observingAdminCouple === 'string' ? data.observingAdminCouple : '',
    status,
    talkChecklists:
      data.talkChecklists && typeof data.talkChecklists === 'object'
        ? createDefaultTalkChecklist(talkSet, data.talkChecklists as Record<string, boolean>)
        : createDefaultTalkChecklist(talkSet),
    lastSessionAt: typeof data.lastSessionAt === 'string' ? data.lastSessionAt : '',
    weekendReadyAt: typeof data.weekendReadyAt === 'string' ? data.weekendReadyAt : '',
    postWeekendFeedback:
      typeof data.postWeekendFeedback === 'string' ? data.postWeekendFeedback : '',
    postWeekendFeedbackBy:
      typeof data.postWeekendFeedbackBy === 'string' ? data.postWeekendFeedbackBy : '',
    checkInLogs: Array.isArray(data.checkInLogs)
      ? (data.checkInLogs as WorkshopCheckInLog[])
      : [],
    createdAt: timestampToIso(data.createdAt, nowIso),
    updatedAt: timestampToIso(data.updatedAt, nowIso),
  };
}

function mapDocToWorkshopSession(
  id: string,
  pairingId: string,
  data: DocumentData
): WorkshopSessionLog {
  const nowIso = new Date().toISOString();
  const role: WorkshopSessionLog['loggedByRole'] =
    data.loggedByRole === 'zet' || data.loggedByRole === 'workshopper'
      ? data.loggedByRole
      : 'pillar_teams';
  return {
    id,
    pairingId,
    sessionDate: String(data.sessionDate ?? ''),
    talksCovered: Array.isArray(data.talksCovered) ? data.talksCovered.map(String) : [],
    readinessNotes: String(data.readinessNotes ?? ''),
    loggedByUid: String(data.loggedByUid ?? ''),
    loggedByName: String(data.loggedByName ?? ''),
    loggedByRole: role,
    createdAt: timestampToIso(data.createdAt, nowIso),
    updatedAt: timestampToIso(data.updatedAt, nowIso),
  };
}

function mapDocToFormationEvent(id: string, data: DocumentData): TeamFormationEvent {
  const nowIso = new Date().toISOString();
  const eventType: TeamFormationEventType =
    data.eventType === 'team_enrichment' ||
    data.eventType === 'workshoppers_workshop' ||
    data.eventType === 'deeper_sweep'
      ? data.eventType
      : 'team_meeting';
  return {
    id,
    eventType,
    title: String(data.title ?? ''),
    date: String(data.date ?? ''),
    venue: String(data.venue ?? ''),
    theme: String(data.theme ?? ''),
    facilitator: typeof data.facilitator === 'string' ? data.facilitator : '',
    attendeeIds: Array.isArray(data.attendeeIds) ? data.attendeeIds.map(String) : [],
    attendeeNames: Array.isArray(data.attendeeNames) ? data.attendeeNames.map(String) : [],
    notes: typeof data.notes === 'string' ? data.notes : '',
    createdAt: timestampToIso(data.createdAt, nowIso),
    updatedAt: timestampToIso(data.updatedAt, nowIso),
  };
}

export function subscribeTeamsPillarWorkspace(
  actorUid: string,
  isBootstrappedZet: boolean,
  isFullSteward: boolean,
  callbacks: {
    onPreTeams: (items: PreTeamCandidate[]) => void;
    onDeeperWeekends: (items: DeeperWeekendBatch[]) => void;
    onPairings: (items: WorkshopPairing[]) => void;
    onFormationEvents: (items: TeamFormationEvent[]) => void;
  }
): () => void {
  const safeUid = sanitizeFirestoreId(actorUid, 'usr');
  const unsubs: Unsubscribe[] = [];

  if (isFullSteward) {
    const ptCol = collection(db, 'preTeamCandidates');
    const ptQ = isBootstrappedZet
      ? ptCol
      : query(ptCol, where('authorizedUids', 'array-contains', safeUid));
    unsubs.push(
      onSnapshot(
        ptQ,
        (snap) => callbacks.onPreTeams(snap.docs.map((d) => mapDocToPreTeam(d.id, d.data()))),
        (err) => console.warn('Pre-Team candidates listener notice:', err.message)
      )
    );

    const dpCol = collection(db, 'deeperWeekends');
    const dpQ = isBootstrappedZet
      ? dpCol
      : query(dpCol, where('authorizedUids', 'array-contains', safeUid));
    unsubs.push(
      onSnapshot(
        dpQ,
        (snap) =>
          callbacks.onDeeperWeekends(
            snap.docs
              .map((d) => mapDocToDeeperBatch(d.id, d.data()))
              .sort((a, b) => b.startDate.localeCompare(a.startDate))
          ),
        (err) => console.warn('Deeper Weekends listener notice:', err.message)
      )
    );

    const evCol = collection(db, 'teamFormationEvents');
    const evQ = isBootstrappedZet
      ? evCol
      : query(evCol, where('authorizedUids', 'array-contains', safeUid));
    unsubs.push(
      onSnapshot(
        evQ,
        (snap) =>
          callbacks.onFormationEvents(
            snap.docs
              .map((d) => mapDocToFormationEvent(d.id, d.data()))
              .sort((a, b) => b.date.localeCompare(a.date))
          ),
        (err) => console.warn('Team formation events listener notice:', err.message)
      )
    );
  }

  // Pairings: Full stewards see authorized/all; Certified Workshoppers see pairings assigned to their UID
  const wpCol = collection(db, 'workshopPairings');
  const wpQ = isBootstrappedZet
    ? wpCol
    : isFullSteward
      ? query(wpCol, where('authorizedUids', 'array-contains', safeUid))
      : query(wpCol, where('workshopperUid', '==', safeUid));

  unsubs.push(
    onSnapshot(
      wpQ,
      (snap) =>
        callbacks.onPairings(snap.docs.map((d) => mapDocToWorkshopPairing(d.id, d.data()))),
      (err) => console.warn('Workshop pairings listener notice:', err.message)
    )
  );

  return () => {
    for (const fn of unsubs) fn();
  };
}

export function subscribeWorkshopPairingSessions(
  pairingId: string,
  actorUid: string,
  isBootstrappedZet: boolean,
  onSessions: (items: WorkshopSessionLog[]) => void
): () => void {
  const safePairingId = sanitizeFirestoreId(pairingId, 'wp');
  const safeUid = sanitizeFirestoreId(actorUid, 'usr');
  const sessCol = collection(db, 'workshopPairings', safePairingId, 'sessions');
  const sessQ = isBootstrappedZet
    ? sessCol
    : query(sessCol, where('authorizedUids', 'array-contains', safeUid));

  return onSnapshot(
    sessQ,
    (snap) => {
      const items = snap.docs
        .map((d) => mapDocToWorkshopSession(d.id, safePairingId, d.data()))
        .sort((a, b) => b.sessionDate.localeCompare(a.sessionDate));
      onSessions(items);
    },
    (err) => console.warn('Workshop sessions listener notice:', err.message)
  );
}

// ==============================================================================
// Firestore CRUD Operations (Blueprint-Synchronized & Clamped)
// ==============================================================================
export async function upsertPreTeamCandidateInFirestore(
  candidate: PreTeamCandidate,
  actorUid: string
): Promise<void> {
  const safeId = sanitizeFirestoreId(candidate.id, 'pt');
  const safeUid = sanitizeFirestoreId(actorUid, 'usr');
  const path = `preTeamCandidates/${safeId}`;
  const ref = doc(db, 'preTeamCandidates', safeId);

  let existingSnap;
  try {
    existingSnap = await getDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  const existingAuthUids =
    existingSnap.exists() && Array.isArray(existingSnap.data().authorizedUids)
      ? (existingSnap.data().authorizedUids as string[])
      : [];
  const authorizedUids = Array.from(new Set([safeUid, ...existingAuthUids])).slice(
    0,
    BLUEPRINT_LIMITS.maxUidList
  );

  const payload: Record<string, unknown> = {
    id: safeId,
    coupleName: clampString(candidate.coupleName || 'Pre-Team Couple', BLUEPRINT_LIMITS.displayName),
    entityType: candidate.entityType === 'priest' ? 'priest' : 'couple',
    homeParish: clampString(candidate.homeParish || 'Diocese of Parañaque', BLUEPRINT_LIMITS.homeParish),
    discernmentSource: candidate.discernmentSource,
    catholicValidMarriage: Boolean(candidate.catholicValidMarriage),
    dailyDialogue: Boolean(candidate.dailyDialogue),
    kickOff1Done: Boolean(candidate.kickOff1Done),
    kickOff2Done: Boolean(candidate.kickOff2Done),
    zetEndorsed: Boolean(candidate.zetEndorsed),
    status: candidate.status,
    authorizedUids,
    updatedAt: serverTimestamp(),
  };

  if (candidate.profileId) payload.profileId = sanitizeFirestoreId(candidate.profileId, 'cp');
  if (candidate.discernedWeekendLabel) {
    payload.discernedWeekendLabel = clampString(candidate.discernedWeekendLabel, BLUEPRINT_LIMITS.displayName);
  }
  if (candidate.kickOff1Date) {
    payload.kickOff1Date = clampString(candidate.kickOff1Date, BLUEPRINT_LIMITS.dateString);
  }
  if (candidate.kickOff2Date) {
    payload.kickOff2Date = clampString(candidate.kickOff2Date, BLUEPRINT_LIMITS.dateString);
  }
  if (candidate.zetEndorsedBy) {
    payload.zetEndorsedBy = clampString(candidate.zetEndorsedBy, BLUEPRINT_LIMITS.displayName);
  }
  if (candidate.deeperBatchId) {
    payload.deeperBatchId = sanitizeFirestoreId(candidate.deeperBatchId, 'dp');
  }
  if (candidate.pastoralNotes) {
    payload.pastoralNotes = clampString(candidate.pastoralNotes, BLUEPRINT_LIMITS.pastoralNotes);
  }

  try {
    if (existingSnap.exists()) {
      await updateDoc(ref, payload);
    } else {
      await setDoc(ref, {
        ...payload,
        createdByUid: safeUid,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(
      error,
      existingSnap.exists() ? OperationType.UPDATE : OperationType.CREATE,
      path
    );
  }
}

export async function deletePreTeamCandidateInFirestore(candidateId: string): Promise<void> {
  const safeId = sanitizeFirestoreId(candidateId, 'pt');
  const path = `preTeamCandidates/${safeId}`;
  try {
    await deleteDoc(doc(db, 'preTeamCandidates', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function upsertDeeperWeekendInFirestore(
  batch: DeeperWeekendBatch,
  actorUid: string
): Promise<void> {
  const safeId = sanitizeFirestoreId(batch.id, 'dp');
  const safeUid = sanitizeFirestoreId(actorUid, 'usr');
  const path = `deeperWeekends/${safeId}`;
  const ref = doc(db, 'deeperWeekends', safeId);

  let existingSnap;
  try {
    existingSnap = await getDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  const existingAuthUids =
    existingSnap.exists() && Array.isArray(existingSnap.data().authorizedUids)
      ? (existingSnap.data().authorizedUids as string[])
      : [];
  const authorizedUids = Array.from(new Set([safeUid, ...existingAuthUids])).slice(
    0,
    BLUEPRINT_LIMITS.maxUidList
  );

  const attendeeProfileIds = batch.attendeeProfileIds
    .slice(0, BLUEPRINT_LIMITS.maxAttendeeList)
    .map((id) => sanitizeFirestoreId(id, 'att'));

  const payload: Record<string, unknown> = {
    id: safeId,
    tier: 'national_net',
    batchLabel: clampString(batch.batchLabel || 'National Deeper Weekend', BLUEPRINT_LIMITS.batchLabel),
    startDate: clampString(batch.startDate || '', BLUEPRINT_LIMITS.dateString),
    endDate: clampString(batch.endDate || '', BLUEPRINT_LIMITS.dateString),
    venue: clampString(batch.venue || '', BLUEPRINT_LIMITS.eventVenue),
    nationalPresentingCouple: clampString(batch.nationalPresentingCouple || '', BLUEPRINT_LIMITS.displayName),
    nationalPresentingPriest: clampString(batch.nationalPresentingPriest || '', BLUEPRINT_LIMITS.displayName),
    attendeeProfileIds,
    attendeeHandoffs: batch.attendeeHandoffs ?? {},
    authorizedUids,
    updatedAt: serverTimestamp(),
  };

  if (batch.notes) {
    payload.notes = clampString(batch.notes, BLUEPRINT_LIMITS.pastoralNotes);
  }

  try {
    if (existingSnap.exists()) {
      await updateDoc(ref, payload);
    } else {
      await setDoc(ref, {
        ...payload,
        createdByUid: safeUid,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(
      error,
      existingSnap.exists() ? OperationType.UPDATE : OperationType.CREATE,
      path
    );
  }
}

export async function upsertWorkshopPairingInFirestore(
  pairing: WorkshopPairing,
  actorUid: string
): Promise<void> {
  const safeId = sanitizeFirestoreId(pairing.id, 'wp');
  const safeUid = sanitizeFirestoreId(actorUid, 'usr');
  const path = `workshopPairings/${safeId}`;
  const ref = doc(db, 'workshopPairings', safeId);

  let existingSnap;
  try {
    existingSnap = await getDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  const existingAuthUids =
    existingSnap.exists() && Array.isArray(existingSnap.data().authorizedUids)
      ? (existingSnap.data().authorizedUids as string[])
      : [];
  const nextAuthSet = new Set<string>([safeUid, ...existingAuthUids]);
  if (pairing.workshopperUid) {
    nextAuthSet.add(sanitizeFirestoreId(pairing.workshopperUid, 'ws'));
  }
  const authorizedUids = Array.from(nextAuthSet).slice(0, BLUEPRINT_LIMITS.maxUidList);

  const cleanCheckIns = (pairing.checkInLogs ?? [])
    .slice(0, BLUEPRINT_LIMITS.maxCheckInLogs)
    .map((c) => ({
      sentAt: clampString(c.sentAt, BLUEPRINT_LIMITS.dateString),
      sentBy: clampString(c.sentBy, BLUEPRINT_LIMITS.displayName),
      message: clampString(c.message, BLUEPRINT_LIMITS.checkInMessage),
      ccZet: Boolean(c.ccZet),
    }));

  const payload: Record<string, unknown> = {
    id: safeId,
    menteeProfileId: pairing.menteeProfileId
      ? sanitizeFirestoreId(pairing.menteeProfileId, 'cp')
      : '',
    menteeName: clampString(pairing.menteeName || 'Mentee Couple', BLUEPRINT_LIMITS.displayName),
    menteeEntityType: pairing.menteeEntityType === 'priest' ? 'priest' : 'couple',
    workshopperProfileId: pairing.workshopperProfileId
      ? sanitizeFirestoreId(pairing.workshopperProfileId, 'cp')
      : '',
    workshopperName: clampString(pairing.workshopperName || 'Workshopper Couple', BLUEPRINT_LIMITS.displayName),
    talkSet: pairing.talkSet,
    startDate: clampString(pairing.startDate || new Date().toISOString().slice(0, 10), BLUEPRINT_LIMITS.dateString),
    status: pairing.status,
    talkChecklists: createDefaultTalkChecklist(pairing.talkSet, pairing.talkChecklists),
    checkInLogs: cleanCheckIns,
    authorizedUids,
    updatedAt: serverTimestamp(),
  };

  if (pairing.workshopperUid) {
    payload.workshopperUid = sanitizeFirestoreId(pairing.workshopperUid, 'usr');
  }
  if (pairing.deeperCompletedDate) {
    payload.deeperCompletedDate = clampString(pairing.deeperCompletedDate, BLUEPRINT_LIMITS.dateString);
  }
  if (pairing.targetWeekendId) {
    payload.targetWeekendId = sanitizeFirestoreId(pairing.targetWeekendId, 'wknd');
  }
  if (pairing.targetWeekendLabel) {
    payload.targetWeekendLabel = clampString(pairing.targetWeekendLabel, BLUEPRINT_LIMITS.displayName);
  }
  if (pairing.targetWeekendDate) {
    payload.targetWeekendDate = clampString(pairing.targetWeekendDate, BLUEPRINT_LIMITS.dateString);
  }
  if (pairing.observingAdminCouple) {
    payload.observingAdminCouple = clampString(pairing.observingAdminCouple, BLUEPRINT_LIMITS.displayName);
  }
  if (pairing.lastSessionAt) {
    payload.lastSessionAt = clampString(pairing.lastSessionAt, BLUEPRINT_LIMITS.dateString);
  }
  if (pairing.weekendReadyAt) {
    payload.weekendReadyAt = clampString(pairing.weekendReadyAt, BLUEPRINT_LIMITS.dateString);
  }
  if (pairing.postWeekendFeedback) {
    payload.postWeekendFeedback = clampString(pairing.postWeekendFeedback, BLUEPRINT_LIMITS.pastoralNotes);
  }
  if (pairing.postWeekendFeedbackBy) {
    payload.postWeekendFeedbackBy = clampString(pairing.postWeekendFeedbackBy, BLUEPRINT_LIMITS.displayName);
  }

  try {
    if (existingSnap.exists()) {
      await updateDoc(ref, payload);
    } else {
      await setDoc(ref, {
        ...payload,
        createdByUid: safeUid,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(
      error,
      existingSnap.exists() ? OperationType.UPDATE : OperationType.CREATE,
      path
    );
  }
}

/**
 * Tier-2 scoped update for Certified Workshoppers updating ONLY talkChecklists, status, lastSessionAt, weekendReadyAt.
 */
export async function updateWorkshopPairingChecklistAsWorkshopper(
  pairingId: string,
  talkSet: 'set_1' | 'set_2' | 'set_3',
  patch: {
    talkChecklists: Record<string, boolean>;
    status: WorkshopPairingStatus;
    lastSessionAt?: string;
    weekendReadyAt?: string;
  }
): Promise<void> {
  const safeId = sanitizeFirestoreId(pairingId, 'wp');
  const path = `workshopPairings/${safeId}`;
  const ref = doc(db, 'workshopPairings', safeId);

  const payload: Record<string, unknown> = {
    talkChecklists: createDefaultTalkChecklist(talkSet, patch.talkChecklists),
    status: patch.status,
    updatedAt: serverTimestamp(),
  };
  if (patch.lastSessionAt) {
    payload.lastSessionAt = clampString(patch.lastSessionAt, BLUEPRINT_LIMITS.dateString);
  }
  if (patch.weekendReadyAt) {
    payload.weekendReadyAt = clampString(patch.weekendReadyAt, BLUEPRINT_LIMITS.dateString);
  }

  try {
    await updateDoc(ref, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteWorkshopPairingInFirestore(pairingId: string): Promise<void> {
  const safeId = sanitizeFirestoreId(pairingId, 'wp');
  const path = `workshopPairings/${safeId}`;
  try {
    await deleteDoc(doc(db, 'workshopPairings', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function addWorkshopSessionInFirestore(
  pairing: WorkshopPairing,
  session: WorkshopSessionLog,
  actorUid: string
): Promise<void> {
  const safePairingId = sanitizeFirestoreId(pairing.id, 'wp');
  const safeSessionId = sanitizeFirestoreId(session.id, 'sess');
  const safeUid = sanitizeFirestoreId(actorUid, 'usr');

  // Ensure parent pairing exists in Firestore for Master Gate
  const parentRef = doc(db, 'workshopPairings', safePairingId);
  const parentSnap = await getDoc(parentRef);
  if (!parentSnap.exists()) {
    await upsertWorkshopPairingInFirestore(pairing, actorUid);
  }

  const path = `workshopPairings/${safePairingId}/sessions/${safeSessionId}`;
  const ref = doc(db, 'workshopPairings', safePairingId, 'sessions', safeSessionId);

  const authSet = new Set<string>([safeUid]);
  if (pairing.workshopperUid) {
    authSet.add(sanitizeFirestoreId(pairing.workshopperUid, 'usr'));
  }

  const payload = {
    id: safeSessionId,
    pairingId: safePairingId,
    sessionDate: clampString(session.sessionDate || new Date().toISOString().slice(0, 10), BLUEPRINT_LIMITS.dateString),
    talksCovered: (session.talksCovered ?? [])
      .slice(0, BLUEPRINT_LIMITS.maxTalksCovered)
      .map((t) => clampString(t, 100)),
    readinessNotes: clampString(session.readinessNotes || '', BLUEPRINT_LIMITS.readinessNotes),
    loggedByUid: safeUid,
    loggedByName: clampString(session.loggedByName || 'Workshopper', BLUEPRINT_LIMITS.displayName),
    loggedByRole: session.loggedByRole,
    authorizedUids: Array.from(authSet).slice(0, BLUEPRINT_LIMITS.maxUidList),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(ref, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function upsertTeamFormationEventInFirestore(
  event: TeamFormationEvent,
  actorUid: string
): Promise<void> {
  const safeId = sanitizeFirestoreId(event.id, 'tfe');
  const safeUid = sanitizeFirestoreId(actorUid, 'usr');
  const path = `teamFormationEvents/${safeId}`;
  const ref = doc(db, 'teamFormationEvents', safeId);

  let existingSnap;
  try {
    existingSnap = await getDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  const existingAuthUids =
    existingSnap.exists() && Array.isArray(existingSnap.data().authorizedUids)
      ? (existingSnap.data().authorizedUids as string[])
      : [];
  const authorizedUids = Array.from(new Set([safeUid, ...existingAuthUids])).slice(
    0,
    BLUEPRINT_LIMITS.maxUidList
  );

  const payload: Record<string, unknown> = {
    id: safeId,
    eventType: event.eventType,
    title: clampString(event.title || 'Team Formation Gathering', BLUEPRINT_LIMITS.eventTitle),
    date: clampString(event.date || '', BLUEPRINT_LIMITS.dateString),
    venue: clampString(event.venue || '', BLUEPRINT_LIMITS.eventVenue),
    theme: clampString(event.theme || '', BLUEPRINT_LIMITS.eventTheme),
    attendeeIds: (event.attendeeIds ?? [])
      .slice(0, BLUEPRINT_LIMITS.maxAttendeeList)
      .map((i) => sanitizeFirestoreId(i, 'att')),
    attendeeNames: (event.attendeeNames ?? [])
      .slice(0, BLUEPRINT_LIMITS.maxAttendeeList)
      .map((n) => clampString(n, BLUEPRINT_LIMITS.displayName)),
    authorizedUids,
    updatedAt: serverTimestamp(),
  };

  if (event.facilitator) {
    payload.facilitator = clampString(event.facilitator, BLUEPRINT_LIMITS.displayName);
  }
  if (event.notes) {
    payload.notes = clampString(event.notes, BLUEPRINT_LIMITS.pastoralNotes);
  }

  try {
    if (existingSnap.exists()) {
      await updateDoc(ref, payload);
    } else {
      await setDoc(ref, {
        ...payload,
        createdByUid: safeUid,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(
      error,
      existingSnap.exists() ? OperationType.UPDATE : OperationType.CREATE,
      path
    );
  }
}

export async function deleteTeamFormationEventInFirestore(eventId: string): Promise<void> {
  const safeId = sanitizeFirestoreId(eventId, 'tfe');
  const path = `teamFormationEvents/${safeId}`;
  try {
    await deleteDoc(doc(db, 'teamFormationEvents', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveWeekendTeamSlottingToFirestore(
  weekend: WeekendBatch,
  actorUid: string
): Promise<void> {
  await syncWeekendToFirestore({ ...weekend, pillar2Synced: true }, actorUid);
}

// ==============================================================================
// Deterministic Initial Seed Data (Grounded in Diocese of Parañaque Community)
// ==============================================================================
export function buildInitialPreTeamCandidates(
  manifest: PresentingTeamManifest[]
): PreTeamCandidate[] {
  const nowIso = new Date().toISOString();
  const fromManifest = manifest
    .filter(
      (m) =>
        m.status === 'discerned' ||
        m.status === 'deeper_scheduled' ||
        m.status === 'deeper_completed'
    )
    .map<PreTeamCandidate>((m, idx) => ({
      id: `pt-${m.id}`,
      profileId: m.profileId || '',
      coupleName: m.displayName,
      entityType: m.entityType,
      homeParish: m.homeParish,
      discernmentSource: idx % 2 === 0 ? 'weekend' : 'love_circle',
      discernedWeekendLabel: m.deeperWeekendDate ? `Deeper Target ${m.deeperWeekendDate}` : 'WWME DOP Weekend',
      catholicValidMarriage: true,
      dailyDialogue: true,
      kickOff1Done: m.status !== 'discerned',
      kickOff1Date: m.status !== 'discerned' ? '2026-09-12' : '',
      kickOff2Done: m.status === 'deeper_scheduled' || m.status === 'deeper_completed',
      kickOff2Date:
        m.status === 'deeper_scheduled' || m.status === 'deeper_completed' ? '2026-10-04' : '',
      zetEndorsed: m.status === 'deeper_scheduled' || m.status === 'deeper_completed',
      zetEndorsedBy:
        m.status === 'deeper_scheduled' || m.status === 'deeper_completed'
          ? 'Jonathan❤️Eden Catalla (ZET)'
          : '',
      deeperBatchId:
        m.status === 'deeper_scheduled' || m.status === 'deeper_completed'
          ? 'dp-net-2027-q1'
          : '',
      status:
        m.status === 'deeper_completed'
          ? 'attended_deeper'
          : m.status === 'deeper_scheduled'
            ? 'ready_for_deeper'
            : 'kick_off_1',
      pastoralNotes:
        m.notes ||
        'Warm sacramental witness during Love Circle sharing; joyful openness to presenting.',
      createdAt: nowIso,
      updatedAt: nowIso,
    }));

  if (fromManifest.length >= 3) return fromManifest;

  const defaults: PreTeamCandidate[] = [
    {
      id: 'pt-dop-abrajano',
      profileId: 'cp-dop-038',
      coupleName: 'Butch❤️Mariel Abrajano',
      entityType: 'couple',
      homeParish: 'Diocese of Parañaque',
      discernmentSource: 'weekend',
      discernedWeekendLabel: 'WWME DOP Weekend',
      catholicValidMarriage: true,
      dailyDialogue: true,
      kickOff1Done: true,
      kickOff1Date: '2024-02-10',
      kickOff2Done: true,
      kickOff2Date: '2024-03-16',
      zetEndorsed: true,
      zetEndorsedBy: 'Jonathan❤️Eden Catalla (ZET)',
      deeperBatchId: 'dp-net-2026-q2',
      status: 'attended_deeper',
      pastoralNotes:
        'PT Formation, Deeper & Sweep completed; Set 1 AO2019 talk writing with Enjie❤️Edna Vargas.',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'pt-dop-llado',
      profileId: 'cp-dop-040',
      coupleName: 'Gorby❤️Dani Llado',
      entityType: 'couple',
      homeParish: 'Diocese of Parañaque',
      discernmentSource: 'weekend',
      discernedWeekendLabel: 'WWME DOP Weekend',
      catholicValidMarriage: true,
      dailyDialogue: true,
      kickOff1Done: true,
      kickOff1Date: '2023-10-14',
      kickOff2Done: true,
      kickOff2Date: '2023-11-18',
      zetEndorsed: true,
      zetEndorsedBy: 'Jonathan❤️Eden Catalla (ZET)',
      deeperBatchId: 'dp-net-2026-q2',
      status: 'attended_deeper',
      pastoralNotes:
        'PT Formation, Deeper & Sweep completed; Set 1 AO2019 talk writing with Enjie❤️Edna Vargas.',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'pt-dop-mangussad-pg',
      profileId: 'cp-dop-068',
      coupleName: 'Peter❤️Gaby Mangussad',
      entityType: 'couple',
      homeParish: 'Diocese of Parañaque',
      discernmentSource: 'love_circle',
      discernedWeekendLabel: 'WWME DOP Weekend',
      catholicValidMarriage: true,
      dailyDialogue: true,
      kickOff1Done: true,
      kickOff1Date: '2025-05-10',
      kickOff2Done: true,
      kickOff2Date: '2025-06-14',
      zetEndorsed: true,
      zetEndorsedBy: 'Jonathan❤️Eden Catalla (ZET)',
      deeperBatchId: 'dp-net-2026-q2',
      status: 'attended_deeper',
      pastoralNotes:
        'PT Formation & Deeper completed; paired with Workshopper Mags❤️Iris Limcaco for Set 1 AO2019 talks.',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'pt-dop-cosme',
      profileId: 'pr-dop-006',
      coupleName: 'Fr. Kevin Joshua Cosme',
      entityType: 'priest',
      homeParish: 'Parish of the Last Supper',
      discernmentSource: 'bridge',
      discernedWeekendLabel: 'Clergy Discernment',
      catholicValidMarriage: true,
      dailyDialogue: true,
      kickOff1Done: false,
      kickOff1Date: '',
      kickOff2Done: false,
      kickOff2Date: '',
      zetEndorsed: false,
      zetEndorsedBy: '',
      deeperBatchId: '',
      status: 'discerned',
      pastoralNotes: 'Assigned to Parish of the Last Supper.',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'pt-dop-pollicar',
      profileId: 'cp-dop-090',
      coupleName: 'Jay Pollicar❤️Coy Raymundo',
      entityType: 'couple',
      homeParish: 'Diocese of Parañaque',
      discernmentSource: 'love_circle',
      discernedWeekendLabel: 'WWME DOP Weekend',
      catholicValidMarriage: true,
      dailyDialogue: true,
      kickOff1Done: true,
      kickOff1Date: '2026-08-15',
      kickOff2Done: false,
      kickOff2Date: '',
      zetEndorsed: false,
      zetEndorsedBy: '',
      deeperBatchId: '',
      status: 'kick_off_1',
      pastoralNotes: 'PT Formation in progress; praying warmly for their family.',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'pt-dop-abellon',
      profileId: 'cp-dop-098',
      coupleName: 'Homer❤️Lori Abellon',
      entityType: 'couple',
      homeParish: 'Diocese of Parañaque',
      discernmentSource: 'weekend',
      discernedWeekendLabel: 'WWME DOP Weekend',
      catholicValidMarriage: true,
      dailyDialogue: true,
      kickOff1Done: false,
      kickOff1Date: '',
      kickOff2Done: false,
      kickOff2Date: '',
      zetEndorsed: false,
      zetEndorsedBy: '',
      deeperBatchId: '',
      status: 'discerned',
      pastoralNotes: 'Discerned Pre-Team couple for upcoming Kick-Off 1.',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'pt-dop-castillo-ja',
      profileId: 'cp-dop-102',
      coupleName: 'Jason❤️Agnes Castillo',
      entityType: 'couple',
      homeParish: 'Diocese of Parañaque',
      discernmentSource: 'weekend',
      discernedWeekendLabel: 'WWME DOP Weekend',
      catholicValidMarriage: true,
      dailyDialogue: true,
      kickOff1Done: false,
      kickOff1Date: '',
      kickOff2Done: false,
      kickOff2Date: '',
      zetEndorsed: false,
      zetEndorsedBy: '',
      deeperBatchId: '',
      status: 'discerned',
      pastoralNotes: 'Discerned Pre-Team couple for upcoming Kick-Off 1.',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];

  const existingNames = new Set(fromManifest.map((f) => normalizeNameKey(f.coupleName)));
  return [
    ...fromManifest,
    ...defaults.filter((d) => !existingNames.has(normalizeNameKey(d.coupleName))),
  ];
}

export function buildInitialDeeperWeekends(): DeeperWeekendBatch[] {
  const nowIso = new Date().toISOString();
  return [
    {
      id: 'dp-net-2027-q1',
      tier: 'national_net',
      batchLabel: 'NET National Deeper Weekend — Q1 2027 (Luzon South)',
      startDate: '2027-01-23',
      endDate: '2027-01-24',
      venue: 'St. Joseph Friary / Retreat and Spirituality Center',
      nationalPresentingCouple: 'Rene❤️Liza Mendoza (NET)',
      nationalPresentingPriest: 'Fr. Noel Azupardo (NET)',
      attendeeProfileIds: ['cp-dop-090', 'cp-dop-098'],
      attendeeHandoffs: {
        'cp-dop-090': {
          profileId: 'cp-dop-090',
          coupleName: 'Jay Pollicar❤️Coy Raymundo',
          attended: false,
          outlineProvided: true,
          workshopperName: 'Dado❤️Cory Hipolito',
          workshopperProfileId: 'cp-dop-001',
          targetRookieWeekendId: 'wknd-may-27',
        },
        'cp-dop-098': {
          profileId: 'cp-dop-098',
          coupleName: 'Homer❤️Lori Abellon',
          attended: false,
          outlineProvided: true,
          workshopperName: 'Jonathan❤️Eden Catalla',
          workshopperProfileId: 'cp-master-zet',
          targetRookieWeekendId: 'wknd-may-27',
        },
      },
      notes: 'NET-owned National Deeper Weekend; Diocese of Parañaque sponsoring endorsed pre-teams.',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'dp-net-2026-q2',
      tier: 'national_net',
      batchLabel: 'NET National Deeper Weekend — Q2 2026 (Tagaytay)',
      startDate: '2026-06-20',
      endDate: '2026-06-21',
      venue: 'Betania Retreat House, Tagaytay',
      nationalPresentingCouple: 'Manny❤️Tessie Reyes (NET)',
      nationalPresentingPriest: 'Fr. Joel Sulse (NET)',
      attendeeProfileIds: ['cp-dop-038', 'cp-dop-040', 'cp-dop-068'],
      attendeeHandoffs: {
        'cp-dop-038': {
          profileId: 'cp-dop-038',
          coupleName: 'Butch❤️Mariel Abrajano',
          attended: true,
          outlineProvided: true,
          workshopperName: 'Enjie❤️Edna Vargas',
          workshopperProfileId: 'cp-dop-002',
          targetRookieWeekendId: 'wknd-feb-27',
        },
        'cp-dop-040': {
          profileId: 'cp-dop-040',
          coupleName: 'Gorby❤️Dani Llado',
          attended: true,
          outlineProvided: true,
          workshopperName: 'Enjie❤️Edna Vargas',
          workshopperProfileId: 'cp-dop-002',
          targetRookieWeekendId: 'wknd-feb-27',
        },
        'cp-dop-068': {
          profileId: 'cp-dop-068',
          coupleName: 'Peter❤️Gaby Mangussad',
          attended: true,
          outlineProvided: true,
          workshopperName: 'Mags❤️Iris Limcaco',
          workshopperProfileId: 'cp-dop-014',
          targetRookieWeekendId: 'wknd-feb-27',
        },
      },
      notes: 'DOP pre-team couples commissioned with AO2019 outlines & Set 1 workshoppers.',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];
}

export function buildInitialWorkshopPairings(weekends: WeekendBatch[]): WorkshopPairing[] {
  const nowIso = new Date().toISOString();
  const nextWk = weekends.find((w) => w.id === 'wknd-feb-27') ?? weekends[0];
  const nextWkDate = nextWk?.startDate ?? '2027-02-19';
  const nextWkLabel = nextWk ? formatWeekendName(nextWk.startDate) : "Feb '27";

  return [
    {
      id: 'wp-dop-jay-ana-s2',
      menteeProfileId: 'cp-dop-jay-ana',
      menteeName: 'Jay❤️Ana Mangussad',
      menteeEntityType: 'couple',
      workshopperProfileId: 'cp-dop-001',
      workshopperName: 'Dado❤️Cory Hipolito',
      talkSet: 'set_2',
      deeperCompletedDate: '2024-06-21',
      startDate: '2026-07-05',
      targetWeekendId: nextWk?.id ?? 'wknd-feb-27',
      targetWeekendLabel: nextWkLabel,
      targetWeekendDate: nextWkDate,
      observingAdminCouple: 'Enjie❤️Edna Vargas',
      status: 'in_workshopping',
      talkChecklists: {
        marriage_in_world: true,
        gods_plan: true,
        sacrament_matrimony: false,
        couple_dialogue: false,
      },
      lastSessionAt: '2026-11-24',
      weekendReadyAt: '',
      postWeekendFeedback: '',
      checkInLogs: [
        {
          sentAt: '2026-11-10',
          sentBy: 'Pillar 2 Coordinator',
          message: 'Praying for your Set 2 AO2019 talk writing & workshopping sessions!',
          ccZet: false,
        },
      ],
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'wp-dop-abrajano-s1',
      menteeProfileId: 'cp-dop-038',
      menteeName: 'Butch❤️Mariel Abrajano',
      menteeEntityType: 'couple',
      workshopperProfileId: 'cp-dop-002',
      workshopperName: 'Enjie❤️Edna Vargas',
      talkSet: 'set_1',
      deeperCompletedDate: '2024-06-21',
      startDate: '2024-08-01',
      targetWeekendId: nextWk?.id ?? 'wknd-feb-27',
      targetWeekendLabel: nextWkLabel,
      targetWeekendDate: nextWkDate,
      observingAdminCouple: 'Jonathan❤️Eden Catalla',
      status: 'in_workshopping',
      talkChecklists: {
        encounter_with_self: true,
        listening: true,
        risking: false,
        keeping_priority: false,
      },
      lastSessionAt: '2026-11-18',
      weekendReadyAt: '',
      postWeekendFeedback: '',
      checkInLogs: [],
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'wp-dop-llado-s1',
      menteeProfileId: 'cp-dop-040',
      menteeName: 'Gorby❤️Dani Llado',
      menteeEntityType: 'couple',
      workshopperProfileId: 'cp-dop-002',
      workshopperName: 'Enjie❤️Edna Vargas',
      talkSet: 'set_1',
      deeperCompletedDate: '2024-02-20',
      startDate: '2024-03-10',
      targetWeekendId: nextWk?.id ?? 'wknd-feb-27',
      targetWeekendLabel: nextWkLabel,
      targetWeekendDate: nextWkDate,
      observingAdminCouple: 'Mags❤️Iris Limcaco',
      status: 'in_workshopping',
      talkChecklists: {
        encounter_with_self: true,
        listening: true,
        risking: false,
        keeping_priority: false,
      },
      lastSessionAt: '2026-11-12',
      weekendReadyAt: '',
      postWeekendFeedback: '',
      checkInLogs: [],
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'wp-dop-peter-gaby-s1',
      menteeProfileId: 'cp-dop-068',
      menteeName: 'Peter❤️Gaby Mangussad',
      menteeEntityType: 'couple',
      workshopperProfileId: 'cp-dop-014',
      workshopperName: 'Mags❤️Iris Limcaco',
      talkSet: 'set_1',
      deeperCompletedDate: '2025-07-15',
      startDate: '2026-08-15',
      targetWeekendId: nextWk?.id ?? 'wknd-feb-27',
      targetWeekendLabel: nextWkLabel,
      targetWeekendDate: nextWkDate,
      observingAdminCouple: 'Bob❤️Amy Dela Cruz',
      status: 'drafting',
      talkChecklists: {
        encounter_with_self: true,
        listening: false,
        risking: false,
        keeping_priority: false,
      },
      lastSessionAt: '2026-11-28',
      weekendReadyAt: '',
      postWeekendFeedback: '',
      checkInLogs: [],
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'wp-seed-4',
      menteeProfileId: 'cp-rolly-joyce',
      menteeName: 'Rolly❤️Joyce Delos Reyes',
      menteeEntityType: 'couple',
      workshopperProfileId: 'cp-jonathan-eden',
      workshopperName: 'Jonathan❤️Eden Catalla',
      talkSet: 'set_1',
      deeperCompletedDate: '2026-08-10',
      startDate: '2026-08-25',
      targetWeekendId: '',
      targetWeekendLabel: "May '27 Target",
      targetWeekendDate: '2027-05-22',
      observingAdminCouple: 'Dado❤️Cory Hipolito',
      status: 'assigned',
      talkChecklists: {
        encounter_with_self: false,
        listening: false,
        risking: false,
        keeping_priority: false,
      },
      lastSessionAt: '2026-09-01',
      weekendReadyAt: '',
      postWeekendFeedback: '',
      checkInLogs: [],
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];
}

export function buildInitialWorkshopSessions(): Record<string, WorkshopSessionLog[]> {
  const nowIso = new Date().toISOString();
  return {
    'wp-seed-1': [
      {
        id: 'sess-seed-1',
        pairingId: 'wp-seed-1',
        sessionDate: '2026-11-24',
        talksCovered: ['Risking'],
        readinessNotes:
          'Clear AO2019 outline alignment and heartfelt personal sharing; timing is 32 mins (on target). Ready to begin Keeping Priority next week.',
        loggedByUid: 'seed-ws',
        loggedByName: 'Dado❤️Cory Hipolito',
        loggedByRole: 'workshopper',
        createdAt: nowIso,
        updatedAt: nowIso,
      },
      {
        id: 'sess-seed-2',
        pairingId: 'wp-seed-1',
        sessionDate: '2026-11-08',
        talksCovered: ['Encounter with Self', 'Listening'],
        readinessNotes:
          'Both talks polished and paced smoothly; dialogue question delivery is warm and unhurried.',
        loggedByUid: 'seed-ws',
        loggedByName: 'Dado❤️Cory Hipolito',
        loggedByRole: 'workshopper',
        createdAt: nowIso,
        updatedAt: nowIso,
      },
    ],
    'wp-seed-2': [
      {
        id: 'sess-seed-3',
        pairingId: 'wp-seed-2',
        sessionDate: '2026-10-18',
        talksCovered: ['Encounter with Self', 'Listening'],
        readinessNotes:
          'Strong opening witness; scheduled follow-up for Risking outline walk-through.',
        loggedByUid: 'seed-ws',
        loggedByName: 'Eric❤️Judy Saclamitao',
        loggedByRole: 'workshopper',
        createdAt: nowIso,
        updatedAt: nowIso,
      },
    ],
  };
}

export function buildInitialTeamFormationEvents(): TeamFormationEvent[] {
  const nowIso = new Date().toISOString();
  return [
    {
      id: 'tfe-seed-1',
      eventType: 'team_meeting',
      title: 'Diocesan Team Community Meeting — Advent Emmaus Walk',
      date: '2026-12-13',
      venue: "St. Andrew's Cathedral Pastoral Hall, Parañaque",
      theme: '10/10 Dialogue & Emmaus Sharing: Keeping Our Sacramental Fire Alive',
      facilitator: 'Jonathan❤️Eden Catalla & Fr. Edgar Moron',
      attendeeIds: ['cp-jonathan-eden', 'cp-dado-cory', 'cp-eric-judy', 'cp-benjie-chita', 'cp-noy-rona'],
      attendeeNames: [
        'Jonathan❤️Eden Catalla',
        'Dado❤️Cory Hipolito',
        'Eric❤️Judy Saclamitao',
        'Benjie❤️Chita Datoc',
        'Noy❤️Rona Tobias',
      ],
      notes: 'Bring 10/10 notebooks for Emmaus couple sharing and Q1 2027 Weekend commissioning prayers.',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'tfe-seed-2',
      eventType: 'team_enrichment',
      title: 'Daylong Team Enrichment & Dialogue Journey (LCDJ) Refresher',
      date: '2027-01-17',
      venue: 'Presentation of the Child Jesus Parish, BF Homes',
      theme: 'Returning to Our First Love — Renewal for Teams Approaching 12-Month Recharge',
      facilitator: 'Dado❤️Cory Hipolito',
      attendeeIds: ['cp-dado-cory', 'cp-enjie-edna', 'cp-vic-marivic'],
      attendeeNames: ['Dado❤️Cory Hipolito', 'Enjie❤️Edna Vargas', 'Vic❤️Marivic Aquino'],
      notes: 'Specially inviting presenting teams who have not given an original Weekend in the past 10–12 months.',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'tfe-seed-3',
      eventType: 'workshoppers_workshop',
      title: "Certified Workshopper's Workshop & AO2019 Fidelity Sweep",
      date: '2027-02-07',
      venue: 'San Antonio de Padua Parish, Better Living',
      theme: 'Mentoring with Humility: Accompanying Rookies Across Sets 1–3 Without Overwriting Their Voice',
      facilitator: 'NET Formation Liaison & Pillar 2',
      attendeeIds: ['cp-jonathan-eden', 'cp-dado-cory', 'cp-eric-judy', 'cp-benjie-chita'],
      attendeeNames: [
        'Jonathan❤️Eden Catalla',
        'Dado❤️Cory Hipolito',
        'Eric❤️Judy Saclamitao',
        'Benjie❤️Chita Datoc',
      ],
      notes: 'Required annual refresher for certified 3-setter workshoppers mentoring diocesan rookies.',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'tfe-seed-4',
      eventType: 'deeper_sweep',
      title: 'Harana & Deeper Sweep — Commissioning Pre-Teams for Q1',
      date: '2027-01-10',
      venue: 'Resurrection of Our Lord Parish, BF Homes',
      theme: 'Walking Together into the Deeper Call: Pre-Deeper Fellowship & Song',
      facilitator: 'Pillar 2 Formation Core',
      attendeeIds: ['cp-jay-goyi', 'cp-fr-marco', 'cp-doods-rochelle'],
      attendeeNames: ['Jay❤️Goyi Layug', 'Fr. Marco Villanueva', 'Doods❤️Rochelle Albis'],
      notes: 'Warm community harana and pre-deeper briefing for ZET-endorsed couples and clergy.',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];
}
