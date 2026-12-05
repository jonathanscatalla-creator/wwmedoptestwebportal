# WWME Philippines Web Portal (Diocese of Parañaque) — Firestore Security Specification (Phase 0)

## 1. Data Invariants

1. **Zero-Trust Default Deny:** Every path not explicitly matched is denied (`allow read, write: if false`).
2. **Verified Identity Mandate:** All standard reads and writes require `request.auth != null && request.auth.token.email_verified == true`.
3. **No Self-Assigned Privileges:** When creating `/portalUsers/{uid}`, non-admin users MUST have `role == 'encountered_member'` and `status == 'active'`, and may NEVER modify `role` or `status` on update. Non-admin `profileId` binding is only permitted from empty (`''`) to a profile atomically claimed by `request.auth.uid`.
4. **Split-Collection PII Isolation (RA 10173):** Private contact numbers, emails, addresses, dietary restrictions, medical/mobility notes, and emergency contacts reside strictly in `/communityProfiles/{profileId}/private/details` and are readable/writable ONLY by the verified member with `claimedByUid == request.auth.uid`, ZET, or authorized pastoral/weekend officers.
5. **1-to-1 Leadership-Issued Placeholder Claims (`profileClaimInvites`):**
   - Only ZET (`zet_couple`, `zet_priest`, bootstrapped ZET) or Structure Secretariat (`pillar_structure`) may create or revoke `/profileClaimInvites/{inviteId}` and read/write `/communityProfiles/{profileId}/adminMeta/claimInvite`.
   - `inviteId == tokenHash` (64-char SHA-256 hex digest of a 256-bit random URL token); `allow list` is disabled (`if false`) to prevent token enumeration.
   - Invites expire strictly within 7 days (`expiresAt <= request.time + duration.value(7, 'd')`) and can only transition from `'pending'` to `'claimed'` (once, before `expiresAt`) or `'revoked'`.
   - Redemption is atomic (`getAfter` across `profileClaimInvites`, `communityProfiles`, and `portalUsers`), ensuring one account cannot claim multiple placeholders and `claimedByUid`/`claimedAt` cannot be forged directly by clients.
6. **Financial & Safeguarding Isolation:** `/weekendFinancialReports/{reportId}`, `/treasuryLedger/{entryId}`, and `/safeguardingIncidents/{incidentId}` are strictly inaccessible to general members.
7. **Master Gate Relational Sync:** Subcollection access (`/communityProfiles/{profileId}/private/{docId}` and `/communityEvents/{eventId}/rsvps/{rsvpId}`) verifies parent document existence and ownership via `get()` / `exists()`.
8. **Terminal State Locking:** Once a `WeekendFinancialReport` reaches `status == 'audited_approved'`, a `SafeguardingIncident` reaches `status == 'closed'`, or a `ProfileClaimInvite` becomes `'claimed'` or `'revoked'`, non-ZET (and for invites, all) updates are rejected.
9. **Temporal & Key Integrity:** Every create enforces `createdAt == request.time && updatedAt == request.time` (or `issuedAt == request.time`) plus strict `hasAll` + `hasOnly` key allowlists; every update enforces `updatedAt == request.time`, immutable `createdAt`/owner IDs, and action-based `affectedKeys().hasOnly(...)`.
10. **Query Cost & Scope Enforcement:** No `allow list` block calls `get()` or `exists()`, and every `allow list` explicitly restricts `resource.data`.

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
   Authenticated `encountered_member` (`uid: "user_1"`) attempting `get` on another couple's private health/phone document (`claimedByUid: "user_2"`).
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
11. **Direct Placeholder Claim Spoofing (`/communityProfiles/cp_unclaimed` UPDATE):**
    Authenticated member attempting to write `{ "claimedByUid": "user_1", "isClaimed": true }` without a valid, pending, unexpired `/profileClaimInvites/{redeemedInviteId}` atomic transaction.
12. **Expired / Non-Leadership Claim Invite Manipulation (`/profileClaimInvites/{hash}` CREATE or UPDATE):**
    Non-ZET/non-Structure member creating a claim invite, or any user redeeming an expired (`request.time > expiresAt`) or revoked invite, or claiming a second profile when `portalUsers/{uid}.profileId != ''`.
