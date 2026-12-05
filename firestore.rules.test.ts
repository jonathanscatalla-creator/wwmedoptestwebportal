/**
 * Firestore Security Rules — Phase 0 "Dirty Dozen" Security Test Specification.
 *
 * Documents and validates the 12 adversarial attack vectors from `security_spec.md`
 * that MUST return `PERMISSION_DENIED` against `firestore.rules`.
 *
 * Run with Firebase Emulator + `@firebase/rules-unit-testing` when testing locally.
 */

export interface DirtyDozenTestCase {
  id: number;
  name: string;
  actor: {
    uid: string;
    email: string;
    emailVerified: boolean;
    role: string;
  };
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  payload?: Record<string, unknown>;
  expectedResult: 'PERMISSION_DENIED';
  enforcedByRule: string;
}

export const DIRTY_DOZEN_SECURITY_TESTS: DirtyDozenTestCase[] = [
  {
    id: 1,
    name: 'Privilege Escalation on Signup (self-assigning zet_couple)',
    actor: { uid: 'user_1', email: 'member@example.com', emailVerified: true, role: 'encountered_member' },
    operation: 'create',
    path: '/portalUsers/user_1',
    payload: {
      uid: 'user_1',
      email: 'member@example.com',
      displayName: 'Unauthorized Admin',
      profileId: '',
      role: 'zet_couple',
      status: 'active',
    },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: "portalUsers create requires incoming().role == 'encountered_member' unless isZetAdmin()",
  },
  {
    id: 2,
    name: 'Shadow Role Upgrade on Update',
    actor: { uid: 'user_1', email: 'member@example.com', emailVerified: true, role: 'encountered_member' },
    operation: 'update',
    path: '/portalUsers/user_1',
    payload: { role: 'pillar_structure' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: "portalUsers self-update affectedKeys().hasOnly(['displayName', 'profileId', 'updatedAt'])",
  },
  {
    id: 3,
    name: 'Ghost Field / Shadow Key Injection',
    actor: { uid: 'user_1', email: 'member@example.com', emailVerified: true, role: 'encountered_member' },
    operation: 'create',
    path: '/portalUsers/user_1',
    payload: {
      uid: 'user_1',
      email: 'member@example.com',
      displayName: 'Member',
      profileId: '',
      role: 'encountered_member',
      status: 'active',
      isSuperAdmin: true,
    },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'isValidPortalUser enforces data.keys().hasOnly([...])',
  },
  {
    id: 4,
    name: 'Email Spoofing Without Email Verification',
    actor: { uid: 'spoof_1', email: 'jonathan.s.catalla@gmail.com', emailVerified: false, role: 'encountered_member' },
    operation: 'get',
    path: '/treasuryLedger/entry_1',
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'isBootstrappedZet requires request.auth.token.email_verified == true',
  },
  {
    id: 5,
    name: 'Cross-User PII Snooping on Isolated Private Subcollection',
    actor: { uid: 'user_1', email: 'member@example.com', emailVerified: true, role: 'encountered_member' },
    operation: 'get',
    path: '/communityProfiles/cp_other/private/details',
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'communityProfiles/{profileId}/private/{docId} restricts get to parent ownerUid, ZET, or pastoral officers',
  },
  {
    id: 6,
    name: 'Unauthorized Read of Confidential Weekend Financial Report (Member or General Pillar 1)',
    actor: { uid: 'pillar1_coord', email: 'weekend@example.com', emailVerified: true, role: 'pillar_weekend' },
    operation: 'get',
    path: '/weekendFinancialReports/wfr_1',
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule:
      'weekendFinancialReports get restricts Sunday Talk 12 Love Offering figures to ZET, Structure Finance, and authorized Presenting Team / Weekend Admin UIDs (excludes general pillar_weekend)',
  },
  {
    id: 7,
    name: 'Terminal State Tampering on Audited Financial Report',
    actor: { uid: 'admin_couple_1', email: 'admin@example.com', emailVerified: true, role: 'weekend_admin' },
    operation: 'update',
    path: '/weekendFinancialReports/wfr_approved',
    payload: { totalCashCollections: 999999 },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: "Terminal state gate blocks non-ZET updates once existing().status == 'audited_approved'",
  },
  {
    id: 8,
    name: 'Orphaned RSVP Write Under Non-Existent Event',
    actor: { uid: 'user_1', email: 'member@example.com', emailVerified: true, role: 'encountered_member' },
    operation: 'create',
    path: '/communityEvents/missing_event/rsvps/rsvp_1',
    payload: {
      id: 'rsvp_1',
      eventId: 'missing_event',
      userUid: 'user_1',
      coupleName: 'Test Couple',
      attendingStatus: 'attending',
      headcount: 2,
    },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'Master Gate requires exists(/databases/$(database)/documents/communityEvents/$(eventId))',
  },
  {
    id: 9,
    name: 'Identity Spoofing on Safeguarding Incident',
    actor: { uid: 'user_1', email: 'member@example.com', emailVerified: true, role: 'encountered_member' },
    operation: 'create',
    path: '/safeguardingIncidents/inc_1',
    payload: {
      id: 'inc_1',
      reportedByUid: 'user_2',
      stewardUids: [],
      summary: 'Spoofed report',
      severity: 'high',
      status: 'open',
    },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'isValidSafeguardingIncident enforces data.reportedByUid == request.auth.uid on create',
  },
  {
    id: 10,
    name: 'ID Poisoning / Invalid Path Variable',
    actor: { uid: 'user_1', email: 'member@example.com', emailVerified: true, role: 'encountered_member' },
    operation: 'create',
    path: '/communityEvents/ev_1/rsvps/invalid$id!with*spaces',
    payload: { id: 'invalid$id!with*spaces' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: "isValidId(rsvpId) enforces matches('^[a-zA-Z0-9_\\\\-]+$') and size() <= 128",
  },
  {
    id: 11,
    name: 'Direct Placeholder Claim Spoofing (/communityProfiles/{id} UPDATE)',
    actor: { uid: 'user_1', email: 'member@example.com', emailVerified: true, role: 'encountered_member' },
    operation: 'update',
    path: '/communityProfiles/cp_unclaimed',
    payload: {
      ownerUid: 'user_1',
      claimedByUid: 'user_1',
      isClaimed: true,
    },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule:
      'Action 4 requires redeemedInviteId pointing to a pending, unexpired /profileClaimInvites/{hash} atomically updated via getAfter()',
  },
  {
    id: 12,
    name: 'Expired or Non-Leadership Claim Invite Manipulation (/profileClaimInvites/{hash})',
    actor: { uid: 'user_1', email: 'member@example.com', emailVerified: true, role: 'encountered_member' },
    operation: 'create',
    path: '/profileClaimInvites/0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef',
    payload: {
      id: '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef',
      targetProfileId: 'cp_unclaimed',
      tokenHash: '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef',
      status: 'pending',
      issuedByUid: 'user_1',
      issuedByName: 'Unauthorized Member',
    },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule:
      'profileClaimInvites create requires isZetOrStructure(), expiresAt <= request.time + 7d, and unclaimed target; update blocks expired/revoked or multi-profile claims',
  },
  {
    id: 13,
    name: 'Workshopper Self-Volunteering / Unauthorized Pairing Creation (/workshopPairings/{id})',
    actor: { uid: 'workshopper_1', email: 'workshopper@example.com', emailVerified: true, role: 'presenting_team' },
    operation: 'create',
    path: '/workshopPairings/wp_self_assign',
    payload: {
      id: 'wp_self_assign',
      menteeProfileId: 'cp_rookie_1',
      menteeName: 'Rookie Couple',
      workshopperProfileId: 'cp_ws_1',
      workshopperName: 'Self-Volunteered Couple',
      talkSet: 'set_1',
      status: 'assigned',
    },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule:
      'workshopPairings create strictly requires isTeamsPillar() || isZetAdmin(); assigned workshoppers may only update talkChecklists/status/lastSessionAt and log sessions',
  },
  {
    id: 14,
    name: 'General Member Read of Private Discernment & Workshopping Notes (/preTeamCandidates/{id})',
    actor: { uid: 'member_1', email: 'member@example.com', emailVerified: true, role: 'encountered_member' },
    operation: 'get',
    path: '/preTeamCandidates/pt_1',
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule:
      'preTeamCandidates, deeperWeekends, teamFormationEvents, and workshopPairings/sessions strictly restrict reads to isTeamsPillar() || isZetAdmin() (or assigned workshopper for own pairings)',
  },
];

