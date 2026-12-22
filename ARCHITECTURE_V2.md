# WWME Philippines Web Portal (Diocese of Parañaque) — Architecture V2 Handoff

## Core Stack & Boundaries
- **Framework:** Next.js 16 (App Router) + React 19 + TypeScript 5 + Tailwind CSS 4 + Radix UI + Zustand 5.
- **Auth & Real-Time Data:** Firebase Auth + Cloud Firestore (`iconic-summit-9dtd0`, named DB `ai-studio-wwmedoptestwebpo-1a17df35-d0f9-44f5-aa35-1017a07af89a`) with RA 10173 PII isolation in `firestore.rules`.
- **Google Sheets Registration Sync:** Public `/apply` sign-ups and Pillar 1 batch pushes write exclusively to **WWME DOP Master Directory → `Form responses 1`** (22-col `A:V`) using `USER_ENTERED` (native Sheets dates + formula/phone sanitization) via Service Account (`GOOGLE_SERVICE_ACCOUNT_EMAIL` / `GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY`), with `/api/sheets/health` restricted to ZET & Pillar 1.
- **4-Mode Responsive Shell:** `ScreenAdaptationProvider` uses hardware screen dimensions and `screen.orientation.type` (ignoring dynamic `innerHeight` / `visualViewport` scroll jitter), paired with `min-h-svh`, `overflow-x-clip`, and `overflow-anchor: none` across **Desktop**, **Tablet Landscape**, **Tablet Portrait**, and **Phone Portrait**.
- **Brand & Pastoral Standards:** Montserrat typography, lowercase `h1`, WWME palette (`#CB333B`, `#F0B323`, `#00A3AD`, `#53565A`, `#FAF9F6`), `>= 44x44px` tap targets, `❤️` between couple names, and strict zero-persistence Sacred Space for 10/10 Dialogue.

## Recent Architecture Updates

### 2026-12-14 — Daily 10/10 Dialogue: Automatic Vocation Detection (Manual Toggle Removed)
- Replaced the manual **For Couples / Priests & Religious** segmented toggle with automatic vocation detection via `detectDefaultDialogueVocation(myProfile, activeRole)` in `src/lib/dialogue-questions.ts` across:
  1. The embedded **Daily 10/10 Dialogue Question** Bento widget (`src/components/portal/DailyDialogueGeneratorCard.tsx`) in all 4 screen modes (Desktop, Tablet Landscape, Tablet Portrait, Phone Portrait).
  2. The full **Daily 10/10 Dialogue (Sacred Space)** Radix UI modal (`src/components/portal/DialogueGeneratorModal.tsx`).
  3. The standalone `/dialogue` Sacred Space page (`src/app/dialogue/page.tsx`).
- **Detection logic:** Automatically selects the `religious` prompt pool when `activeRole === 'zet_priest'` (or any priest/clergy/religious test role) or when the active profile is `clergy_religious` (`entityType`, `religiousTitle`, or `religiousVocation`), and selects the `couple` prompt pool for couple profiles and `zet_couple` / couple test roles.
- **UI & Legibility:** Reclaimed vertical space in Phone/Tablet Portrait widgets so more of the daily prompt displays cleanly without early truncation (`line-clamp-5 sm:line-clamp-none`), and replaced the separate toggle row with a subtle, non-interactive `Sacred Space · For Couples` / `Sacred Space · For Priests & Religious` header indicator.
- **React 19 Safety:** Aspect filter selection derives `effectiveSelectedAspect` without synchronous `setState` inside `useEffect`, preserving zero-persistence Sacred Space boundaries.

### 2026-12-14 — Refined Weekend Admin Report Builder (Mobile Accordion + Desktop Split-Pane)
- Built `src/components/weekend/WeekendAdminReportBuilderModal.tsx` and `src/lib/weekend-admin-report-firestore.ts` around the real-world WWME Weekend reporting workflow:
  - **Primary Author & Collaborative Inputs:** Auto-identifies the assigned **Admin Presenting Couple** (`❤️` formatted via `formatCoupleName`) and supports attributed inputs from **Presenting Couple 2**, **Presenting Couple 3**, and the **Presenting Priest** (direct entry or logged on their behalf), tracked in a live **Team Input Status Bar**.
  - **Strict Financial Isolation:** Sponsorship counts (Step 1) and the Pillar 4 Financial Handoff summary (Step 4 & Live Preview) are visible strictly to `pillar_weekend`, `pillar_structure_finance`, `zet_couple`, and `zet_priest` — completely hidden from Presenting Couples and Presenting Priests (including the Admin Presenting Couple).
  - **Adaptive UX ("Capture on Mobile, Polish on Laptop"):**
    - **Phone Portrait & Tablet Portrait:** Non-blocking amber capture banner with `Copy Report Link` (`?weekendId=...&builder=1`), collapsible 4-step accordion (Step 1 expanded by default), 2-col stat chips, full-width `min-h-[110px]` textareas, and sticky bottom action bar.
    - **Desktop & Tablet Landscape:** 2-column split-pane (`grid-cols-12`: `col-span-7` 4-step editor + `col-span-5` Live Formatted Report Preview with `Print / Export PDF` via `@media print`).
  - **Firestore Multi-Stage Schema (`ai-studio-wwmedoptestwebpo-1a17df35-d0f9-44f5-aa35-1017a07af89a`):**
    - `weekendAdminReports/{weekendId}`: `status` (`'draft' | 'submitted_by_admin_couple' | 'archived'`), `adminCoupleId`, `teamInputs`, narrative fields, `updatedAt`, `updatedBy` (auto-saved via `onBlur` + debounced `setDoc` with `onSnapshot` live sync and localStorage fallback).
    - `pastWeekends/{weekendId}`: auto-populated summary when Pillar 1 / ZET clicks **Verify & Archive**.
    - `auditLogs/{id}`: immutable SHA-256 hash-chained archival entry (`buildAuditHashPayload` + `sha256Hex`).

### 2026-12-15 — Phone-Portrait Above-the-Fold Modal Compaction Standard
- **Standardized Slim Modal Chrome (`UniversalCardModal`, `MobileQuickGlanceModal`, `AdaptiveWidgetCard`, `StatCard`):**
  - Tightened Phone Portrait (`< 640px`) headers (`px-4 py-2.5`, `leading-tight`, `line-clamp-1` subtitles), body padding (`px-4 py-3`), and footers (`px-4 py-2.5`), while preserving `>= 44×44px` touch targets on close (`×`) and primary footer CTAs, `max-h-[90svh]`, and `z-[60]`/`z-[61]` layering above navigation bars.
  - Added `headerRight` and `hideSubtitleOnPhone` props to `UniversalCardModal` (`src/components/ui/UniversalCardModal.tsx`).
- **Daily 10/10 Dialogue (Sacred Space) Modal (`src/components/portal/DialogueGeneratorModal.tsx`):**
  - Placed the **Dialect selector** inline in the top-right header next to `×` (`h-8 px-2.5 text-xs`), omitted the redundant multi-line WEDS subtitle on Phone Portrait, compressed the 3-mode switcher (`365-Day Feast`, `90-Day Journey`, `Random`) into a single `h-8` segmented row, and slimmed `< Prev | Date | Next >` into a single `h-8` horizontal bar.
  - Moved `Copy`, `10m Timer`, and `Guidelines` (expandable WEDS + abbreviations) into a compact chip row inside the quote card so the **Daily Liturgical Companion** question is immediately visible above the fold on phone screens, paired with a sticky `Start Dialogue Session` footer CTA.

### 2026-12-21 — Unified Thematic Pillar Bento Cards & Adaptive Modals (Pillars 1–4)
- **Pillar 1 — The Encounter (`/weekend`, `src/components/weekend/Pillar1Modals.tsx`):**
  1. `pillar1_candidates_roster` → **Answering the Call** (*Candidates & Roster • Invitations, Intake & Care* — `#00A3AD`)
  2. `pillar1_presenting_team` → **Guiding the Journey** (*Presenting Team • Couples, Priest & Talk Readiness* — `#F0B323`)
  3. `pillar1_prayer_couples` → **Surrounding in Love** (*Prayer Couples • 1:1 Pairs, Love Letters & Vigil* — `#E06D5E`)
  4. `pillar1_weekend_staging` → **Sending Forth** (*Weekend Staging • Salubong, Admin Report & Mission Handoff* — `#CB333B`; hands off graduates to Pillar 3's **Kindling the Flame**)
- **Pillar 2 — Commissioning (`/teams`, `src/components/teams/Pillar2Modals.tsx`):**
  1. `pillar2_awakening_hearts` → **Discerning the Call / Awakening Hearts** (*Discernment & Pre-Teams* — `#00A3AD`)
  2. `pillar2_shaping_hearts` → **Sharpening the Craft / Shaping Hearts** (*Talk Writing & Workshopping* — `#F0B323`)
  3. `pillar2_team_heartbeat` → **Standing Together / Team Heartbeat** (*Active Roster, Health & Commissioning* — `#E06D5E`)
  4. `pillar2_heart_of_the_weekend` → **Walking in Grace / Heart of the Weekend** (*AO 2019 Outlines & Library* — `#CB333B`)
- **Pillar 3 — Hearts Burning (`/community`, `src/components/community/Pillar3Modals.tsx`):**
  1. `pillar3_sharing_the_light` → **Sharing the Light** (*Love Circles, Baby DJ & Monthly LCDJ* — `#00A3AD`)
  2. `pillar3_kindling_the_flame` → **Kindling the Flame** (*Post-Weekend Bridging & 4th-Night Reunions* — `#F0B323`)
  3. `pillar3_warmth_of_community` → **Warmth of Community** (*Pastoral Care, Prayer Alerts & Gatherings* — `#E06D5E`)
  4. `pillar3_living_memory` → **Living Memory** (*Master Community Roster & Shared Photo Archives* — `#CB333B`)
- **Pillar 4 — Faithful Stewardship (`/structure`, `src/components/structure/Pillar4Modals.tsx`):**
  1. `pillar4_faithful_stewardship` → **Entrusted Resources** (*Weekend Finances, Treasury Ledger, Reconciliations & Care Fund* — `#00A3AD`, strictly gated via `canAccessConfidentialVault`)
  2. `pillar4_quiet_service` → **Accountable Leadership** (*Secretariat, Minutes, Board Claims & Action Items* — `#F0B323`)
  3. `pillar4_sacred_trust` → **Safe & Sound** (*Governance, Safe Environment Clearances, R.A. 10173 Privacy & Role Appointments* — `#E06D5E`)
  4. `pillar4_living_record` → **Living Record** (*Immutable SHA-256 `auditLogs` Verifier & Institutional Archives* — `#CB333B`)
- All legacy `p1_*`, `p2_*`, `p3_*`, and `p4_*` keys delegate cleanly to `Pillar1Modals..Pillar4Modals` inside `src/components/hub/BentoUnitWorkspaceModal.tsx`, while ZET's `zet_pillar_1..4` cards open a dedicated ZET Pillar overview modal with sub-modal launchers and direct workspace navigation.
