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
    name: 'Unauthorized Read of Confidential Weekend Financial Report',
    actor: { uid: 'user_1', email: 'member@example.com', emailVerified: true, role: 'encountered_member' },
    operation: 'get',
    path: '/weekendFinancialReports/wfr_1',
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'weekendFinancialReports get requires ZET, Structure, Weekend Pillar, or Weekend Team role',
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
    name: 'Value Poisoning on Allowed Update Field',
    actor: { uid: 'leader_1', email: 'leader@example.com', emailVerified: true, role: 'encountered_member' },
    operation: 'update',
    path: '/loveCircles/lc_1',
    payload: { currentLcdjTopic: true },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'isValidLoveCircle runs before action checks and enforces currentLcdjTopic is string && size() <= 240',
  },
  {
    id: 12,
    name: 'Client-Forged Timestamp Injection',
    actor: { uid: 'user_1', email: 'member@example.com', emailVerified: true, role: 'encountered_member' },
    operation: 'create',
    path: '/communityEvents/ev_1/rsvps/rsvp_2',
    payload: {
      id: 'rsvp_2',
      eventId: 'ev_1',
      userUid: 'user_1',
      coupleName: 'Test Couple',
      attendingStatus: 'attending',
      headcount: 2,
      createdAt: '2020-01-01T00:00:00Z',
      updatedAt: '2020-01-01T00:00:00Z',
    },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'Temporal Integrity enforces incoming().createdAt == request.time && incoming().updatedAt == request.time',
  },
];
