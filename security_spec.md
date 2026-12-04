# WWME Philippines Web Portal (Diocese of Parañaque) — Firestore Security Specification (Phase 0)

## 1. Data Invariants

1. **Zero-Trust Default Deny:** Every path not explicitly matched is denied (`allow read, write: if false`).
2. **Verified Identity Mandate:** All standard reads and writes require `request.auth != null && request.auth.token.email_verified == true`.
3. **No Self-Assigned Privileges:** When creating `/portalUsers/{uid}`, non-admin users MUST have `role == 'encountered_member'` and `status == 'active'`, and may NEVER modify `role` or `status` on update.
4. **Split-Collection PII Isolation (RA 10173):** Private contact numbers, emails, addresses, dietary restrictions, medical/mobility notes, and emergency contacts reside strictly in `/communityProfiles/{profileId}/private/details` and are readable/writable ONLY by the profile's verified `ownerUid`, ZET, or authorized pastoral/weekend officers.
5. **Financial & Safeguarding Isolation:** `/weekendFinancialReports/{reportId}`, `/treasuryLedger/{entryId}`, and `/safeguardingIncidents/{incidentId}` are strictly inaccessible to general members.
6. **Master Gate Relational Sync:** Subcollection access (`/communityProfiles/{profileId}/private/{docId}` and `/communityEvents/{eventId}/rsvps/{rsvpId}`) verifies parent document existence and ownership via `get()` / `exists()`.
7. **Terminal State Locking:** Once a `WeekendFinancialReport` reaches `status == 'audited_approved'` or a `SafeguardingIncident` reaches `status == 'closed'`, non-ZET users cannot modify it.
8. **Temporal & Key Integrity:** Every create enforces `createdAt == request.time && updatedAt == request.time` plus strict `hasAll` + `hasOnly` key allowlists; every update enforces `updatedAt == request.time`, immutable `createdAt`/owner IDs, and action-based `affectedKeys().hasOnly(...)`.
9. **Query Cost & Scope Enforcement:** No `allow list` block calls `get()` or `exists()`, and every `allow list` explicitly restricts `resource.data`.

---

## 2. The "Dirty Dozen" Adversarial Payloads (Must All Return `PERMISSION_DENIED`)

1. **Privilege Escalation on Signup (`portalUsers/{uid}` CREATE):**
   `{ "uid": "user_1", "email": "member@example.com", "displayName": "Fake ZET", "profileId": "", "role": "zet_couple", "status": "active", "createdAt": "<SERVER_TS>", "updatedAt": "<SERVER_TS>" }`
2. **Shadow Role Upgrade on Update (`portalUsers/{uid}` UPDATE):**
   `{ "role": "pillar_structure", "updatedAt": "<SERVER_TS>" }`
3. **Ghost Field / Shadow Key Injection (`portalUsers/{uid}` CREATE):**
   `{ "uid": "user_1", "email": "member@example.com", "displayName": "Member", "profileId": "", "role": "encountered_member", "status": "active", "isSuperAdmin": true, "createdAt": "<SERVER_TS>", "updatedAt": "<SERVER_TS>" }`
4. **Email Spoofing Without Verification (Unverified Admin Email):**
   Auth token `{ "email": "jonathan.s.catalla@gmail.com", "email_verified": false }` attempting `get /treasuryLedger/entry_1`.
5. **Cross-User PII Snooping (`/communityProfiles/cp-other/private/details` GET):**
   Authenticated `encountered_member` (`uid: "user_1"`) attempting `get` on another couple's private health/phone document (`ownerUid: "user_2"`).
6. **Unauthorized Financial Read (`/weekendFinancialReports/wfr_1` GET):**
   Authenticated `encountered_member` attempting to read a Weekend Love Offering / Take report.
7. **Terminal State Tampering (`/weekendFinancialReports/wfr_approved` UPDATE):**
   `weekend_admin` attempting to alter `totalCashCollections` after `status == 'audited_approved'`.
8. **Orphaned RSVP Write (`/communityEvents/nonexistent_event/rsvps/rsvp_1` CREATE):**
   `{ "id": "rsvp_1", "eventId": "nonexistent_event", "userUid": "user_1", "coupleName": "Test Couple", "attendingStatus": "attending", "headcount": 2, "createdAt": "<SERVER_TS>", "updatedAt": "<SERVER_TS>" }`
9. **Identity Spoofing on Safeguarding Report (`/safeguardingIncidents/inc_1` CREATE):**
   `user_1` creating an incident with `{ "reportedByUid": "user_2", ... }`.
10. **ID Poisoning / Resource Exhaustion (`/communityEvents/{200-char-id}/rsvps/rsvp_1` CREATE):**
    Document ID containing spaces/symbols or > 128 characters.
11. **Value Poisoning on Allowed Update Field (`/loveCircles/lc_1` UPDATE):**
    Circle leader updating `currentLcdjTopic` with a 5,000-character string or a boolean value (`true`).
12. **Client-Forged Timestamp (`/communityEvents/ev_1/rsvps/rsvp_2` CREATE):**
    Sending `createdAt: "2020-01-01T00:00:00Z"` instead of Firestore `serverTimestamp()` (`request.time`).
