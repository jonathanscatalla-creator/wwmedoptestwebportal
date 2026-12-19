import type {
  BoardQualificationCheck,
  BoardQualificationSnapshot,
  CommunityProfile,
  EcclesialLevel,
  EcclesialPositionType,
  RookieWeekendRecord,
  UserRole,
  WeekendBatch,
  WeekendTeamAssignment,
  ZoneBoardRole,
} from '@/types/communio';
import { formatProfileDirectoryName, formatWeekendName } from '@/lib/utils';

export interface ZoneBoardPortfolioMeta {
  role: ZoneBoardRole;
  label: string;
  shortLabel: string;
  pillarGroup: string;
  mappedPortalRole: UserRole;
  mandateLevel: EcclesialLevel;
  mandatePosition: EcclesialPositionType;
  targetEntityType: 'clergy_religious' | 'couple';
  icon: string;
  accentStrip: 'red' | 'yellow' | 'teal' | 'orange';
  description: string;
}

export const ZONE_BOARD_PORTFOLIOS: ZoneBoardPortfolioMeta[] = [
  {
    role: 'zet_priest',
    label: 'ZET Ecclesial Priest / Spiritual Director',
    shortLabel: 'ZET Priest',
    pillarGroup: 'Zone Ecclesial Team (ZET Board)',
    mappedPortalRole: 'zet_priest',
    mandateLevel: 'ZET',
    mandatePosition: 'zet_priest',
    targetEntityType: 'clergy_religious',
    icon: '⛪',
    accentStrip: 'teal',
    description:
      'Serves alongside the ZET Coordinator Couple on the Zone Ecclesial Team & Board — providing sacramental co-responsibility, spiritual direction, liturgy oversight, and confidential pastoral care.',
  },
  {
    role: 'pillar_weekend',
    label: 'The Encounter Coordinator (Pillar 1)',
    shortLabel: 'P1 • Encounter',
    pillarGroup: 'Pillar 1 · The Encounter',
    mappedPortalRole: 'pillar_weekend',
    mandateLevel: 'PILLAR',
    mandatePosition: 'pillar_weekend',
    targetEntityType: 'couple',
    icon: '🏕️',
    accentStrip: 'red',
    description:
      'Stewards candidate inviting, pre-weekend preparations, venue arrangements, Weekend Programs, and Sunday Salubong.',
  },
  {
    role: 'pillar_teams',
    label: 'Commissioning Coordinator (Pillar 2)',
    shortLabel: 'P2 • Mission',
    pillarGroup: 'Pillar 2 · Commissioning',
    mappedPortalRole: 'pillar_teams',
    mandateLevel: 'PILLAR',
    mandatePosition: 'pillar_teams',
    targetEntityType: 'couple',
    icon: '🎤',
    accentStrip: 'teal',
    description:
      'Stewards pre-team discernment, Kick-Offs, National Deeper endorsements, talk workshopping, and Rookie mentoring.',
  },
  {
    role: 'pillar_community',
    label: 'Hearts Burning Coordinator (Pillar 3)',
    shortLabel: 'P3 • Community',
    pillarGroup: 'Pillar 3 · Hearts Burning',
    mappedPortalRole: 'pillar_community',
    mandateLevel: 'PILLAR',
    mandatePosition: 'pillar_community',
    targetEntityType: 'couple',
    icon: '🤝',
    accentStrip: 'yellow',
    description:
      'Stewards post-weekend accompaniment, Daily 10/10 Dialogue, 4th-Night Reunions, Love Circles, and roster continuity.',
  },
  {
    role: 'pillar_structure_secretariat',
    label: 'Faithful Stewardship – Secretariat Couple',
    shortLabel: 'P4 • Secretariat',
    pillarGroup: 'Pillar 4 · Faithful Stewardship',
    mappedPortalRole: 'pillar_structure_secretariat',
    mandateLevel: 'PILLAR',
    mandatePosition: 'pillar_structure',
    targetEntityType: 'couple',
    icon: '🏛️',
    accentStrip: 'orange',
    description:
      'Stewards official minutes, Zone archives, national correspondence, stewardship records, and leadership mandates.',
  },
  {
    role: 'pillar_structure_finance',
    label: 'Faithful Stewardship – Finance Couple',
    shortLabel: 'P4 • Finance',
    pillarGroup: 'Pillar 4 · Faithful Stewardship',
    mappedPortalRole: 'pillar_structure_finance',
    mandateLevel: 'PILLAR',
    mandatePosition: 'pillar_structure',
    targetEntityType: 'couple',
    icon: '💼',
    accentStrip: 'orange',
    description:
      'Stewards Zone treasury, Weekend love-offering stewardship, retreat house disbursements, and transparent financial ledgers.',
  },
  {
    role: 'safeguarding_officer',
    label: 'Faithful Stewardship – Safe & Sound Couple',
    shortLabel: 'P4 • Safe & Sound',
    pillarGroup: 'Pillar 4 · Faithful Stewardship',
    mappedPortalRole: 'pillar_structure_governance',
    mandateLevel: 'PILLAR',
    mandatePosition: 'pillar_structure',
    targetEntityType: 'couple',
    icon: '🛡️',
    accentStrip: 'red',
    description:
      'Stewards Safe Environment care, RA 10173 data privacy stewardship, Board committees, and pastoral safeguarding protocols.',
  },
  {
    role: 'satellite_coordinator',
    label: 'Satellite Units Coordinator',
    shortLabel: 'Satellite Units',
    pillarGroup: 'Pillar 4 · Faithful Stewardship',
    mappedPortalRole: 'pillar_structure_governance',
    mandateLevel: 'PILLAR',
    mandatePosition: 'pillar_structure',
    targetEntityType: 'couple',
    icon: '🌱',
    accentStrip: 'teal',
    description:
      'Accompanies developing diocesan satellites and mission territories toward healthy Weekend & Community growth.',
  },
];

export function getZoneBoardPortfolioMeta(role: ZoneBoardRole): ZoneBoardPortfolioMeta {
  return (
    ZONE_BOARD_PORTFOLIOS.find((p) => p.role === role) ?? ZONE_BOARD_PORTFOLIOS[0]
  );
}

function normalizeCoupleKey(name: string): string {
  return name
    .toLowerCase()
    .replace(/❤️|&|\band\b|†/g, ' ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function coupleMatches(profile: CommunityProfile, candidateName: string): boolean {
  const pNorm = normalizeCoupleKey(profile.displayName);
  const cNorm = normalizeCoupleKey(candidateName);
  if (!pNorm || !cNorm) return false;
  if (pNorm === cNorm || pNorm.includes(cNorm) || cNorm.includes(pNorm)) return true;
  if (profile.husbandNickname && profile.wifeNickname) {
    const nickNorm = normalizeCoupleKey(
      `${profile.husbandNickname} ${profile.wifeNickname}`
    );
    if (nickNorm && (cNorm.includes(nickNorm) || nickNorm.includes(cNorm))) return true;
  }
  return false;
}

/**
 * Advisory Qualification Engine ("Advisory, Never Blocking").
 * Evaluates a selected couple's or priest's dossier against Philippine Secretariat
 * Documents and Asian Outline guidelines while preserving the ZET's sovereign pastoral prerogative.
 */
export function evaluateBoardQualifications(
  profile: CommunityProfile,
  weekendTeams: WeekendTeamAssignment[],
  weekends: WeekendBatch[],
  rookieRecords: RookieWeekendRecord[]
): BoardQualificationSnapshot {
  const checks: BoardQualificationCheck[] = [];
  const missingReasons: string[] = [];
  const isPriest = profile.entityType === 'clergy_religious';

  // 1. Deeper Weekend Completed
  const hasDeeper = Boolean(
    profile.deeperWeekendDate ||
      profile.deeperWeekendBatchLabel ||
      profile.preTeamStatus === 'deeper_completed'
  );
  checks.push({
    key: 'deeper_weekend',
    label: 'Deeper Weekend Completed',
    passed: hasDeeper,
    detail: hasDeeper
      ? [profile.deeperWeekendBatchLabel, profile.deeperWeekendDate]
          .filter(Boolean)
          .join(' • ') || 'Completed'
      : 'Not yet recorded on profile',
  });
  if (!hasDeeper) {
    missingReasons.push('has not yet completed the Deeper Weekend');
  }

  // 2. Active Presenting Team Status (within last 24 months or active presenter status)
  const matchingAssignments = weekendTeams.filter((t) =>
    coupleMatches(profile, t.coupleOrPriestName)
  );
  const now = new Date();
  let latestWeekendDate: Date | null = null;
  let latestWeekendLabel = '';

  for (const assignment of matchingAssignments) {
    const wk = weekends.find((w) => w.id === assignment.weekendId);
    if (wk?.startDate) {
      const parsed = new Date(wk.startDate);
      if (!Number.isNaN(parsed.getTime())) {
        if (!latestWeekendDate || parsed > latestWeekendDate) {
          latestWeekendDate = parsed;
          latestWeekendLabel = formatWeekendName(wk.startDate);
        }
      }
    }
  }

  const monthsSinceLastPresented = latestWeekendDate
    ? Math.max(
        0,
        (now.getFullYear() - latestWeekendDate.getFullYear()) * 12 +
          (now.getMonth() - latestWeekendDate.getMonth())
      )
    : null;

  const isRecentlyActivePresenter =
    (monthsSinceLastPresented !== null && monthsSinceLastPresented <= 24) ||
    (profile.memberStatus === 'presenter' && matchingAssignments.length > 0);

  checks.push({
    key: 'active_presenting',
    label: isPriest ? 'Active Presenting Priest Status' : 'Active Presenting Team Status',
    passed: isRecentlyActivePresenter,
    detail: latestWeekendLabel
      ? `Last presented ${latestWeekendLabel}`
      : profile.memberStatus === 'presenter'
      ? 'Listed as Presenting Team (no recent Weekend date logged)'
      : 'No presenting weekend in the last 12–24 months',
  });
  if (!isRecentlyActivePresenter) {
    missingReasons.push('has not presented an original Weekend within the past 12–24 months');
  }

  // 3. Talk Sets Written (Set 1, 2, 3 or Presenting Priest)
  const setsFound = new Set<string>();
  for (const a of matchingAssignments) {
    if (a.roleType === 'set_1') setsFound.add('Set 1');
    if (a.roleType === 'set_2') setsFound.add('Set 2');
    if (a.roleType === 'set_3_mentor') setsFound.add('Set 3');
    if (a.roleType === 'presenting_priest') setsFound.add('Presenting Priest');
  }
  for (const r of rookieRecords) {
    if (coupleMatches(profile, r.presentingCoupleName)) {
      if (r.talkSet === 'set_1') setsFound.add('Set 1');
      if (r.talkSet === 'set_2') setsFound.add('Set 2');
      if (r.talkSet === 'set_3') setsFound.add('Set 3');
    }
  }
  const hasTalkSets = setsFound.size > 0;
  checks.push({
    key: 'talk_sets',
    label: isPriest ? 'Sacramental / Priest Talks Presented' : 'Talk Sets Written',
    passed: hasTalkSets,
    detail: hasTalkSets
      ? `${Array.from(setsFound).join(' & ')} Presenter`
      : isPriest
      ? 'No priest talk history recorded yet'
      : 'No talk sets recorded yet',
  });
  if (!hasTalkSets) {
    missingReasons.push(
      isPriest
        ? 'has no recorded Weekend Priest talks yet'
        : 'has no recorded Talk Sets written yet'
    );
  }

  // 4. Active in Local Community / Love Circle
  const isActiveCommunity = Boolean(
    profile.loveCircleId ||
      profile.memberStatus === 'active' ||
      profile.memberStatus === 'presenter'
  );
  checks.push({
    key: 'local_community',
    label: isPriest
      ? 'Active in Diocesan Community'
      : 'Active in Local Community / Love Circle',
    passed: isActiveCommunity,
    detail: profile.loveCircleId
      ? `Active in Love Circle • ${profile.homeParish}`
      : isActiveCommunity
      ? `Active Community Member • ${profile.homeParish}`
      : isPriest
      ? 'Diocesan community assignment not yet logged'
      : 'Love Circle / active community participation not yet logged',
  });
  if (!isActiveCommunity) {
    missingReasons.push(
      isPriest
        ? 'is not yet logged as active in diocesan community'
        : 'is not yet logged as active in a Love Circle'
    );
  }

  const isFullyQualified = checks.every((c) => c.passed);
  const advisoryMessage = isFullyQualified
    ? 'Fully Qualified under Standard Guidelines.'
    : `Pastoral Prerogative Notice: ${isPriest ? 'Priest' : 'Couple'} ${missingReasons
        .slice(0, 2)
        .join(
          ' and '
        )}. As ZET, your pastoral discernment is sovereign — you may proceed with the invitation or appointment.`;

  return {
    isFullyQualified,
    checks,
    advisoryMessage,
    evaluatedAt: new Date().toISOString(),
  };
}

export function buildDefaultBoardInvitationMessage(
  profile: CommunityProfile,
  role: ZoneBoardRole
): string {
  const meta = getZoneBoardPortfolioMeta(role);
  const displayName = formatProfileDirectoryName(profile);

  if (role === 'zet_priest' || profile.entityType === 'clergy_religious') {
    return `Dearest ${displayName},

We have prayerfully discerned your priestly ministry, your love for the Worldwide Marriage Encounter community, and your generous pastoral witness in the Diocese of Parañaque.

We would be deeply blessed to invite you to serve alongside us as our ${meta.label} on the Parañaque Zone Ecclesial Team (ZET) & Zone Board.

Whenever you are ready, you may respond directly through the portal below.

With much love, gratitude, and prayers,
Your Zone Ecclesial Team`;
  }

  return `Dearest ${displayName},

We have prayerfully discerned your gifts, your love for the Worldwide Marriage Encounter community, and your generous witness in the Diocese of Parañaque.

We would be deeply blessed to invite you to serve alongside us as our ${meta.label} (${meta.pillarGroup}) on the Parañaque Zone Board.

Please take a moment to dialogue and pray over this invitation. Whenever you are ready, you may respond directly through the portal below.

With much love and prayers,
Your Zone Ecclesial Team`;
}
